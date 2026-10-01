# Estrutura do Repositório

Guia rápido de cada pasta e arquivo do projeto, para você se localizar sozinha. Sempre que criar um arquivo novo, vale voltar aqui e adicionar uma linha.

## Visão geral

```
SIGPRO-Frontend/
├── index.html
├── package.json
├── vite.config.js
├── .oxlintrc.json
├── .env.example       (modelo das variáveis de ambiente)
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
    ├── a11y/          (testes de roles: table, form, search)
    ├── api/           (cliente HTTP, rotas do backend, backend falso)
    │   └── mock/
    ├── components/
    ├── config/        (chaves de recursos, ex.: Gantt escondido)
    ├── context/
    ├── data/
    ├── deploy/        (testes da configuração de redirect)
    ├── forms/
    ├── hooks/
    ├── layouts/
    ├── pages/
    └── testes/        (setup e utilitários dos testes)
```

## Como tudo se conecta (do zero até a tela)

1. O navegador abre `index.html`, que carrega `src/main.jsx`, que monta `App`.
2. `App.jsx` monta os provedores (`ErrorBoundary` → React Query → Router → `UiProvider`) e define as **rotas**. Cada página é carregada sob demanda (`React.lazy`).
3. **Não há login nem guarda de rota por enquanto**: todas as rotas são abertas, `/` vai para `/inicio` e `*` mostra a página 404. A autenticação será implementada depois (veja `docs/TODO.md`).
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
| `.env.example` | Modelo das variáveis de ambiente (`VITE_API_URL`, `VITE_USE_MOCKS`, `VITE_API_CASE`, `VITE_RECURSO_GANTT` e `VITE_MOCK_LATENCIA_MS`), explicadas no `README.md`. Copie para `.env` (ignorado pelo Git). |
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
| `VALIDACAO_BACKEND.md` | Resultado da validação do front contra o repositório do backend: o que estava errado e foi corrigido, os defeitos e lacunas do **backend** (que não foi alterado) e o que continua pendente. Entregar à equipe do backend. |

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
| `index.css` | Tema visual: `@font-face` das fontes locais, cores e espaçamentos como variáveis (`--color-accent`, `--color-high`...) no bloco `@theme`. Texto: **Creato Display** (`font-sans`); títulos: **Alte Haas Grotesk** (`font-serif` e `font-titulo`, e `h1` a `h3`). |
| `assets/fonts/` | Creato Display (SIL OFL) e Alte Haas Grotesk (freeware; o arquivo de licença deve acompanhar a fonte, por isso está na pasta). |
| `assets/logo/` | Logo do INTEGRABIO com fundo transparente: `integrabio-logo.png` (símbolo + nome, menu aberto e tela inicial) e `integrabio-marca.png` (só o símbolo, menu recolhido). |

### `src/api/`

| Arquivo | Para que serve |
|---|---|
| `client.js` | Cliente HTTP (`api.get/post/put/patch/del` e `api.baixar` para arquivos). Não envia token (autenticação retirada por enquanto), tem timeout de 15 s, converte chaves camelCase ⇄ snake_case (`VITE_API_CASE`), interpreta erros (`ApiError` com `status`, `message` e `campos` por campo, incluindo o 422 do FastAPI). `baixar()` lê o nome do arquivo do header `Content-Disposition`. Converte as datas da API (`DD/MM/AAAA`, `DD/MM/AAAA HH:MM:SS`) para ISO e traduz o `429` do limite de tentativas. Com `VITE_USE_MOCKS=true` desvia tudo para `mock/`. |
| `servicos.js` | **Único** lugar com as URLs do backend, agrupadas por recurso (`servicos.projetos.listar()`, `.criar()`, `.parcial()`, `servicos.usuarios.exportar()`...). Também **adapta** as respostas ao que as telas usam: pede as listas por `skip`/`limit` até esgotar, troca ids por nomes (financiador do projeto, projeto da rubrica/meta/produto), esconde projetos, financiadores e produtos inativos (o backend inativa em vez de apagar), monta o cronograma e o Gantt a partir de metas e etapas, agrupa alertas pelo `tipo`, **calcula o dashboard** com as listas quando `GET /dashboard` não existe e sugere o próximo número de meta e etapa. Editar é `PUT`. Os comentários do topo dizem o que o backend já define e o que ainda não existe. |
| `mock/fixtures.js` | Dados fictícios no formato dos schemas do backend (`titulo` da meta, `data_fim` e `instituicao` do projeto, `projeto_id` do produto, `status_financeiro`...). Não têm consumo nem saldo, porque o backend não os expõe. |
| `mock/handler.js` | Backend falso em memória que imita os routers e services do backend lidos em `SIGPRO---Backend`: só aceita os campos conhecidos (o Pydantic descarta o resto), valida (422, inclusive a regra da senha), devolve **400** para duplicados e **404** para pai inexistente, listas em array por `skip`/`limit`, datas `DD/MM/AAAA`, `Decimal` como texto, `GET /projetos/{id}` detalhado (financiador e os 4 limiares padrão criados com o projeto), edição por `PUT`, **exclusão que inativa** (projetos, financiadores, rubricas, deduções, produtos, usuários) ou apaga (metas e etapas) e as travas `409`. Como no backend real, **não há** `GET /dashboard` (cai no 404 e o front calcula). A latência simulada é 300 ms (`VITE_MOCK_LATENCIA_MS`) e `reiniciarMock()` volta ao estado das fixtures (usado pelos testes). Só entra no bundle quando os mocks estão ligados (import dinâmico). |

