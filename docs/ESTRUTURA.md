# Estrutura do Repositório

Guia rápido de cada pasta e arquivo do projeto, para você se localizar sozinha. Sempre que criar um arquivo novo, vale voltar aqui e adicionar uma linha.

## Visão geral

```
SIGPRO-Frontend/
├── index.html
├── package.json
├── vite.config.js
├── .oxlintrc.json
├── .env               (variáveis de ambiente, versionado)
├── README.md
├── ESTRUTURA.md
├── vercel.json        (redirect de rotas para a Vercel)
├── docs/              (contrato de envio, diagnóstico, TO-DO)
├── scripts/           (contrato e validação contra o backend)
├── deploy/            (exemplo de configuração do Nginx)
├── public/            (ícones — ver tabela abaixo)
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── a11y/          (testes de acessibilidade, por tema: tabelas, buscas, formulários, diálogos, teclado e nomes)
    ├── api/           (cliente HTTP, rotas do backend, backend falso)
    │   └── mock/
    ├── components/
    ├── config/        (chaves de recursos, ex.: Gantt escondido)
    ├── context/
    ├── data/
    ├── forms/
    ├── hooks/
    ├── hospedagem/    (testes da configuração de redirect das hospedagens)
    ├── layouts/
    ├── pages/
    └── suporte-testes/ (setup e utilitários dos testes; não tem testes dentro)
```

## Como tudo se conecta (do zero até a tela)

1. O navegador abre `index.html`, que carrega `src/main.jsx`, que monta `App`.
2. `App.jsx` monta os provedores (`ErrorBoundary` → React Query → `RouterProvider`, com `UiProvider` dentro da árvore de rotas porque usa `useNavigate`/`useLocation`) e define as **rotas**. É um roteador "de dados" (`createBrowserRouter`), exigido pelo `useBlocker` de `PaginaFormulario.jsx`. Cada página é carregada sob demanda (`React.lazy`).
3. **A primeira tela é o login (`/login`) e nada abre sem sessão**: `ExigeLogin` (usado pelo `AppLayout` e pela rota `*`) manda quem não tem sessão para `/login`, guardando a tela pedida em `state.de` para voltar a ela depois de entrar. `/` vai para `/dashboard` (e, sem sessão, para o login), uma URL desconhecida também leva ao login e quem já tem sessão que abre `/login` vai direto ao sistema. O login funciona só contra o backend falso: o Backend real ainda não tem `POST /login` (ver `docs/PROPOSTA_ROTAS_AUTH.md`) e a API segue aberta, então a guarda só controla o que o front mostra.
4. Uma **página** (`src/pages/`) pede dados com um **hook** de `src/hooks/useDados.js` (React Query), que chama `src/api/servicos.js`, que usa o `src/api/client.js` para falar com o backend (ou com `src/api/mock` se `VITE_USE_MOCKS=true`).
5. A página trata os três estados: carregando / erro (com "Tentar novamente") / vazio, usando `src/components/Estados.jsx`.
6. Botões "+" e "✎" chamam `useUi().openForm(...)`, que **navega** para a tela do formulário: `/{recurso}/novo` ou `/{recurso}/:id/editar` (`src/pages/PaginaFormulario.jsx`, montada a partir de `src/forms/formSpecs.js`). A tela de edição carrega o registro por `GET /recurso/{id}` e tem **Excluir** (`DELETE`) com confirmação. Ao salvar ou excluir, o cache do React Query é invalidado e a pessoa volta à tela de origem.

## Arquivos na raiz

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página HTML real que o navegador carrega (`lang="pt-BR"`), com o `<div id="root">` e a fonte IBM Plex Mono (Google Fonts); as fontes de texto e t�tulo s�o locais (`src/assets/fonts/`). |
| `package.json` | Dependências (React, React Router, TanStack Query, Tailwind, Recharts, frappe-gantt) e comandos: `npm run dev`, `build`, `lint`, `preview`, `test`, `test:watch`, `contrato` e `validar-backend`. Dev: Vitest, Testing Library e jsdom. |
| `vite.config.js` | Configuração do Vite: plugins do React e do Tailwind, um `resolve.alias` para o CSS da `frappe-gantt` (que não o declara em `exports`) e a seção `test` do Vitest (ambiente jsdom, arquivo de setup, backend falso sem latência e ambiente fixado para não depender do `.env` de quem roda). |
| `vercel.json` | Redirect de rotas para o `index.html` na Vercel (ver seção Deploy do `README.md`). |
| `deploy/nginx.conf.example` | Exemplo de servidor Nginx: `try_files` com fallback para o `index.html` e cache dos assets. Não é usado pelo build; é para copiar e ajustar. |
| `.oxlintrc.json` | Configuração do linter (`oxlint`). |
| `.env` | Variáveis de ambiente (`VITE_API_URL`, `VITE_USE_MOCKS`, `VITE_API_CASE`, `VITE_RECURSO_GANTT` e `VITE_MOCK_LATENCIA_MS`), explicadas no `README.md`. Versionado, sem segredos; ajustes só da sua máquina vão em `.env.local` (ignorado pelo Git). |
| `scripts/gerar-contrato.mjs` | `npm run contrato`: lê `src/forms/formSpecs.js` e gera `docs/CONTRATO_API.md`, o contrato de envio dos formulários para o backend. Nunca edite o `.md` à mão. |
| `scripts/validar-backend.mjs` | `npm run validar-backend`: lê `enums.py`, `schemas/*.py` e `models/*.py` do repositório do backend (pasta vizinha `../SIGPRO---Backend` ou `BACKEND_PATH`, **somente leitura**) e confere enums, campos, obrigatoriedade e limites de cada formulário. Lista erros do front, avisos, inconsistências do próprio backend e o que o front **adiantou** (propostas que dependem do backend). |
| `README.md` | Como rodar, variáveis de ambiente, como conectar ao backend, como fazer deploy (com os redirects por hospedagem) e como rodar os testes. |
| `ESTRUTURA.md` | Este arquivo. |

