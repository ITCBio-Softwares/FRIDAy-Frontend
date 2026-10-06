# TO-DO: funcionalidades a adicionar ou modificar

Lista viva do que falta no front (e do que ele espera do backend), com dependências. Complementa o [`DIAGNOSTICO.md`](./DIAGNOSTICO.md) (fotografia do estado atual).

## Como usar

- **ID** estável (`AUTH-03`): cite-o em commits e conversas. Nunca reaproveite um ID.
- **Tipo:** `Nova` (não existe), `Modif.` (existe e precisa mudar), `Backend` (depende só do backend), `Dívida` (qualidade/limpeza).
- **Prioridade:** `P0` bloqueia publicar ou integrar; `P1` importante; `P2` desejável; `P3` quando sobrar tempo.
- **Depende de:** outro item (`AUTH-01`) ou algo externo (`BACK`: backend precisa entregar; `DEC`: decisão pendente, veja a seção 6).
- **Status:** `A fazer`, `Em andamento`, `Bloqueado`, `Feito` ou `Substituído` (unificado em outro item). Ao concluir, mude o status aqui **e** o estado correspondente no `DIAGNOSTICO.md`, e atualize o `ESTRUTURA.md` se criar ou remover arquivos.

---

## 1. Autenticação (retirada; reimplementar)

**Situação:** a autenticação por token foi removida do front. Hoje não há login, guardas de rota, menu do usuário nem cabeçalho `Authorization`; um `401` é só um erro comum. O que existia (para refazer):

- `POST /auth/login` com `{ email, senha }` → `{ access_token, token_type, usuario }` (contrato em `src/schemas/usuario_schema.py` do backend); `GET /auth/me`.
- Tela `/login` (e-mail, senha, "Entrando…", erro de credencial, volta para a página que a pessoa tentou abrir).
- Um contexto de sessão (`usuario`, `entrar`, `sair`), armazenamento do token, guarda de rota para logados e outra só para visitantes, menu do usuário (nome, e-mail, logout) e botão "Log out" na tela inicial.
- `client.js` anexava `Authorization: Bearer`; um `401` encerrava a sessão, limpava o cache do React Query e mandava ao `/login`; a própria chamada de login não disparava isso.
- Sem perfis: o backend decidiu "todo usuário ativo acessa tudo". Não recriar papéis.

> Não consegui verificar o histórico do Git neste ambiente (o `git` não está no PATH). Se a versão anterior não foi commitada, ela não é recuperável; a descrição acima basta para refazer.