### `src/context/`

| Arquivo | Para que serve |
|---|---|
| `UiContext.jsx` | Estado de interface: `openForm` (navega para a tela do formulário: `openForm(chave)` → `/x/novo`; `openForm(chave, registro)` → `/x/{id}/editar` se o registro tiver `id`; `openForm(chave, { projetoId })`, sem `id`, → `/x/novo?projetoId=...` já preenchido; a tela de origem vai em `state.voltar`), o peek de alertas (`openAlertas`), o toast (`showToast`) e guarda quais alertas foram lidos (no `localStorage`, o backend não guarda isso). |

### `src/forms/`

| Arquivo | Para que serve |
|---|---|
| `formSpecs.js` | Descrição declarativa dos 10 formulários (`FORM_SPECS`: financiador, projeto, limiar, rubrica, dedução, meta, etapa, produto e usuário; os escopos são estáticos e não têm formulário): campos, tipos (incluindo `mes` e `booleano`), obrigatoriedade, limites de tamanho/valor iguais aos dos schemas do backend, valor inicial (`padrao`), regras entre campos o recurso da API onde cada um grava e metadados de tela (`lista`, `ajuda`, `voltarPara`, `excluir`, `proposto`/`pendenteBackend`). Selects relacionais (`opcoes: 'projetos'`) são resolvidos com dados **da API** em tempo de renderização, e `filtrarPor` limita as opções ao que foi escolhido em outro campo (a meta do produto só lista as metas do projeto escolhido). Os campos seguem o `schema.dbml` do backend (notas `[FRONT - FORMULÁRIO]`); `npm run validar-backend` confere isso. |
| `rotas.js` | `caminhoNovo`, `caminhoEdicao` e `prefillDaUrl`: as URLs das telas de formulário e o pré-preenchimento por parâmetros. |
| `validacao.js` | `validarFormulario` (obrigatórios, tamanhos, e-mail, URL, mês, números, regra da senha do backend, regras cruzadas) e `montarPayload` (converte texto em número, omite vazios, remove campos travados na edição e campos escondidos). Recebem também as listas carregadas da API, para campos que só aparecem quando há opções. |

### `src/hooks/`

| Arquivo | Para que serve |
|---|---|
| `useDados.js` | Um hook por dado (`useProjetos`, `useProjeto(id)`, `useAlertas`, `useDashboard(instituicao)`...), `useRegistro(recurso, id)` (carrega um registro para editar), `useDeducoes`, mais `useSalvarRegistro`, `useAtualizarParcial` e `useExcluirRegistro` (gravam/excluem e invalidam o cache). |
| `useModalAcessivel.js` | Foco preso no modal enquanto aberto e devolvido ao fechar. |

### `src/components/`

| Arquivo | Para que serve |
|---|---|
| `Icon.jsx` | Ícone por nome: os de `src/assets/icons/` (`dashboard`, `usuarios`, `financiadores`, `projetos`, `produtos`, `novo`, `adicionar`, `editar`, `exportar`, `prioridade`, `status`, `usuario-ativo`, `usuario-inativo`) ou, se o nome não estiver lá, `public/<nome>.svg`. Traz também `IconeColorido`, que pinta um PNG com a cor pedida (usado em prioridade e status de produto). |
| `assets/icons/` | Ícones PNG com nome do arquivo de origem (traço preto, transparentes) e os dois interruptores de usuário em SVG (verde = ativo, vermelho = inativo). `IconeElemento.jsx` reaproveita `meta`, `etapa` e `produtos` (a prancheta, que é o ícone de produto em todo o sistema). |
| `Sidebar.jsx` | Menu lateral recolhível, com os links dos módulos; o item da tela atual fica sem link (`aria-current`), e módulos com chave desligada em `config/recursos.js` (Gantt) não aparecem. |
| `Topbar.jsx` | Título da tela (inclui as telas de formulário), botão de início e sino (conta só os **não lidos**). O menu do usuário (nome, e-mail, logout) foi retirado junto com a autenticação. |
| `CampoFormulario.jsx` | Um campo de formulário dirigido por uma entrada de `FORM_SPECS` (texto, número, data, mês, select, multi-select, checkbox), com erro associado (`aria-invalid`). |
| `DialogoConfirmacao.jsx` | Diálogo de confirmação acessível (`alertdialog`, foco preso, Esc), usado para excluir, para descartar alterações e para **confirmar trocas de status** (produtos e usuários). |
| `AlertasModal.jsx` / `AlertasPeek.jsx` | Modal de alertas e seu conteúdo (colunas Cronograma/Orçamento). Cada modal fecha com Esc/clique fora sem afetar o outro. |
| `GanttChart.jsx` | Wrapper da `frappe-gantt`; limpa o gráfico ao trocar de tarefas ou desmontar. |
| `Estados.jsx` | `Carregando` e `ErroCarga` (com "Tentar novamente"). |
| `ErrorBoundary.jsx` | Evita a tela em branco quando algo lança erro ao renderizar. |