## `docs/`

| Arquivo | Para que serve |
|---|---|
| `CONTRATO_API.md` | **Gerado** por `npm run contrato`. O que cada formulário envia ao backend: rotas, campos em snake_case, tipos, obrigatoriedade, o que fica travado na edição e valores de enum. É o documento para entregar à equipe do backend. Não edite à mão. |
| `DIAGNOSTICO.md` | Diagnóstico do que ainda falta para o front ser funcional (sem contar a lógica de negócios do backend), com o estado de cada item. Serve de lista de pendências. |
| `TODO.md` | Lista viva de funcionalidades a adicionar ou modificar, com IDs, prioridade, dependências (do backend e entre itens) e decisões pendentes. Inclui o plano para reimplementar a autenticação, que foi retirada por enquanto. |

## `public/`

Arquivos servidos como estão, por caminho absoluto (ex: `/favicon.png`). Os ícones mais antigos ficam aqui porque `Icon.jsx` monta o caminho como string em tempo de execução (`/${name}.svg`); os novos ficam em `src/assets/icons/` (ver abaixo).

| Arquivo | Para que serve |
|---|---|
| `favicon.png` | Ícone da aba do navegador (o símbolo da logo). |
| `cronograma.svg` | Ícone do módulo Cronograma (página escondida por enquanto). |
| `home.svg`, `menu.svg`, `sino.svg`, `usuario.svg`, `filtro.svg`, `check.svg` | Ícones de interface (topbar, sidebar, filtro de Projetos, marcar alerta como lido). |
| `alertas.svg` | Sem uso hoje. Pode ser removido. |
| `_redirects` | Redirect de rotas para o `index.html` (Netlify e Cloudflare Pages). O Vite copia `public/` para o `dist/` no build. |
| `.htaccess` | O mesmo para Apache/Hostgator/cPanel (`mod_rewrite`). Arquivo oculto: fica na raiz do `dist/` e precisa ir junto no upload. |

## `src/`

### Arquivos soltos

| Arquivo | Para que serve |
|---|---|
| `main.jsx` | Ponto de entrada. Só monta o `<App />`. |
| `App.jsx` | Provedores, `QueryClient` (não tenta de novo erros 4xx), rotas com `lazy` (todas abertas, sem login), geração das duas rotas de cada formulário a partir de `FORM_SPECS`, redirect de `/cronograma` enquanto o Gantt está escondido e a página 404. |
| `index.css` | Tema visual: `@font-face` das fontes locais, cores e espaçamentos como variáveis (`--color-accent`, `--color-high`...) no bloco `@theme`. Texto: **Manrope** (`font-sans`); títulos: **Nunito Sans** (`font-serif` e `font-titulo`, e `h1` a `h3`). |
| `assets/fonts/` | Manrope e Nunito Sans (ambas SIL OFL; o arquivo de licença de cada uma acompanha a fonte, por isso está na pasta). |
| `assets/logo/` | Logo do INTEGRABIO com fundo transparente: `integrabio-logo.png` (símbolo + nome, menu aberto e tela inicial) e `integrabio-marca.png` (só o símbolo, menu recolhido). |

### `src/api/`