| ID | Item | Tipo | Prio. | Depende de | Onde | Status |
|---|---|---|---|---|---|---|
| AUTH-01 | Endpoints `POST /auth/login` e `GET /auth/me` no backend, com `slowapi` (5 tentativas/min → 429) e bloqueio de usuário `INATIVO` (403) | Backend | P0 | `BACK` | backend: `routers/auth_router.py`, `services/auth_service.py` | A fazer |
| AUTH-02 | Decidir onde guardar o token: `localStorage` (simples, exposto a XSS) ou cookie `httpOnly` (exige ajuste de CORS `allow_credentials` e CSRF no backend) | Dívida | P0 | `DEC` (D1) | `src/auth/` (novo) | A fazer |
| AUTH-03 | Contexto de sessão + armazenamento (`entrar`, `sair`, usuário atual, recarregar `/auth/me` ao abrir o app) | Nova | P0 | AUTH-01, AUTH-02 | `src/context/AuthContext.jsx`, `src/auth/sessao.js` | A fazer |
| AUTH-04 | `client.js`: enviar `Authorization`; tratar `401` (encerrar sessão) sem disparar na chamada de login | Modif. | P0 | AUTH-03 | `src/api/client.js` | A fazer |
| AUTH-05 | Tela `/login` (e-mail + senha; mensagens para 401, 403 usuário inativo e 429) | Nova | P0 | AUTH-03 | `src/pages/Login.jsx`, `src/layouts/AuthLayout.jsx` | A fazer |
| AUTH-06 | Guardas de rota: logado (com `state.de` para voltar à página pretendida) e só-visitante; redirecionar `/` conforme a sessão | Nova | P0 | AUTH-03 | `src/components/RotaProtegida.jsx`, `RotaVisitante.jsx`, `src/App.jsx` | A fazer |
| AUTH-07 | Menu do usuário na barra superior (nome, e-mail, "Log out", fecha com Esc/clique fora) e botão de sair na tela inicial | Nova | P1 | AUTH-03 | `src/components/Topbar.jsx`, `src/pages/Inicio.jsx` | A fazer |
| AUTH-08 | Ao sair: limpar o cache do React Query e os alertas lidos locais | Nova | P1 | AUTH-03 | contexto de sessão | A fazer |
| AUTH-09 | Marcar alerta como lido **por usuário no servidor** (`AlertaLeitura`), em vez de `localStorage` | Modif. | P1 | AUTH-04, `BACK` (`AlertaResponse` precisa de `entidade`/`entidade_id`; endpoint de leitura) | `src/context/UiContext.jsx`, `AlertasPeek.jsx` | Bloqueado |
| AUTH-10 | Reset de senha de outro usuário (ação "redefinir senha" da Tela 7) e troca da própria senha | Nova | P2 | AUTH-01, `BACK` | `src/pages/Usuarios.jsx`, `src/forms/formSpecs.js` | A fazer |
| AUTH-11 | Expiração do token no cliente (o padrão do backend é 540 min) e aviso antes de expirar; refresh se o backend passar a oferecer | Nova | P2 | AUTH-04, `BACK` | contexto de sessão | A fazer |
| AUTH-12 | Testes: login ok/erro, redirecionamentos, 401 no meio do uso, logout limpa cache | Dívida | P1 | AUTH-06, QUAL-01 | `src/**/*.test.*` (novo) | A fazer |
| AUTH-13 | Atualizar `README.md`, `ESTRUTURA.md`, `DIAGNOSTICO.md` (seção 3) e `scripts/gerar-contrato.mjs` | Dívida | P1 | AUTH-06 | docs | A fazer |

**Enquanto AUTH-01..06 não existirem:** não publicar o front nem expor a API fora de rede interna (README, item 7).

---

## 2. Dependências do backend (bloqueiam ou refinam o front)

Estado conferido em 01/10/2026 contra o commit `504a906` do backend (leitura do código, sem executá-lo). Nada disto é alterado por este repositório. A autenticação (seção 1) será discutida **depois da entrega do MVP**.