### `src/data/`

| Arquivo | Para que serve |
|---|---|
| `dados.js` | **Só constantes e formatadores**, nenhum registro: `corPorcentagem`, `formatarMoeda`, `formatarData`, `rotuloProjeto`, cores de prioridade/status e os enums do backend como `{ valor, rotulo }` (`statusProjetoOpcoes`, `prioridadeOpcoes`...). O `valor` é **exatamente** o do `enums.py` do backend (escrito à mão, não derivado); `npm run validar-backend` detecta qualquer divergência. Inclui também `formatarMoeda` (aceita o `Decimal` em texto), `rotuloMeta`/`rotuloEtapa` e as cores de nível de alerta. |
| `filtros.js` | `normalizar` (minúsculas, sem acentos), `filtrarProjetos` (texto + financiador), `FILTRO_SEM_FINANCIADOR` e `filtrarFinanciadores` (nome, sigla, site e descrição; cada palavra digitada precisa aparecer). |

### `src/config/`

| Arquivo | Para que serve |
|---|---|
| `recursos.js` | Chaves de recursos: telas prontas mas escondidas do usuário. Hoje só `RECURSOS.gantt` (desligada por padrão; `VITE_RECURSO_GANTT=true` reativa). Sidebar, tela inicial, a rota `/cronograma` e a tela de origem da etapa consultam esta chave. |

### Testes (`npm test`)

Vitest + Testing Library + jsdom (**150 testes em 14 arquivos**). Usam o backend falso (sem latência) e são reiniciados a cada teste, então não precisam de rede nem do backend. Os arquivos `*.test.js(x)` ficam **ao lado do que testam**.

| Arquivo | O que cobre |
|---|---|
| `src/testes/setup.js`, `utilitarios.jsx`, `LocalAtual.jsx` | Preparação comum: `jest-dom`, polyfills do jsdom, limpeza e reinício do backend falso entre testes; `renderizarNaRota` monta uma página com roteador, React Query e `UiProvider`. |
| `src/forms/validacao.test.js`, `formSpecs.test.js` | Validação (obrigatório, tamanhos, e-mail, URL, mês, números, datas, campos condicionais), montagem do payload, integridade das specs, valores de enum do backend, rotas e pré-preenchimento. |
| `src/data/dados.test.js` | Formatadores, rótulos e os filtros (projetos e financiadores). |
| `src/api/http.test.js` | Cliente HTTP e serviços contra um **servidor HTTP de mentira** (sem mocks): snake/camel, datas, 422 do FastAPI, mensagens por status, download, erro de rede, paginação por `skip`/`limit`, `PUT`, produtos com `projeto_id`, numeração sugerida de meta e etapa e o dashboard calculado quando `/dashboard` responde 404. |
| `src/api/servicos.mock.test.js` | Serviços com o backend falso: adaptadores, criação, edição, validações (422/409) e exclusão com travas e cascatas. |
| `src/pages/*.test.jsx` | Telas: Financiadores (busca, carrossel), Projetos (filtro por financiador), Produtos e Usuários (confirmação de status), Dashboard (abas por instituição), Detalhe do projeto e as telas de formulário (criar, editar, excluir, erros). |
| `src/a11y/roles.test.jsx` | Roles: `table` (usuários), `search` (buscas) e `form` (todos os formulários têm nome acessível e campos rotulados). |
| `src/App.test.jsx` | Rotas do app: raiz, 404, precedência de `/projetos/novo`, **Gantt escondido** (menu, tela inicial, redirect) e reativação pela chave. |
| `src/deploy/redirects.test.js` | Conteúdo dos arquivos de redirect (`_redirects`, `.htaccess`, `vercel.json`, exemplo do Nginx). |

### `src/layouts/`

| Arquivo | Para que serve |
|---|---|
| `AppLayout.jsx` | Sidebar + Topbar ao redor da página (com `Suspense` para o carregamento das páginas). |