| Arquivo | Para que serve |
|---|---|
| `client.js` | Cliente HTTP (`api.get/post/put/patch/del` e `api.baixar` para arquivos). Não envia token (autenticação retirada por enquanto), tem timeout de 15 s, converte chaves camelCase ⇄ snake_case (`VITE_API_CASE`), interpreta erros (`ApiError` com `status`, `message` e `campos` por campo, incluindo o 422 do FastAPI). `baixar()` lê o nome do arquivo do header `Content-Disposition`. Converte as datas da API (`DD/MM/AAAA`, `DD/MM/AAAA HH:MM:SS`) para ISO e traduz o `429` do limite de tentativas. Com `VITE_USE_MOCKS=true` desvia tudo para `mock/`. |
| `servicos.js` | **Único** lugar com as URLs do backend: monta, por recurso, o que as telas chamam (`servicos.projetos.listar()`, `.criar()`, `.parcial()`, `servicos.usuarios.exportar()`...). Só **compõe** as peças abaixo; o comentário do topo diz o que o backend já define e o que ainda não existe. Editar é `PUT`. |
| `colecoes.js` | Peças comuns de qualquer coleção: `listarTudo` (pede as listas por `skip`/`limit` até a página vir incompleta), `soAtivos` (esconde o que o backend inativou), `crud` (listar, obter, criar, atualizar por `PUT`, remover) e `porId`. |
| `listagens.js` | Listagens que o backend devolve só com ids e as telas mostram com nomes: projetos (com o financiador), metas, etapas, produtos (projeto e meta), rubricas com projeto, **deduções (`listarDeducoes`, junta rubrica → projeto → financiador)**, `obterProjeto` (detalhe com financiador e limiares) e `proximoNumero` (sugere o número de meta e etapa). |
| `cronograma.js` | Árvore meta → etapa do projeto (aba Cronograma, ex-Planejamento Físico) e tarefas do Gantt, montadas a partir das coleções de metas e etapas. |
| `dashboard.js` | Números do Dashboard: usa `GET /dashboard` se existir; senão (404) **calcula**, por instituição, orçado, executado, saldo, distribuição por financiador, deduções por mês e por categoria da rubrica — visão geral e uma por projeto (`deducoesPorMes.{dados,categorias,porProjeto}`, gráfico Deduções ocorridas por mês) — valor orçado das rubricas por projeto e natureza da despesa (`rubricasPorNatureza`, gráfico de barras empilhadas) e saldo (orçado − gasto anterior − executado) por projeto e natureza, agrupado por categoria (`saldoPorCategoria`, toggle do gráfico Saldo Restante por Projeto), com as listas. "Executado" (KPI, `execucaoPorProjeto` e `saldoPorCategoria`) lê `rubrica.valorExecutado`, já calculado pelo backend (soma só deduções pagas e ativas — RubricaService) — só `deducoesPorMes` ainda soma a lista crua de `/deducoes`, porque precisa da quebra por mês/natureza. |
| `mock/fixtures.js` | Dados fictícios no formato dos schemas do backend (`titulo` da meta, `data_fim` e `instituicao` do projeto, `projeto_id` do produto, `status_financeiro`...). Não têm consumo nem saldo, porque o backend não os expõe. |
| `mock/fixturesDemo.js` | Base **de demonstração** (selecionada por `VITE_MOCK_DADOS=demo`, usada por `npm run dev:mock`): 9 projetos com nomes realistas baseados no seed do backend (etapas financeiras, repasses, Etapa Única, etapa vencida sem encerrar, projeto finalizado), 37 rubricas, ~226 deduções com itens, 46 limiares e 14 notificações. Gerada de forma determinística; `fixturesDemo.test.js` confere a integridade. Os testes continuam usando `fixtures.js`. |
| `mock/handler.js` | Backend falso em memória que imita os routers e services do backend lidos em `SIGPRO---Backend`: só aceita os campos conhecidos (o Pydantic descarta o resto), valida (422, inclusive a regra da senha), devolve **400** para duplicados e **404** para pai inexistente, listas em array por `skip`/`limit`, datas `DD/MM/AAAA`, `Decimal` como texto, `GET /projetos/{id}` detalhado (financiador e os 4 limiares padrão criados com o projeto), edição por `PUT`, **exclusão que inativa** (projetos, financiadores, rubricas, deduções, produtos, usuários) ou apaga (metas e etapas) e as travas `409`. Como no backend real, **não há** `GET /dashboard` (cai no 404 e o front calcula). Rubrica e projeto ganham `valorExecutado`/`saldoDisponivel` computados na leitura (`ler()`, soma das deduções ativas e `PAGO` daquela rubrica/projeto — mesma regra do `DeducaoService._debitar_execucao` real), pra `SaldoDaRubrica.jsx`, `ExecucaoFinanceira.jsx`, `PainelDeRisco.jsx` e `api/dashboard.js` funcionarem igual com mock ou backend real. A latência simulada é 300 ms (`VITE_MOCK_LATENCIA_MS`) e `reiniciarMock()` volta ao estado das fixtures (usado pelos testes). Só entra no bundle quando os mocks estão ligados (import dinâmico). |
| `mock/senhas.js` | `hashSenha`/`verificarSenha` do backend falso: SHA-256 com uma "pimenta" fixa (não é segurança de verdade, o Backend usa bcrypt). Os usuários das fixtures guardam só `senhaHash`; as senhas em texto estão em `docs/SENHAS_MOCK.md` e `senhas.test.js` confere os dois. `POST /login` no `handler.js`: 401 para e-mail ou senha errados (mesma mensagem), 403 para usuário inativo. |

### `src/context/`

| Arquivo | Para que serve |
|---|---|
| `UiContext.jsx` | Estado de interface: `openForm` (navega para a tela do formulário: `openForm(chave)` → `/x/novo`; `openForm(chave, registro)` → `/x/{id}/editar` se o registro tiver `id`; `openForm(chave, { projetoId })`, sem `id`, → `/x/novo?projetoId=...` já preenchido; a tela de origem vai em `state.voltar`), o peek de alertas (`openAlertas`), o toast (`showToast`) e guarda quais alertas foram lidos (no `localStorage`, o backend não guarda isso). |
| `useUi.js` | O contexto de interface e o hook `useUi()` que o lê. Fica fora de `UiContext.jsx` para esse arquivo exportar só o provedor (`UiProvider`). As telas importam `useUi` daqui. |
| `AuthContext.jsx` | Sessão de quem está logado (`{ token, usuario }`), guardada no `localStorage` (`sigpro_sessao`) para sobreviver ao F5; só vale uma sessão com token e usuário identificado. Expõe `login(email, senha)` (chama `servicos.auth.login`), `logout()` (apaga a sessão e limpa o cache de consultas, para a próxima pessoa não ver dados de quem saiu) e `atualizarUsuario()` (usado depois de "Editar informações"). |
| `useAuth.js` | O contexto de autenticação e o hook `useAuth()`, separados do provedor pelo mesmo motivo de `useUi.js`. |

### `src/forms/`