| ID | Item | Tipo | Prio. | Depende de | Impacto no front | Status |
|---|---|---|---|---|---|---|
| BACK-01 | ~~Routers e services das entidades~~ **Feito no backend** (commit `8185786`): `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios`, `alertas` e `logs`. Edição é `PUT`; listas por `skip`/`limit`; excluir inativa. O front já usa esses caminhos | Backend | P0 | `BACK` | `src/api/servicos.js` | Feito |
| BACK-02 | ~~`ProdutoCreate` sem `projeto_id`~~ **Resolvido no sentido inverso:** o modelo `Produto` ganhou `projeto_id` (obrigatório) e `meta_id` ficou opcional. O formulário do produto agora exige o projeto | Backend | P0 | `BACK` | `src/forms/formSpecs.js` | Feito |
| BACK-03 | ~~`numero` opcional em `MetaCreate` e `EtapaCreate`~~ **Resolvido (aceito):** o sistema roda em localhost, então o front sugere o próximo número com um `GET` extra antes de criar (`proximoNumero` em `src/api/listagens.js`). Só colidiria se duas pessoas criassem ao mesmo tempo | Backend | P3 | — | `src/api/servicos.js` | Resolvido |
| BACK-04 | Expor consumo (%), saldo, executado e semáforo por rubrica (schema ou endpoint de resumo) | Backend | P1 | `BACK` | Barras de consumo, gauge, semáforo e KPIs do projeto hoje mostram "—" | A fazer |
| BACK-05 | ~~`GET /dashboard`~~ **Resolvido (aceito):** os cálculos ficam no front (`src/api/dashboard.js`), que passa a usar a rota se ela um dia existir. `GET /alertas` já existe | Backend | P3 | — | `src/api/dashboard.js` | Resolvido |
| BACK-06 | CORS: `expose_headers=["Content-Disposition"]` (nome do CSV baixado). O `.env.example` do backend já libera `localhost:3000`, `5173` e `8080` | Backend | P2 | `BACK` | `GET /usuarios/exportar` | A fazer |
| BACK-07 | `GET /usuarios/exportar`: **aceito** que o front gere o CSV (reserva local). A trilha de auditoria **já existe** (`GET /logs`, com filtros de usuário, entidade e ação): falta a tela (FE-04) | Backend | P3 | — | `src/pages/Usuarios.jsx` | Resolvido (aceito) |
| BACK-08 | ~~Paginação~~ resolvida (`skip`/`limit`). **Resta:** `apenas_ativos=true` como padrão (ou o parâmetro em `/produtos`), porque projetos, financiadores, produtos e usuários devolvem inativos e o front esconde-os sozinho | Backend | P2 | `BACK` | `soAtivos` em `src/api/servicos.js` | Em andamento |
| BACK-09 | ~~Escopos do Dashboard no banco~~ **Resolvido de outro jeito:** o projeto ganhou `instituicao` (`ITCBIO` ou `UFPE`) e as abas do Dashboard são essa instituição. Saíram `/escopos`, `escopo_id` e o formulário de escopo | Backend | P2 | `DEC` (D4) | `Dashboard.jsx`, `formSpecs.js` | Feito |
| BACK-10 | Alinhar `MAPA_DE_TELAS_E_PROTOTIPOS.md` com os schemas (campos que só o mapa cita) | Dívida | P2 | `DEC` (D3) | Define se aditivos, CNPJ, favorecido etc. entram | A fazer |
| BACK-11 | Rodar `npm run validar-backend` no CI do backend ou do front sempre que `schemas/` mudar (o job `contrato-backend` do CI do front já roda) | Dívida | P2 | QUAL-04 | Evita divergência silenciosa | Em andamento |
| BACK-12 | **Router de limiares** (`/limiares`: `GET/POST` e `GET/PUT/DELETE /{id}`); schemas e repositório já existem. Sem ele os limiares só podem ser lidos (os 4 padrão nascem com o projeto) | Backend | P0 | `BACK` | `src/pages/ProjetoDetalhe.jsx`, `NovoElemento.jsx`; reativar com `VITE_RECURSO_LIMIARES=true` | A fazer |
| BACK-13 | **Mantida como está.** A inativação segue a regra do backend: um financiador só sai da lista depois que **todos** os seus projetos estiverem inativos (hoje a trava conta qualquer projeto vinculado). Quando o servidor recusa, o front mostra o motivo num **alerta** (`DialogoAviso`). `nome` e `apelido` de projeto continuam únicos entre os inativos | Backend | P3 | `DEC` (D5) | `src/components/DialogoAviso.jsx`, `PaginaFormulario.jsx` | Aceito |

---

## 3. Funcionalidades do front a adicionar ou modificar