### `src/pages/`

| Arquivo | Rota | Para que serve |
|---|---|---|
| `Inicio.jsx` | `/inicio` | Grade de módulos (sem o Gantt, com numeração contínua); é a página inicial (`/` redireciona para cá). |
| `Dashboard.jsx` | `/dashboard` | **As abas são a instituição do projeto**: "Todos", ITCBIO e UFRPE (enum fixo do backend; não há botão de criar nem de editar). Trocar de aba filtra a prévia de projetos e recalcula os números (`useDashboard(instituicao)`). KPIs, prévia de projetos e de alertas (com rolagem) e gráficos, cada bloco com seu carregando/erro. O indicador de backend só aparece em dev (ou "modo demonstração" com mocks). |
| `Usuarios.jsx` | `/usuarios` | **Tabela de verdade** (`<table>` com legenda, `<th scope>` e nome da linha como `rowheader`), criar/editar, ativar/inativar (`PUT { status }`, em center peek e depois confirmação) e exportar CSV por `GET /usuarios/exportar` (se o endpoint não existir, gera o CSV no navegador). Inativar e reativar pedem **confirmação** em diálogo. |
| `Financiadores.jsx` | `/financiadores` | **Busca** (`role="search"`; nome, sigla, site, descrição; na URL: `?q=`) e **carrossel** com rolagem por encaixe, setas e teclado, cujos cartões crescem para preencher a largura (poucos financiadores ocupam a página; muitos rolam). Cada cartão mostra iniciais, descrição, site, número de projetos e total orçado, **Ver projetos** (abre a listagem já filtrada por aquele financiador) e ✎. |
| `Projetos.jsx` | `/projetos` | Cards com busca por nome/código e **filtro por financiador visível**, dentro de um `<form role="search">` (com contagem por financiador e a opção "Sem financiador"), contador "N de M projetos" e "Limpar filtros". Busca e filtro ficam na URL (`?q=...&financiador=...`), então sobrevivem ao F5. |
| `ProjetoDetalhe.jsx` | `/projetos/:id` | Abas de visão geral, execução financeira e planejamento físico. Id inexistente mostra "Projeto não encontrado". Tem os atalhos de criação já vinculados: nova rubrica e nova meta (projeto), "+ etapa" em cada meta e "+ dedução" em cada rubrica; a rubrica também tem edição. Botão **Editar** do projeto, ✎ em cada meta e etapa, e as **deduções listadas dentro de cada rubrica** (com ✎). A aba fica na URL (`?aba=financeiro`), para voltar do formulário ao lugar certo. Mostra "Saldo a alocar" (orçado − Σ rubricas) e o painel de **limiares de alerta** do projeto (criar e editar). |
| `Produtos.jsx` | `/produtos` | Aba Planejado (altera prioridade) e Real (altera status); as mudanças só são gravadas depois de **confirmar** em um diálogo (mostra "de X para Y"; escolher o valor atual não faz nada). Cada card tem edição (o produto pertence a uma meta; o projeto vem dela). |
| `Cronograma.jsx` | `/cronograma` | Gantt por projeto. **Escondido por enquanto** (`config/recursos.js`): a URL redireciona para `/inicio` e a página some do menu. O código está pronto; reative com `VITE_RECURSO_GANTT=true`. |
| `PaginaFormulario.jsx` | `/{recurso}/novo`, `/{recurso}/:id/editar` | **Uma tela por formulário** (nove: financiador, projeto, limiar, rubrica, dedução, meta, etapa, produto e usuário; as rotas são geradas de `FORM_SPECS` em `App.jsx`). Título, migalhas de pão, texto de ajuda, campos, validação, "Salvando…", erro da API por campo, aviso ao sair com alterações e botão **Excluir** (não existe para usuário: a conta é inativada). Pré-preenche campos pela URL. |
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
- **Tela escondida do usuário**: não apague o código; ponha uma chave em `src/config/recursos.js` (lida da variável `VITE_RECURSO_*`) e faça menu, tela inicial e rota a consultarem. Assim ela volta sem mexer no código.
- **Publicar**: as rotas são resolvidas no navegador; a hospedagem precisa do redirect para o `index.html` (`public/_redirects`, `public/.htaccess`, `vercel.json` ou `deploy/nginx.conf.example`).
- **Testes**: mudou um comportamento? Rode `npm test` e atualize/adicione o teste ao lado do arquivo. Novo formulário ou tela: acrescente-o aos testes de `formSpecs`/`roles`. Tela nova com tabela ou busca: use `<table>` e `<form role="search">`.
- **Pendências conhecidas**: veja `docs/TODO.md` (o que fazer, com dependências) e `docs/DIAGNOSTICO.md` (estado atual) antes de começar algo novo; ao concluir um item, atualize os dois.