| Arquivo | Para que serve |
|---|---|
| `formSpecs.js` | Descrição declarativa dos formulários (`FORM_SPECS`: financiador, projeto, limiar, rubrica, dedução, meta, etapa, produto e usuário; os escopos são estáticos e não têm formulário): campos, tipos (incluindo `mes`, `booleano`, `corLimiar` — círculos de cor, valor único — e `elementoRelacionado` — select agrupado por `<optgroup>` que combina mais de uma lista da API, ex. metas e produtos sem meta/etapa, pros 3 níveis de cascata do limiar), obrigatoriedade, limites de tamanho/valor iguais aos dos schemas do backend, valor inicial (`padrao`), regras entre campos, o recurso da API onde cada um grava e metadados de tela (`lista`, `ajuda`, `voltarPara`, `excluir`, `proposto`/`pendenteBackend`). Selects relacionais (`opcoes: 'projetos'`) são resolvidos com dados **da API** em tempo de renderização, e `filtrarPor` limita as opções ao que foi escolhido em outro campo (a meta do produto só lista as metas do projeto escolhido); `requerListas` declara listas extras que um campo usa sem ser por `opcoes` (caso do `elementoRelacionado`). Quando os campos do formulário não batem 1:1 com os da API (caso do limiar: a cascata meta/etapa/produto/rubrica vira `escopo`/`escopoId`), `paraPayload(payload)` monta o payload de verdade antes de enviar e `paraFormulario(registro, listas)` faz o caminho inverso ao editar; campos só-de-UI usam `virtual: true` (não existem no schema) e o spec declara `produzCampos` (o que `paraPayload` sintetiza) — assim `npm run validar-backend` não os acusa de inconsistência. Os specs de projeto, rubrica, meta, etapa e produto têm `escopoLimiar` (o escopo de `LimiarProjeto` correspondente) e um campo virtual `novosLimiares` (tipo `limiares`, nunca vai no payload do próprio recurso) — é o "Limiares de alerta" desses formulários (existentes + "+ Adicionar limiar"), resolvido à parte em `PaginaFormulario.jsx`. `montarOpcoesDoCampo(campo, dados, listas)` monta a prop `opcoes` de um campo select/multiSelect/corLimiar/elementoRelacionado a partir do spec — extraído do laço de `PaginaFormulario.jsx` pra ser reaproveitado por quem monta um campo avulso fora do fluxo normal do formulário (ex. a área "Novo limiar" de `GerenciarLimiaresModal.jsx`). Os campos seguem o `schema.dbml` do backend (notas `[FRONT - FORMULÁRIO]`); `npm run validar-backend` confere isso. |
| `rotas.js` | `caminhoNovo`, `caminhoEdicao` e `prefillDaUrl`: as URLs das telas de formulário e o pré-preenchimento por parâmetros. |
| `validacao.js` | `validarFormulario` (obrigatórios, tamanhos, e-mail, URL, mês, números, regra da senha do backend, regras cruzadas) e `montarPayload` (converte texto em número, omite vazios, remove campos travados na edição e campos escondidos). Recebem também as listas carregadas da API, para campos que só aparecem quando há opções. |

### `src/hooks/`

| Arquivo | Para que serve |
|---|---|
| `useDados.js` | Um hook por dado (`useProjetos`, `useProjeto(id)`, `useNotificacoesEntregues`, `useDashboard(instituicao)`...), `useRegistro(recurso, id)` (carrega um registro para editar), `useDeducoes`, mais `useSalvarRegistro`, `useAtualizarParcial` e `useExcluirRegistro` (gravam/excluem e invalidam o cache). |
| `useModalAcessivel.js` | Foco preso no modal enquanto aberto e devolvido ao fechar. |

### `src/components/`