| ID | Item | Tipo | Prio. | Depende de | Onde | Status |
|---|---|---|---|---|---|---|
| FE-01 | ~~Botões de editar meta e etapa e edição de dedução~~ (feito: ✎ na árvore do planejamento e deduções dentro de cada rubrica). ~~Listagem/extrato de deduções~~ **feito:** tela `/deducoes` (Consulta de Deduções), com busca, filtro por projeto/financiador/período/faixa de valor e ordenação. **Resta:** listagem de etapas | Nova | P2 | BACK-01 | `src/pages/ConsultaDeducoes.jsx`, `src/api/listagens.js`, `src/data/filtros.js` | Em andamento |
| FE-02 | Exclusão: **feito no front** (botão Excluir com diálogo em todas as telas de edição, menos usuário; o backend inativa ou apaga conforme o recurso e o front esconde os inativos). **Resta:** reativar um registro inativado (hoje só pelo formulário, abrindo a URL à mão) | Modif. | P2 | BACK-13 | `src/pages/PaginaFormulario.jsx`, `src/api/servicos.js` | Em andamento |
| FE-03 | **Detalhe do financiador.** O cartão já mostra número de projetos, total orçado e o atalho "Ver projetos" (listagem filtrada); falta, se quiserem, uma tela própria (contatos, histórico de convênios) ou aceitar o cartão como suficiente | Nova | P3 | BACK-01, `DEC` | `src/pages/Financiadores.jsx` | A fazer |
| FE-04 | **Tela de Auditoria** (`/usuarios`, seção 2 do mapa de telas): filtros, tabela, exportar. O backend já tem `GET /logs` | Nova | P1 | BACK-07 | `src/pages/Usuarios.jsx` ou rota nova | A fazer |
| FE-05 | **Central de alertas** (`/alertas`, Tela 8): filtros por projeto/nível/categoria/período | Nova | P2 | BACK-05 | página nova | A fazer |
| FE-06 | **Relatórios e carga Excel** (Tela 6): importar planilha, pré-visualizar, exportar relatórios | Nova | P2 | `BACK` (módulo 7), `DEC` | página nova | A fazer |
| FE-07 | Ligar consumo, saldo e semáforo quando o backend expuser (barras, gauge de orçamento e de cronograma, KPIs) | Modif. | P1 | BACK-04 | `Projetos.jsx`, `ProjetoDetalhe.jsx`, `Dashboard.jsx` | Bloqueado |
| FE-08 | Dashboard: ranking dos 5 maiores consumos, barras por rubrica, filtro de projeto e de período na curva S (mapa de telas, Tela 2) | Nova | P2 | BACK-05 | `src/pages/Dashboard.jsx` | A fazer |
| FE-09 | **Gantt (página escondida por enquanto):** reativar com `VITE_RECURSO_GANTT=true` quando for liberada. Antes: planejado x realizado, marcador "hoje", modo de visualização (mês/semana), tarefas com ids seguros e teste do gráfico (o jsdom não desenha o SVG) | Modif. | P2 | `DEC` (quando liberar) | `src/config/recursos.js`, `src/components/GanttChart.jsx`, `Cronograma.jsx` | Bloqueado |
| FE-10 | ~~Confirmar antes de perder um formulário ao sair pela barra lateral ou pelo botão voltar~~ **Feito:** `App.jsx` passou a usar `createBrowserRouter`/`RouterProvider` (exigido pelo `useBlocker`); `PaginaFormulario.jsx` agora bloqueia qualquer navegação dentro do app com alterações não salvas (antes só cobria Cancelar e fechar a aba), e também passou a pedir confirmação antes de gravar (diálogo "Salvar X?") | Modif. | P3 | — | `src/App.jsx`, `src/pages/PaginaFormulario.jsx`, `src/testes/utilitarios.jsx` | Feito |
| FE-11 | Formulários: selects em cascata (~~natureza depende da categoria~~ **feito**: `naturezaDespesaOpcoes` carrega a `categoria` e `resolverOpcoes()` filtra por ela, igual já fazia com etapa/meta; etapa do produto filtrada pela meta já estava feita), **resta:** máscara de moeda, datas dentro do período do projeto | Modif. | P2 | — | `src/forms/formSpecs.js`, `src/data/dados.js` | Em andamento |
| FE-12 | Esconder "Número" de meta/etapa e deixar o backend numerar | Modif. | P3 | BACK-03 | `src/forms/formSpecs.js` | Bloqueado |
| FE-13 | Múltiplo status do projeto com chips em vez de `<select multiple>`; foco inicial no primeiro campo do formulário | Modif. | P3 | — | `src/components/CampoFormulario.jsx` | A fazer |
| FE-14 | Busca no servidor nas listas que crescerem (a paginação por `skip`/`limit` já é usada) | Modif. | P3 | — | `src/api/servicos.js`, telas | A fazer |
| FE-15 | Segurança do CSV local (reserva): neutralizar células que começam com `=`, `+`, `-`, `@` | Modif. | P1 | — | `src/pages/Usuarios.jsx` | A fazer |
| FE-16 | Decidir se a reserva local do CSV continua (ela esconde a falta do endpoint em produção) | Modif. | P2 | `DEC` (D6), BACK-07 | `src/pages/Usuarios.jsx` | A fazer |

