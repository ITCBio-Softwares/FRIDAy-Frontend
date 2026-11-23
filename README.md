# FRIDAy (Front-end)

Front-end do FRIDAy, sistema de gestão física e financeira de convênios/TEDs de pesquisa. Construído com React 19 + Vite + React Router + Tailwind CSS + TanStack Query + Recharts; testado com Vitest e Testing Library.

O que o sistema tem hoje: login (com primeiro acesso e recuperação de senha), Dashboard por instituição, cadastros (financiadores, contas, responsáveis, usuários, projetos), detalhe do projeto (visão geral com painel de risco, orçamento por etapa financeira com encerramento e reabertura, cronograma físico com metas, etapas e produtos), consulta financeira de lançamentos e rubricas, histórico de atividades, alertas de limiares (com "Ler depois") e tema claro/escuro.

O que mudou na versão 1.1 (notificações personalizáveis, agendador diário e divisão manual da rubrica): [VERSAO_1.1.md](./docs/VERSAO_1.1.md). Em planejamento para a 2.0: [resumo diário por e-mail](./docs/RESUMO_DIARIO_EMAIL.md) (especificação completa para implementação), [intervalo entre avisos por usuário](./docs/INTERVALO_POR_USUARIO.md) [horário e frequência de envio por usuário](./docs/HORARIO_E_FREQUENCIA_POR_USUARIO.md) e a tela [Minhas notificações](./docs/MINHAS_NOTIFICACOES.md).

Novo no projeto? Veja [ESTRUTURA.md](./docs/ESTRUTURA.md) para um guia de cada pasta e arquivo do repositório. Para publicar no Render, veja [DEPLOY.md](./docs/DEPLOY.md).

## Rodando localmente