| Arquivo | Para que serve |
|---|---|
| `Icon.jsx` | Ícone por nome: os de `src/assets/icons/` (`dashboard`, `usuarios`, `financiadores`, `projetos`, `produtos`, `novo`, `adicionar`, `editar`, `exportar`, `prioridade`, `status`, `usuario-ativo`, `usuario-inativo`) ou, se o nome não estiver lá, `public/<nome>.svg`. Traz também `IconeColorido`, que pinta um PNG com a cor pedida (usado em prioridade e status de produto). |
| `assets/icons/` | Ícones PNG com nome do arquivo de origem (traço preto, transparentes) e os dois interruptores de usuário em SVG (verde = ativo, vermelho = inativo). `Icon.jsx` expõe `meta`, `etapa` e `produto` (a prancheta, que é o ícone de produto em todo o sistema). |
| `Sidebar.jsx` | Menu lateral recolhível, com os links dos módulos; o item da tela atual fica sem link (`aria-current`), e módulos com chave desligada em `config/recursos.js` (Gantt) não aparecem. |
| `Topbar.jsx` | Título da tela (inclui as telas de formulário), botão de início e sino (conta só os **não lidos**). Ao lado do sino fica o `MenuUsuario`. |
| `ExigeLogin.jsx` | Guarda de rota: mostra os filhos só com sessão; sem ela vai para `/login` com `state.de` (a tela pedida). Os filhos nem são montados antes do login. Usada em `AppLayout.jsx` e na rota `*`. |
| `MenuUsuario.jsx` | Ícone de pessoa ao lado do sino: abre um menu pequeno (fecha com Esc ou clique fora) com o nome e e-mail de quem está logado, **Editar informações** e **Sair** (apaga a sessão e vai para `/login`). Sem sessão, o menu só oferece **Entrar**. |
| `PerfilModal.jsx` | Diálogo "Editar informações": nome, e-mail e "Mudar a senha" (opcional, campo de texto do tipo senha). Reaproveita as regras do formulário de usuário (`FORM_SPECS.usuario` + `validarFormulario`: nome 2+, e-mail válido e a regra de senha do backend: 8+ caracteres, maiúscula, minúscula e número) e grava por `PUT /usuarios/{id}`, a rota que já existe no Backend. Atualiza a sessão sem pedir login de novo. |
| `CampoFormulario.jsx` | Um campo de formulário dirigido por uma entrada de `FORM_SPECS` (texto, número, data, mês, select, multi-select, checkbox), com erro associado (`aria-invalid`). Exporta `CLASSE_INPUT` (a classe Tailwind base de quase todo campo), pra quem monta um campo avulso fora do fluxo normal do formulário usar a mesma aparência (ex. `GerenciarLimiaresModal.jsx`). `listaResponsaveis` (só a etapa usa) é um tipo de uso único: lista de linhas nome+e-mail (tabela `RESPONSAVEL` do backend, 1-N com a etapa), cada uma com botão de remover. `limiares` (projeto, rubrica, meta, etapa e produto usam, campo virtual `novosLimiares`): mesmo padrão de lista de linhas + "+ Adicionar", cada linha com Caráter/Valor/Nome/Cor (os mesmos controles do formulário de limiar); `PaginaFormulario.jsx` pré-popula essas linhas com os limiares já existentes do elemento (`GET /limiares?projeto_id=`) — uma linha com `id` é existente (Caráter travado, mostrado como texto; sem botão de remover) e vira `PUT`; uma linha sem `id` é nova (totalmente editável, com botão de remover) e vira `POST`, só depois do save do elemento principal ter sucesso. |
| `Dialogos.jsx` | Exporta os dois diálogos modais simples (`alertdialog`, foco preso, Esc): **`DialogoConfirmacao`** (confirmar/cancelar: usado para excluir, para descartar alterações e para **confirmar trocas de status** (produtos e usuários). **`DialogoAviso`** (um botão só): mostra por que o servidor recusou uma ação, como excluir um financiador que ainda tem projetos. |
| `Paginacao.jsx` | Navegação "‹ Página N de M ›" entre páginas de uma listagem; some sozinha quando cabe tudo numa página (ver `data/paginacao.js`). |
| `DetalheRubrica.jsx` | **Center peek** só de leitura: especificações da rubrica (categoria, natureza, vigência, valores, observação) e a lista completa de deduções, com atalhos para editar a rubrica, editar uma dedução ou lançar uma nova. Abre ao clicar no cartão da rubrica em `ExecucaoFinanceira.jsx` (fora dos botões internos). |
| `NotificacoesAoEntrar.jsx` (inclui `AlertaNotificacao` e `MudancaDeIntervalo`) | Ao entrar no app, alerta por notificação de limiar (elemento, limiar, intervalo) com Ok e Mudar intervalo (`MudancaDeIntervalo`); lógica de quando mostrar em `data/notificacoes.js`. |
| `PreviasDoFormulario.jsx` | Exporta duas prévias somente leitura que o formulário mostra ao lado de um campo. **`SaldoDaRubrica`**: no formulário de dedução, ao lado do select "Rubrica e etapa": saldo restante da fatia escolhida (orçado da etapa − deduzido; vem de `montarFatias` em `data/financeiro.js`). Ligado pela chave `mostrarSaldo` do campo no `formSpecs.js`. **`DivisaoPorEtapa`**: no formulário de rubrica, abaixo de "Valor total", mostra como o valor será dividido entre as etapas do projeto (mesma conta de `dividirPorEtapas`; some com menos de 2 etapas). |
| `projeto/ModalEncerrarEtapa.jsx` | Encerrar uma etapa financeira: mostra o saldo restante e, havendo próxima etapa, pergunta se repassa e como (igualmente entre as rubricas ou editando à mão, soma tem que fechar). Na última etapa só marca como concluída. |
| `AlertasModal.jsx` (exporta também `AlertasPeek`, o conteúdo da janela) | O sino da barra superior: modal com o histórico das notificações **já entregues** (`ultimoEnvio`), um card de texto por notificação, da mais recente à mais antiga (10 por vez, com "Ver mais" para o resto; o sino não tem selo numérico). Esc e clique fora fecham. |
| `Estados.jsx` | `Carregando` e `ErroCarga` (com "Tentar novamente"). |
| `ErrorBoundary.jsx` | Evita a tela em branco quando algo lança erro ao renderizar. |

### `src/data/`

| Arquivo | Para que serve |
|---|---|
| `dados.js` | **Só constantes e formatadores**, nenhum registro: `corPorcentagem`, `formatarMoeda`, `formatarData`, `rotuloProjeto`, cores de status e os enums do backend como `{ valor, rotulo }` (`statusProjetoOpcoes`, `situacaoFinanceiraOpcoes`/`situacaoEnvioOpcoes`/`situacaoNotaFiscalOpcoes`...). O `valor` é **exatamente** o do `enums.py` do backend (escrito à mão, não derivado); `npm run validar-backend` detecta qualquer divergência. Inclui também `formatarMoeda` (aceita o `Decimal` em texto), `rotuloMeta`/`rotuloEtapa` e as cores de nível de alerta. |
| `filtros.js` | `normalizar` (minúsculas, sem acentos), `filtrarProjetos` (texto + financiador), `FILTRO_SEM_FINANCIADOR`, `filtrarFinanciadores` (nome, sigla, site e descrição; cada palavra digitada precisa aparecer), `filtrarDeducoes`/`ordenarDeducoes`/`ordenacaoDeducoesOpcoes` (Consulta de Deduções: busca, projeto, financiador, status financeiro, período, faixa de valor e ordenação) e `periodoDoMes` (primeiro/último dia de um mês "AAAA-MM"; usado pelo clique num ponto do gráfico Deduções ocorridas por mês). |
| `planilha.js` | `gerarPlanilha` (linhas → `Blob` XLSX, via `write-excel-file`) e `salvarArquivo` (dispara o download). Usado pelos botões de exportar de Usuários, Financiadores, Projetos e Consulta de Deduções — sempre com a lista já filtrada/ordenada da tela, nunca a lista inteira. |
| `paginacao.js` | `paginar(lista, pagina)`: corta em páginas de 50 (`TAMANHO_PAGINA`), sem nunca passar do total (clampa pra última página válida se um filtro reduzir a lista). Usado por `Financiadores.jsx`, `Projetos.jsx`, `Usuarios.jsx` e `ConsultaDeducoes.jsx`, com `?pagina=` na URL (some quando `pagina=1`). A exportação usa sempre a lista inteira filtrada, não só a página visível. |

### `src/config/`

| Arquivo | Para que serve |
|---|---|
| `recursos.js` | Chaves de recursos: telas prontas mas escondidas do usuário, congeladas (`Object.freeze`) em `RECURSOS`. **`gantt`** (`VITE_RECURSO_GANTT`): página Cronograma Gantt (`/cronograma`); desligada, some do menu e a URL redireciona para `/dashboard` (a aba "Cronograma" do projeto é outra tela e fica ativa). **`limiares`** (`VITE_RECURSO_LIMIARES`): atalho "Novo limiar de alerta" no hub `/novo`; o "+" do Painel de Risco do projeto não depende dela. Uma chave liga com `true` ou `1` (qualquer caixa, espaços ignorados, função `ligado`); outro valor ou variável ausente deixa desligada. O valor é lido no build: mudar exige gerar de novo. Consultam as chaves: `Sidebar.jsx`, `App.jsx` (rota) e `NovoElemento.jsx`. Teste: `recursos.test.js`. |

### Testes (`npm test`)

Vitest + Testing Library + jsdom (**150 testes em 14 arquivos**). Usam o backend falso (sem latência) e são reiniciados a cada teste, então não precisam de rede nem do backend. Os arquivos `*.test.js(x)` ficam **ao lado do que testam**.

| Arquivo | O que cobre |
|---|---|
| `src/suporte-testes/setup.js`, `utilitarios.jsx`, `LocalAtual.jsx` | Preparação comum: `jest-dom`, polyfills do jsdom, limpeza e reinício do backend falso entre testes; `renderizarNaRota` monta uma página com roteador, React Query e `UiProvider`. |
| `src/forms/validacao.test.js`, `formSpecs.test.js` | Validação (obrigatório, tamanhos, e-mail, URL, mês, números, datas, campos condicionais), montagem do payload, integridade das specs, valores de enum do backend, rotas e pré-preenchimento. |
| `src/data/dados.test.js` | Formatadores, rótulos e os filtros (projetos e financiadores). |
| `src/api/http.test.js` | Cliente HTTP e serviços contra um **servidor HTTP de mentira** (sem mocks): snake/camel, datas, 422 do FastAPI, mensagens por status, download, erro de rede, paginação por `skip`/`limit`, `PUT`, produtos com `projeto_id`, numeração sugerida de meta e etapa e o dashboard calculado quando `/dashboard` responde 404. |
| `src/api/servicos.mock.test.js` | Serviços com o backend falso: adaptadores, criação, edição, validações (422/409) e exclusão com travas e cascatas. |
| `src/pages/*.test.jsx` | Telas: Financiadores (busca, grade), Projetos (filtro por financiador), Usuários (confirmação de status), Dashboard (abas por instituição), Detalhe do projeto e as telas de formulário (criar, editar, excluir, erros). |
| `src/a11y/tabelas.test.jsx` | Tabela de usuários: `table` com legenda, cabeçalhos de coluna e de linha, ações dentro da linha, `switch` com estado. |
| `src/a11y/buscas.test.jsx` | Buscas e filtros (Projetos, Financiadores, Contas e Consulta Financeira): `search` com nome, campos e listas com nome, Enter sem recarregar, contagem em região `aria-live`, breadcrumb. |
| `src/a11y/formularios.test.jsx` | Todos os formulários de `FORM_SPECS`: `form` com nome, todo controle e botão com nome acessível, `aria-required`, erro ligado ao campo (`aria-describedby`), lista suspensa de status. |
| `src/a11y/dialogos.test.jsx` | Diálogos (peek da rubrica e confirmação de exclusão): `dialog`/`alertdialog` modais com nome e descrição, foco entra, Tab preso, Esc fecha e o foco volta. |
| `src/a11y/teclado.test.jsx` | Teclado e abas: cartões clicáveis abrem com Enter e Espaço, botões internos não disparam o cartão, `tablist`/`tab` com `aria-selected` (seções do projeto e etapas financeiras). |
| `src/a11y/nomes.test.jsx` | Nomes acessíveis: nenhum botão ou link sem nome nas telas principais, "Editar <nome>" em vez de só "Editar", imagens decorativas com `alt=""`, cartões como `article` com título. |
| `src/a11y/autenticacao.test.jsx` | Login (formulário, campos rotulados, erro em `alert`), menu do usuário (`aria-expanded`, Esc) e diálogo Editar informações (modal, foco, Tab preso, `aria-invalid`). |
| `src/App.test.jsx` | Rotas do app: raiz (vai direto para `/dashboard`), 404, precedência de `/projetos/novo`, **Gantt escondido** (menu, redirect) e reativação pela chave. |
| `src/hospedagem/redirects.test.js` | Conteúdo dos arquivos de redirect (`_redirects`, `.htaccess`, `vercel.json`, exemplo do Nginx). |

### `src/layouts/`

| Arquivo | Para que serve |
|---|---|
| `AppLayout.jsx` | Sidebar + Topbar ao redor da página (com `Suspense` para o carregamento das páginas). |

### `src/pages/`

| Arquivo | Rota | Para que serve |
|---|---|---|
| `Dashboard.jsx` | `/dashboard` | **É a página inicial** (`/` redireciona pra cá; não existe mais uma tela "Início" separada). **As abas são a instituição do projeto**: "Todos", ITCBIO e UFPE (enum fixo do backend; não há botão de criar nem de editar). Trocar de aba recalcula os números (`useDashboard(instituicao)`). KPIs e gráficos, cada bloco com seu carregando/erro — sem mais prévias de projetos/alertas no topo (removidas; invertiam a hierarquia, com duas listas antes dos números-manchete). Cada bloco é um componente em `pages/dashboard/` (`CartaoValor`, `GraficoFinanciadores`, `GraficoSaldoRestante`, `GraficoEvolucao`, `GraficoNaturezaRubricas`, `StatusBackend`); a página só junta os dados e escolhe a aba. `GraficoNaturezaRubricas` filtra por projeto com um componente à parte (`FiltroDeProjetos.jsx`, pop-up pelo ícone de filtro — feito assim, em vez de embutido, pra outro gráfico poder reusar o mesmo padrão no futuro). `GraficoSaldoRestante` (substituiu "Orçado vs. Executado"; na mesma linha de `GraficoFinanciadores`, `grid-cols-[310px_1fr]` — 310px é o mínimo pra legenda do financiador não quebrar linha ao lado da rosca, achado por tentativa; o resto da linha é todo desse gráfico, o bastante pros nomes dos projetos ficarem na horizontal) é uma barra por projeto, clicável (leva à Visão Geral do projeto), cada uma de uma cor fixa (`CORES_PROJETO`, não `rotacaoCores` — essa usa `var(--color-...)`, que não funciona como `fill` de SVG do recharts nem dá pra clarear por matemática de hex); sem filtro é o saldo real (orçado − executado, executado já incluindo deduções, diferente do "Saldo a alocar" da aba Orçamento, que compara com o orçado nas rubricas). O toggle filtra por categoria da rubrica (`saldoPorCategoria` em `api/dashboard.js`): aí a barra de cada projeto empilha o saldo (orçado − gasto anterior − deduções) de cada natureza daquela categoria, em tons progressivamente mais claros da cor do projeto (`clarear()`). O gráfico fica centralizado e não esticado quando há poucas barras (largura máxima proporcional à quantidade). `GraficoNaturezaRubricas` colore cada natureza (até 21 no enum) pela posição FIXA dela em `naturezaDespesaOpcoes`, não pela posição entre as visíveis no recorte — a cor não muda ao trocar o filtro de projetos nem repete: `corPorIndice` (`pages/dashboard/cores.js`, compartilhado) usa a paleta de marca pras 8 primeiras e, dali em diante, matizes HSL espaçados pelo ângulo áureo (sempre distantes entre si no círculo de cores, por maior que N seja). |
| `Usuarios.jsx` | `/usuarios` | **Tabela de verdade** (`<table>` com legenda, `<th scope>` e nome da linha como `rowheader`), criar/editar, ativar/inativar (`PUT { status }`, em center peek e depois confirmação) e exportar planilha (XLSX) por `GET /usuarios/exportar` (se o endpoint não existir, gera a planilha no navegador). Inativar e reativar pedem **confirmação** em diálogo. **Paginado** (50 por página). |
| `Login.jsx` | `/login` | Só e-mail e senha. Erro (401/403) num alerta; "Esqueci a senha" abre um aviso "REGRA DE NEGÓCIO NÃO ESPECIFICADA" e não chama nada. Funciona contra o backend falso (`POST /login`); com o Backend real cai em 404 até a rota existir. Senhas de teste em `docs/SENHAS_MOCK.md`. |
| `Financiadores.jsx` | `/financiadores` | **Busca** (`role="search"`; nome, sigla, site, descrição; na URL: `?q=`) e cartões em **grade** (igual a Projetos e Consulta de Deduções; era carrossel horizontal, trocado a pedido; `auto-fill` com `1fr`, não `auto-fit` — "fill" não colapsa as trilhas vazias nem redistribui o espaço delas nas ocupadas, então os cartões não esticam além do razoável quando há poucos). Cada cartão mostra iniciais (cor rotativa), descrição, site, número de projetos e total orçado, **Ver projetos** (abre a listagem já filtrada por aquele financiador), ✎ e **Exportar** (planilha XLSX dos financiadores filtrados). **Paginado** (50 por página). |
| `ConsultaDeducoes.jsx` | `/consulta-financeira/deducoes` | Todas as deduções do sistema (não só as de uma rubrica), em grade de cartões — layout parecido com Financiadores (busca em pílula, cartão branco arredondado). Filtros na URL: busca (rubrica, nota fiscal, observação), projeto, financiador, status financeiro, período (`de`/`ate`) e faixa de valor (`valorMin`/`valorMax`), mais ordenação (`ordenar`: mais recentes/antigas, maior/menor valor; padrão mais recentes). "Limpar filtros" mantém a ordenação. ✎, **+** e **Exportar** (planilha XLSX da lista filtrada e ordenada) funcionam como em qualquer outra tela. **Paginado** (50 por página). |
| `ConsultaFinanceira.jsx` | `/consulta-financeira` | Porta de entrada da Consulta Financeira: a pessoa escolhe entre consultar **deduções** ou **rubricas**. A URL antiga `/deducoes` redireciona para `/consulta-financeira/deducoes`. |
| `ConsultaRubricas.jsx` | `/consulta-financeira/rubricas` | Todas as rubricas do sistema, com orçado, gasto, saldo e a conta efetiva (a da rubrica ou, sem ela, a do projeto). Busca e filtros (projeto, financiador, conta, categoria) e ordenação na URL; exporta a lista filtrada. Lógica em `data/consultaRubricas.js`. |
| `Projetos.jsx` | `/projetos` | Cards com busca por nome/código e **filtro por financiador visível**, dentro de um `<form role="search">` (com contagem por financiador e a opção "Sem financiador"), contador "N de M projetos", "Limpar filtros" e **Exportar** (planilha XLSX dos projetos filtrados). Faixa colorida no topo do card (cor rotativa, não a da instituição — só o emblema ao lado do nome usa a cor fixa de ITCBIO/UFPE). Busca e filtro ficam na URL (`?q=...&financiador=...`), então sobrevivem ao F5. **Paginado** (50 por página). |
| `ProjetoDetalhe.jsx` | `/projetos/:id` | Carrega o projeto e mostra a aba escolhida (`?aba=`, para voltar do formulário ao lugar certo). Id inexistente mostra "Projeto não encontrado". Cada aba é um componente em `pages/projeto/` que busca os próprios dados: **`VisaoGeral`** (dados do projeto e botão Editar, rubricas clicáveis que abrem a aba Orçamento, e o **`PainelDeRisco`**), **`ExecucaoFinanceira`** (aba "Orçamento"; saldo a alocar do projeto = orçado − Σ rubricas; busca, "+" de rubrica; cada cartão de rubrica mostra o próprio **saldo** = valor orçado − executado (`valorExecutado`, já calculado pelo backend), e até 3 deduções visíveis com rolagem para as demais — ✎ e **+** para lançar, mesmo "+" verde das outras telas; o cartão inteiro abre o `DetalheRubrica` com a lista completa; grade em `auto-fill`/`1fr`, mesmo motivo de Financiadores) e **`PlanejamentoFisico`** (árvore de metas e etapas com status, ✎ e visão detalhada ao clicar; os atalhos de criar meta/etapa/produto no canto usam o ícone do próprio elemento — maleta, mão com chave, prancheta — em cinza, não um "+" genérico; ao lado deles, **Exportar** (um arquivo XLSX com 3 abas — Metas, Etapas, Produtos — via `gerarPlanilhaComAbas`; sem endpoint correspondente, sempre gerado no front). Não existe mais uma página própria de Produtos: criar/editar um produto sempre passa por aqui). |
| `PainelDeRisco.jsx` | (componente de `VisaoGeral`) | Uma barra horizontal por elemento do projeto com limiar alocado (escopo polimórfico do `LimiarProjeto` do backend: PROJETO/META/ETAPA/PRODUTO/RUBRICA/DEDUCAO), agrupados por (escopo, escopoId, carater — CRONOGRAMA ou FINANCEIRO). Cada limiar do grupo é uma linha vertical pontilhada na posição do seu `valor` (0-100), com o nome alternando acima/abaixo da barra (pra não sobrepor) na cor configurada nele (`cor`, hex). A barra é cinza de propósito (quem chama atenção é a cor do limiar) e se preenche da esquerda pra direita com o progresso real (financeiro: `valorExecutado`/orçado, já calculado pelo backend em cada rubrica/projeto — não busca mais `/deducoes`; cronograma: % do prazo decorrido); sem dado suficiente (ex. Meta, sem prazo próprio), fica sem preenchimento. Título de cada barra alinhado à esquerda. Os limiares vêm de `useLimiaresDoProjeto` (`GET /limiares?projeto_id=`), não de uma lista embutida no projeto. Botão **Editar limiares** sempre visível, abre `GerenciarLimiaresModal`. É um `<section aria-label="Painel de Risco">` (achável por `getByRole('region', ...)` nos testes). |
| `GerenciarLimiaresModal.jsx` | (modal do botão "Editar limiares" de `PainelDeRisco`) | Todos os limiares do projeto (qualquer escopo), agrupados por elemento; cada um editável em nome/valor/cor (caráter travado, não muda depois de criado), com "Salvar" por linha (só aparece quando ela está suja) e `PUT /limiares/{id}` individual. Abaixo, uma área "Novo limiar" embutida reaproveita os campos do formulário completo "Novo Limiar de Alerta" (`FORM_SPECS.limiar`, cascata Meta/Etapa/Produto/Rubrica incluída) via `CampoFormulario` direto — cria um limiar de qualquer escopo do projeto, com a mesma validação (`validarFormulario`) e o mesmo `paraPayload` do formulário de página inteira. |
| `Cronograma.jsx` | `/cronograma` | Gantt por projeto. **Escondido por enquanto** (`config/recursos.js`): a URL redireciona para `/dashboard` e a página some do menu. O código está pronto; reative com `VITE_RECURSO_GANTT=true`. O wrapper da `frappe-gantt` (`GanttChart`, que limpa o gráfico ao trocar de tarefas ou desmontar) mora dentro do próprio arquivo. |
| `PaginaFormulario.jsx` | `/{recurso}/novo`, `/{recurso}/:id/editar` | **Uma tela por formulário** (nove: financiador, projeto, limiar, rubrica, dedução, meta, etapa, produto e usuário; as rotas são geradas de `FORM_SPECS` em `App.jsx`). Título, migalhas de pão, texto de ajuda, campos, validação, "Salvando…", erro da API por campo, confirmação antes de salvar, aviso ao sair com alterações não salvas por qualquer caminho (`useBlocker`) e botão **Excluir** (não existe para usuário: a conta é inativada). Pré-preenche campos pela URL. As listas da API (`listasNecessarias`) são buscadas aqui (não dentro do formulário): ao editar, `spec.paraFormulario(registro, listas)` já as usa pra reconstruir campos que não vêm prontos do registro (cascata do limiar) — a tela espera essas listas carregarem antes de montar o formulário nesse caso. |
| `NovoElemento.jsx` | `/novo` | Atalhos para cadastrar qualquer tipo de registro. |
| `NaoEncontrado.jsx` | `*` | Página 404. |

## Convenções que valem seguir

- **Nomes de arquivo de componente/página**: `PascalCase.jsx`; hooks `useAlgo.js`.
- **Cores**: sempre `var(--color-algo)`, definido em `src/index.css`.
- **Dados**: nenhuma tela importa registro de arquivo local. Dados vêm de um hook de `useDados.js`; a tela trata carregando, erro e vazio. Dados de exemplo só existem em `src/api/mock/fixtures.js`.
- **Nova chamada de API**: adicione em `servicos.js`, crie o hook em `useDados.js` e use na página. Nunca use `fetch` direto.
- **Novo campo de formulário**: adicione em `formSpecs.js`; validação e envio já seguem a spec. Depois rode `npm run validar-backend` (o campo precisa existir no schema do backend) e `npm run contrato`, e entregue o `docs/CONTRATO_API.md` atualizado ao backend.
- **Nomes de campo e valores de enum**: sempre os do backend (`src/schemas`, `src/models/enums.py`, `docs/diagrams/schema.dbml`). Não invente nem derive; um nome errado é descartado em silêncio pelo Pydantic.
- **Identificadores**: use `id` (não o nome) como valor de selects e como `key` de listas.
- **Tela escondida do usuário**: não apague o código; ponha uma chave em `src/config/recursos.js` (lida da variável `VITE_RECURSO_*`) e faça o menu e a rota a consultarem. Assim ela volta sem mexer no código.
- **Publicar**: as rotas são resolvidas no navegador; a hospedagem precisa do redirect para o `index.html` (`public/_redirects`, `public/.htaccess`, `vercel.json` ou `deploy/nginx.conf.example`).
- **Testes**: mudou um comportamento? Rode `npm test` e atualize/adicione o teste ao lado do arquivo. Novo formulário ou tela: acrescente-o aos testes de `formSpecs` e de `src/a11y`. Tela nova com tabela ou busca: use `<table>` e `<form role="search">`.
- **Pendências conhecidas**: veja `docs/TODO.md` (o que fazer, com dependências) e `docs/DIAGNOSTICO.md` (estado atual) antes de começar algo novo; ao concluir um item, atualize os dois.