---

## 4. Qualidade, infraestrutura e acessibilidade

| ID | Item | Tipo | Prio. | Depende de | Onde | Status |
|---|---|---|---|---|---|---|
| QUAL-01 | ~~Testes com Vitest + Testing Library~~ **Feito:** 150 testes (unidade, API com servidor HTTP falso, telas, roles, rotas, redirect; `npm test`). **Resta:** cobertura do restante das telas (Produtos: edição, Cronograma) e medir cobertura | Dívida | P2 | — | `src/**/*.test.*` | Em andamento |
| QUAL-02 | ~~Fluxo ponta a ponta com Playwright~~ **Unificado em QUAL-11** (mesmo escopo, mais completo) | Dívida | — | — | — | Substituído |
| QUAL-03 | ~~Travar mocks em produção~~ **Feito:** `npm run build` falha com `VITE_USE_MOCKS=true`, salvo `VITE_PERMITIR_MOCKS_EM_PRODUCAO=true` (demonstração) | Dívida | P0 | — | `vite.config.js` | Feito |
| QUAL-04 | ~~CI (GitHub Actions)~~ **Feito:** `lint`, `npm test` e `build` no job `front`; `validar-backend` no job `contrato-backend` (não bloqueia; precisa que o repositório do backend seja acessível ao Actions). **Resta:** rodar no GitHub e ajustar (repositório privado exige token) | Dívida | P1 | — | `.github/workflows/ci.yml` | Em andamento |
| QUAL-05 | Prettier + `.editorconfig` + regras extras de lint (hooks, acessibilidade, variáveis não usadas) | Dívida | P2 | — | `.oxlintrc.json`, raiz | A fazer |
| QUAL-06 | ~~Fallback de SPA~~ **Feito:** `public/_redirects` (Netlify/Cloudflare), `public/.htaccess` (Apache/Hostgator), `vercel.json` e `deploy/nginx.conf.example`, com testes. **Resta:** escolher a hospedagem, confirmar o redirect em produção (F5 numa rota interna) e definir a `VITE_API_URL` de produção | Dívida | P1 | `DEC` (D7) | `README.md` (Deploy) | Em andamento |
| QUAL-07 | Monitoramento de erros (Sentry ou similar) no `ErrorBoundary` | Dívida | P2 | `DEC` (D7) | `src/components/ErrorBoundary.jsx` | A fazer |
| QUAL-08 | Configuração de URL da API em tempo de execução (hoje é fixada no build) | Dívida | P3 | — | `index.html`, `client.js` | A fazer |
| QUAL-09 | Proxy de desenvolvimento no Vite para a API (evita CORS em dev) | Dívida | P3 | — | `vite.config.js` | A fazer |
| QUAL-10 | Publicar o app em **subpasta** (ex.: `/sigpro/`): `base` do Vite + `basename` do roteador + ajustar o `RewriteBase` do `.htaccess` (hoje só a raiz do domínio é suportada) | Dívida | P3 | `DEC` (D7) | `vite.config.js`, `src/App.jsx`, `public/.htaccess` | A fazer |
| QUAL-11 | Teste ponta a ponta em navegador de verdade (Playwright): fluxo criar projeto → aparecer na lista → editar → excluir, e o redirect com F5 numa rota interna | Dívida | P2 | — | `e2e/` (novo) | A fazer |
| A11Y-01 | Sidebar responsiva no celular (drawer + botão de menu) | Modif. | P1 | — | `src/components/Sidebar.jsx`, `AppLayout.jsx` | A fazer |
| A11Y-02 | **Feito:** tabela de usuários como `<table>` (legenda, `th scope`), buscas como `role="search"`, formulários com nome acessível (com testes). **Resta:** abas com `role="tablist"`/`tab`/`aria-selected`; "pular para o conteúdo"; `<main>` na tela inicial | Modif. | P2 | — | `Dashboard.jsx`, `ProjetoDetalhe.jsx`, `Produtos.jsx`, `Inicio.jsx` | Em andamento |
| A11Y-03 | Contraste de `--color-muted-4` e `--color-muted-5` (abaixo de 4,5:1) | Modif. | P2 | — | `src/index.css` | A fazer |
| A11Y-04 | Alternativas em texto para gráficos, gauge e Gantt; `aria-busy` no botão "Salvando…" | Nova | P2 | — | gráficos, `src/pages/PaginaFormulario.jsx` | A fazer |
| DIV-01 | ~~Separar provedor e hook do `UiContext`~~ **Feito:** o hook e o contexto estão em `src/context/useUi.js` e o lint não tem mais avisos | Dívida | P3 | — | `src/context/` | Feito |
| DIV-02 | Cancelar requisições ao navegar (repassar o `signal` do React Query ao `fetch`) | Dívida | P3 | — | `src/api/client.js`, `servicos.js` | A fazer |
| DIV-03 | Refinar `invalidateQueries()` (hoje invalida o cache inteiro a cada gravação) | Dívida | P3 | FE-14 | `src/hooks/useDados.js` | A fazer |
| DIV-04 | Remover `public/alertas.svg` (sem uso) e `@types/react*` (JavaScript, sem TypeScript) | Dívida | P3 | — | `public/`, `package.json` | A fazer |
| DIV-05 | Fontes do Google Fonts como dependência externa: hospedar localmente se houver CSP restrita | Dívida | P3 | `DEC` (D7) | `index.html` | A fazer |