Precisa de **Node 22.22.2 ou mais novo** (o `.nvmrc` fixa a versão: com o [nvm](https://github.com/nvm-sh/nvm), `nvm use`; no Mac, `brew install node@22` também serve).

```bash
npm install
npm run dev        # com o backend de pé em http://localhost:8080 (o .env já aponta para ele)
```

Abre em `http://localhost:3000` (porta fixa: se estiver ocupada, o comando falha). O `.env` é versionado (sem segredos); ajustes só da sua máquina vão em `.env.local`, que o Git ignora.

**Todas as telas exigem login.** A primeira página é o login; sem sessão, qualquer rota leva até ele, e uma sessão expirada (401) volta para ele.

- Com `VITE_USE_MOCKS=true` (por exemplo, no seu `.env.local`) o app roda **sem backend**, com dados fictícios em memória: o que você cria, edita ou exclui vale até recarregar a página. Acrescente `VITE_MOCK_DADOS=demo` para a base de demonstração, mais rica. As contas do mock ficam em `src/api/mock` (fixtures), que guardam só o hash de cada senha.
- Com o backend real, os usuários vêm do seed dele (`uv run python scripts/popular_banco.py`, no repositório do backend). No **primeiro login** de cada usuário o sistema pede para definir uma senha nova (tela de primeiro acesso); a senha da tabela deixa de valer para ele.
- "Esqueci a senha" envia um link por e-mail (o backend monta `FRONTEND_URL/redefinir-senha?token=...`). O tema (claro/escuro) e as horas de sessão ficam no menu do usuário, no canto superior direito.

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `VITE_API_URL` | URL base da API. Em dev, sem ela, usa `http://localhost:8080`. **Em produção é obrigatória** (definida no momento do `npm run build`). |
| `VITE_USE_MOCKS` | `true` usa os dados fictícios de `src/api/mock`; `false` (ou ausente) fala com a API de verdade. |
| `VITE_MOCK_DADOS` | Só com `VITE_USE_MOCKS=true`: `demo` troca a base de testes pela base de demonstração (`src/api/mock/fixturesDemo.js`, mais rica); qualquer outro valor (ou ausente) usa `fixtures.js`. Desligada por padrão. |
| `VITE_API_CASE` | `snake` (padrão) ou `camel`: formato das chaves JSON da API. O front usa camelCase e converte sozinho. |
| `VITE_RECURSO_LIMIARES` | `true` mostra o atalho "Novo limiar de alerta" no hub de cadastro (`/novo`), escondido por padrão. O "+" do Painel de Risco do projeto não depende dela. Precisa de novo build. |
| `VITE_RECURSO_HISTORICO` | `true` (padrão no `.env`) mostra a página "Histórico de atividades" (ícone de relógio na barra superior, lê `GET /logs`). `false` a esconde. Precisa de novo build. |
| `VITE_PERMITIR_MOCKS_EM_PRODUCAO` | `npm run build` **falha** se `VITE_USE_MOCKS=true`, para não publicar dados fictícios sem querer. Defina `true` só para uma demonstração de propósito. |
| `VITE_MOCK_LATENCIA_MS` | Só para o backend falso: atraso simulado das respostas (padrão 300 ms). |

## Conectando ao backend

1. Coloque `VITE_USE_MOCKS=false` e a `VITE_API_URL` da API no `.env` (ou em `.env.local`).
2. Suba o backend (`uv run alembic upgrade head`, `uv run python scripts/popular_banco.py` para os dados de desenvolvimento e `uv run uvicorn src.main:app --reload --port 8080`) e rode `npm run validar-backend`: ele lê o repositório do backend (pasta vizinha `../SIGPRO---Backend`, ou `BACKEND_PATH`) e confere enums, campos, obrigatoriedade e limites de cada formulário contra os schemas Pydantic. Deve dar **0 erros**.
3. Confira as rotas em [`src/api/servicos.js`](./src/api/servicos.js), o único arquivo que conhece as URLs. O que vale hoje:
   - **Token em toda rota de negócio.** O front entra por `POST /login` e manda o token (`Bearer`) em toda chamada; um `401` derruba a sessão. Há também `GET /usuarios/me`, `/auth/esqueci-senha`, `/auth/redefinir-senha` e `/auth/primeiro-acesso`.
   - **CRUD** de `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `contas`, `responsaveis` e `usuarios` (`GET/POST /x`, `GET/PUT/DELETE /x/{id}`; listas são arrays com `?skip=&limit=`). Excluir **inativa** o registro (o front esconde os inativos).
   - **Gravação em lote:** as etapas financeiras só se gravam em `POST /etapas-financeiro/sincronizar` e os limiares em `PUT /limiares/projeto/{id}/sincronizar` (de qualquer escopo: projeto, rubrica, meta, etapa, produto ou lançamento, com `escopo`/`escopoId`; combinações escopo × caráter inválidas respondem 400). Não há `POST`/`PUT`/`DELETE` soltos de etapa financeira, de limiar nem de fatia de rubrica (`/rubricas-etapa` só tem `GET`).
   - **Reativar:** financiadores, projetos e contas inativos se reativam pelo botão **Reativar** do cartão (`POST /financiadores|projetos|contas/{id}/reativar`, que exige login e registra `REATIVOU` no histórico). O backend não abre financiador nem projeto inativos (`GET`/`PUT` dão 404).
   - **Alertas (canais e projetos):** cada usuário escolhe como recebe os alertas, no menu do usuário (`PUT /usuarios/me/preferencias`): **Por e-mail** (no e-mail do login; padrão desligado) e **No sistema** (sino e janela de alertas; padrão ligado), cada um liga e desliga sozinho (só e-mail, só sistema, os dois ou nenhum). Vale para os dois canais a escolha de projetos: "Receber de todos os projetos" (padrão) ou só os marcados com o toggle **"Quero ser notificado sobre esse projeto"** da visão geral (`GET`/`PUT /projetos/{id}/alertas/me`; sem nenhum canal ligado, ligar o toggle liga o sistema só para aquele projeto). `GET /notificacoes` já vem filtrado pelo canal sistema e pelos projetos de quem está logado. Na criação do usuário há a opção "Receber alertas por e-mail" (desligada por padrão). Endereços avulsos de `/configuracoes/destinatarios-email` continuam recebendo tudo, só por e-mail.
   - **Rotina diária de alertas (agendador):** o Backend verifica prazos, pagamentos e orçamento dos projetos ativos uma vez por dia, a partir de `ROTINA_HORARIO` (padrão 07:00, `America/Sao_Paulo`); liga sozinho em produção e fica desligado em desenvolvimento (`AGENDADOR_ATIVO` força). A janela de alertas (sino) mostra a última verificação, ou avisa que o agendador está desligado (`GET /notificacoes/rotina-diaria/status`); o Histórico registra cada execução como "Rotina de alertas".
   - **Repetição dos avisos:** prazo, pagamento e orçamento repetem o aviso a cada `intervalo_notificacao` dias (padrão 3 para prazo e pagamento, 7 para orçamento; conta em dias de calendário) enquanto a condição valer. O intervalo é do alerta (vale para todos que o recebem) e se muda a qualquer momento depois do primeiro aviso, com **"Mudar intervalo"** no resumo ao entrar ou nos cards da janela de alertas (`PUT /notificacoes/{id}`). Os e-mails não editam nada, mas têm dois botões que levam ao sistema: um abre a tela do projeto e **"Mudar o intervalo destes avisos"** abre `/dashboard?intervalo=<id do alerta>`, que mostra o pop-up de mudança de intervalo por cima da tela (quem não está logado passa pelo login e volta para lá).
   - **Fatias das rubricas:** o backend as gera e recalcula sozinho ao criar a rubrica, mudar o valor aprovado e sincronizar as etapas (divisão automática, proporcional ao valor de cada etapa). No formulário da rubrica, "Distribuir manualmente entre as etapas" deixa a pessoa definir a parte de cada etapa em **% da rubrica ou em R$** (`fatias` em `POST`/`PUT /rubricas`); as partes precisam somar 100% (422 com a soma atual), mudar o valor da rubrica mantém os percentuais, etapa encerrada fica travada até ser reaberta, saldo negativo só avisa, e "Restaurar divisão automática" (`redistribuicaoAutomatica`) volta ao proporcional. Mudar as etapas do projeto (outro conjunto ou outros valores) devolve as rubricas ao automático; salvar o projeto sem mexer nelas preserva a divisão manual.
   - **Outras rotas usadas:** `GET /dashboard`, `GET /logs` (histórico), `GET/PUT /usuarios/me/preferencias` (tema), `GET/PUT /configuracoes/sistema` (horas de sessão), `/notificacoes` e `/limiares` (alertas), `.../encerrar`, `.../reabrir` e `.../resumo` da etapa financeira (o resumo dá o saldo só dos lançamentos pagos, o que o encerramento confere).
   - **Existem no backend, mas o front ainda não usa:** a lixeira (`/lixeira`, com restauração), a exportação personalizada (`/exportar/*`), os destinatários de e-mail dos alertas (`/configuracoes/destinatarios-email`), a prévia da divisão de uma rubrica (`/rubricas/previa-divisao`), os elementos monitoráveis do projeto, o upload de logo do financiador e a rotina diária de cronograma. As planilhas e a divisão por etapa são calculadas no próprio front. **Não existe no backend:** `GET /usuarios/exportar` (o front gera o CSV). As abas do Dashboard são a **instituição** do projeto (`ITCBIO` ou `UFPE`).
4. Erros de validação no formato do FastAPI (`422` com `detail: [{ loc, msg }]`) aparecem sob o campo certo do formulário; recusas de exclusão (`409`) aparecem no diálogo de confirmação.
5. O CORS do backend precisa liberar a origem do front (o `.env.example` dele já libera `localhost:3000`, `5173` e `8080`; ao publicar, inclua a origem de produção) e expor o header `Content-Disposition` para o download de arquivos. O `FRONTEND_URL` do backend deve apontar para o endereço do front, para o link de recuperação de senha funcionar.
6. `npm run test:integracao` roda fluxos de **escrita** contra o backend real (sem mock; `INTEGRACAO_API_URL`, padrão `http://localhost:8080`). Ele entra com `admin@sigpro.org` (ou `INTEGRACAO_EMAIL` e `INTEGRACAO_SENHA`) e **grava no banco**: use só um banco de desenvolvimento, nunca o de produção.

## Deploy

O app é uma **SPA**: uma única página (`index.html`) e as rotas (`/dashboard`, `/projetos/p1`, `/financiadores/novo`...) são resolvidas no navegador pelo React Router. Por isso a hospedagem precisa **devolver o `index.html` para qualquer caminho que não seja um arquivo**; sem isso, dar F5 numa rota devolve 404.

A configuração de redirect já está pronta para as hospedagens mais comuns:

| Hospedagem | Arquivo | Observação |
|---|---|---|
| Netlify, Cloudflare Pages | [`public/_redirects`](./public/_redirects) | Copiado para o `dist/` pelo build. |
| Apache, **Hostgator**, cPanel | [`public/.htaccess`](./public/.htaccess) | Copiado para o `dist/`; precisa estar na pasta pública do site e o `mod_rewrite` ativo. |
| Vercel | [`vercel.json`](./vercel.json) | Na raiz do projeto. |
| Nginx, VPS, Docker | [`deploy/nginx.conf.example`](./deploy/nginx.conf.example) | Exemplo para copiar e ajustar (`server_name`, `root`); também define o cache dos assets. |

Passos: `npm run build` (com `VITE_API_URL` da API de produção e `VITE_USE_MOCKS` desligado) e publicar o **conteúdo** da pasta `dist/`. O app espera ficar na **raiz** do domínio (`/`); publicar em uma subpasta ainda não é suportado (QUAL-10). Depois de publicar, abra uma rota interna (ex.: `/projetos`) e dê F5 para conferir o redirect.

## Outros comandos

- `npm run build` — gera a versão de produção em `dist/`
- `npm run preview` — serve a versão de produção localmente, para conferir antes de publicar
- `npm run lint` — roda o linter (`oxlint`); `npm run format` e `npm run format:check` aplicam e conferem a formatação (Prettier) em `src/`, `scripts/` e nos arquivos de configuração
- `npm test` — roda os testes automatizados (Vitest + Testing Library); `npm run test:watch` roda em modo contínuo. Usam o backend falso e não precisam de rede nem do backend.
- `npm run test:integracao` — fluxos de escrita contra o backend real (ver "Conectando ao backend", item 6)
- `npm run validar-backend` — confere o front contra os enums, schemas e modelos do repositório do backend (só leitura) e lista o que diverge
- `npm run contrato` — regenera [`docs/CONTRATO_API.md`](./docs/CONTRATO_API.md), com o que cada formulário envia ao backend (campos, tipos, obrigatoriedade, valores de enum). Entregue esse arquivo à equipe do backend e rode de novo sempre que mudar um formulário.