---

## 5. Ordem sugerida

1. **Destravar a integração:** BACK-01, BACK-02 (e BACK-03), depois QUAL-03 e QUAL-06.
2. **Fechar o CRUD e proteger o que existe:** o restante de FE-01 e FE-02, FE-15, e QUAL-04 (CI rodando `npm test`, `lint`, `build` e `validar-backend`).
3. **Autenticação:** AUTH-01 a AUTH-06 juntos (não faz sentido em partes), depois AUTH-07 a AUTH-13.
4. **Dados calculados:** BACK-04, BACK-05 → FE-07, FE-08, FE-05.
5. **Auditoria e relatórios:** BACK-07 → FE-04, FE-06.
6. **Qualidade contínua:** QUAL-11 (ponta a ponta), A11Y-01 e o resto por prioridade.

---

## 6. Decisões pendentes

| ID | Pergunta | Quem decide | Afeta |
|---|---|---|---|
| D1 | Token em `localStorage` ou cookie `httpOnly`? (o cookie exige CORS com credenciais e proteção CSRF no backend) | equipe (front + backend) | AUTH-02..04 |
| D2 | ~~Métodos de edição~~ **Decidido pelo backend:** `PUT` (corpo parcial). O front usa `PUT` | backend | BACK-01, `servicos.js` |
| D3 | Qual documento prevalece quando `MAPA_DE_TELAS_E_PROTOTIPOS.md` e os schemas divergem (aditivos, CNPJ, favorecido, datas da meta, status do produto...)? | equipe | BACK-10, FE-01, FE-06 |
| D4 | ~~Modelo de escopos~~ **Decidido pelo backend:** `instituicao` no projeto (`ITCBIO` ou `UFPE`) | negócio + backend | Dashboard |
| D5 | Exclusão: o backend **inativa** projetos, financiadores, rubricas, deduções e produtos e apaga metas e etapas; a regra de BACK-13 fica como está. Falta decidir só como reativar um registro inativado | negócio + backend | FE-02 |
| D6 | Manter a reserva local do CSV de usuários quando o endpoint existir? | equipe | FE-16 |
| D7 | Onde será hospedado (define fallback de SPA, CSP, monitoramento e fontes)? | infraestrutura | QUAL-06, QUAL-07, DIV-05 |
| D8 | Regras em que o front é mais rígido que o schema: `valor_orcado`, `categoria`, `valor_previsto`, `status_financeiro`, `meta_id` — manter ou seguir o schema? (lista no `npm run validar-backend`) | negócio | `formSpecs.js` |
| D9 | ~~Senha mínima~~ **Decidido pelo backend:** 8 caracteres, 1 maiúscula, 1 minúscula e 1 número (o front valida igual) | backend | AUTH-10 |

---

## 7. Roteiro de aceite contra o backend rodando

Como subir: no backend, `uv sync`, `uv run alembic upgrade head`, opcionalmente o seed (`uv run python -m src.scripts.seed_inicial`) e `uv run uvicorn src.main:app --reload --port 8080` (o CORS do `.env.example` dele já libera `localhost:3000`, `5173` e `8080`). No front, em `.env`: `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:8080`, depois `npm run dev` (abre em `http://localhost:3000`).

- [ ] Criar **financiador** (com e sem logo); aparece na lista e na busca.
- [ ] Criar **projeto** (escolhendo a instituição, ITCBIO ou UFPE) com esse financiador; aparece na lista, no filtro por financiador e na aba da instituição no Dashboard.
- [ ] Abrir o projeto: mostra financiador, instituição e os 4 limiares padrão.
- [ ] Criar **rubrica** e **dedução**; o saldo a alocar do projeto bate com a fórmula.
- [ ] Criar **meta** (o número é sugerido), **etapa** e **produto** (com projeto, sem meta, e com meta).
- [ ] **Editar** um registro de cada recurso (o formulário abre preenchido; campos travados não mudam). A edição é `PUT`.
- [ ] Provocar um **422** (nome de 1 letra; senha de usuário sem maiúscula) e um **400** (nome de financiador repetido): a mensagem aparece na tela.
- [ ] **Excluir** um financiador com projeto e um projeto com dedução: o servidor recusa e o motivo aparece num alerta. Excluir um projeto sem dedução: some das listas.
- [ ] Trocar o **status** de um produto e de um usuário (center peek, depois confirmação).
- [ ] F5 numa rota interna (ex.: `/projetos`): carrega sem 404.

---

## Histórico

- 06/10/2026 (8): cartões de Projetos ganharam uma faixa colorida no topo (cor da instituição, igual já fazia em Financiadores e na prévia do Dashboard). Cartões de Financiadores e de Rubrica (Execução Financeira) corrigidos: Financiadores usava altura de linha fixa (`grid-rows`) que descoordenava o rodapé quando a descrição variava de tamanho — virou `flex flex-col` com o rodapé fixado embaixo (`mt-auto`) e voltou a ter um `max-w` (tinha sido perdido ao trocar o carrossel pela grade, deixando os cartões esticados demais com poucos itens por linha); o botão "+ dedução" do cartão de rubrica estava maior (34px) que o mesmo botão dentro do center-peek (28px) — agora os dois usam o mesmo tamanho.
- 06/10/2026 (7): todas as listagens (Financiadores, Projetos, Produtos, Usuários, Consulta de Deduções) agora paginam de 50 em 50 (`data/paginacao.js`, `components/Paginacao.jsx`; página fica em `?pagina=` na URL, some quando cabe tudo numa página). No preview de cada rubrica (Execução Financeira), a lista de deduções mostra só as 3 primeiras, com rolagem para o resto — o center peek (clicando no cartão) continua mostrando todas.
- 06/10/2026 (6): botões de **Exportar CSV** (igual ao de Usuários) em Financiadores, Listagem de Projetos e Consulta de Deduções — exportam só os registros que passam pelos filtros/ordenação aplicados na tela. Lógica de CSV (`gerarCsv`/`salvarArquivo`) extraída pra `data/csv.js`, reaproveitada por `Usuarios.jsx`. O "+ dedução" (cartão da rubrica e peek de detalhe) virou o mesmo ícone "+" padrão das outras telas, só que verde (`--color-ok`, com `--color-ok-soft` novo no hover).
- 06/10/2026 (5): fundo desfocado (`backdrop-blur-sm`) atrás de todo center-peek (seletor de status, diálogos de confirmação/aviso, detalhe de rubrica, central de alertas); os três atalhos de criar do Cronograma (meta/etapa/produto) passaram do círculo com "+" pro mesmo símbolo do botão "Novo elemento" da barra superior, em cinza.
- 06/10/2026 (4): Financiadores trocou o carrossel horizontal por cartões em grade (igual a Projetos e Consulta de Deduções), a pedido — era inconsistente com o resto do app ter só essa tela em carrossel.
- 06/10/2026 (3): gráfico Evolução Financeira do Dashboard trocou de orçado/executado acumulado por mês para deduções por mês, empilhadas por natureza da despesa (como o gráfico de barras por projeto); clicar num mês abre a Consulta de Deduções já filtrada naquele período (`periodoDoMes` em `data/filtros.js`).
- 06/10/2026 (2): novo gráfico no Dashboard — barras empilhadas de Projetos x Natureza das Rubricas (valor previsto), filtrado pela aba de instituição como os demais números (`GraficoNaturezaRubricas.jsx`, `rubricasPorNatureza` em `api/dashboard.js`).
- 06/10/2026: nova tela `/deducoes` (Consulta de Deduções — FE-01): todos os lançamentos do sistema, com busca, filtro por projeto/financiador/período/faixa de valor e ordenação; `servicos.deducoes.listar` passou a juntar rubrica → projeto → financiador (`listarDeducoes` em `api/listagens.js`).
- 02/10/2026 (2): aba "Planejamento Físico" renomeada para "Cronograma" e reordenada antes de Execução Financeira (FE-10 reaberto só no nome, sem mudar a URL); center peek de detalhe da rubrica (especificações e deduções) ao clicar no cartão em Execução Financeira; natureza da despesa passou a depender da categoria escolhida (primeira metade de FE-11).
- 02/10/2026: FE-10 feito (roteador de dados + `useBlocker`: confirmação ao sair de um formulário sujo por qualquer caminho, não só Cancelar/fechar aba) e confirmação antes de salvar (novo, não estava na lista); rebrand para FRIDAy (nome, logo, fontes Manrope/Nunito Sans) e paleta de cores ampliada nas telas.
- 01/10/2026 (2): BACK-03, BACK-05 e BACK-07 resolvidos por aceite (cálculos e CSV ficam no front; localhost), BACK-13 mantida com alerta de recusa; autenticação fica para depois do MVP. `CRONOGRAMA_MVP.md` e `VALIDACAO_BACKEND.md` removidos: as pendências do backend estão na seção 2 e o roteiro de aceite na seção 7. `servicos.js` dividido em módulos e `ProjetoDetalhe.jsx` dividido por aba.
- 01/10/2026: backend (`8185786`) ganhou routers e services: BACK-01, BACK-02 e BACK-09 feitos, D2, D4 e D9 decididas; novos BACK-12 (router de limiares) e BACK-13. Front: `PUT`, `skip`/`limit`, abas do Dashboard por `instituicao` (ITCBIO e UFPE), dashboard calculado, produto com projeto, senha e logo do financiador, limiares escondidos.
- 29/09/2026: revisão geral dos `.md` (DIAGNOSTICO reescrito como 3ª edição; QUAL-02 unificado em QUAL-11; FE-03 reduzido; referências ao `FormModal` removidas).
- 29/09/2026: Gantt escondido por chave de recurso (FE-09 reescrito); redirect de rotas para as hospedagens (QUAL-06 parcial); 150 testes automatizados (QUAL-01 parcial); tabela e formulários com roles corretos (A11Y-02 parcial).
- 29/09/2026: busca e carrossel novos em Financiadores; abas de escopo do Dashboard passam a vir de um cadastro no banco (`/escopos`, proposta: BACK-09 reescrito, D4 reformulada); confirmação (diálogo) nas trocas de status de produtos e usuários.
- 29/09/2026: formulários viraram telas com rota própria (/{recurso}/novo, /{recurso}/:id/editar), com excluir; filtro por financiador visível na listagem de projetos; editar meta, etapa e dedução a partir do projeto (FE-01/FE-02 parciais, FE-10 e FE-13 reescritos).
- 29/09/2026: criação. Autenticação por token retirada do front; itens levantados a partir do `DIAGNOSTICO.md` e da validação contra o backend.

