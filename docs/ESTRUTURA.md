# Estrutura do Repositório

Guia rápido de cada pasta e arquivo do projeto, para você se localizar sozinha. Sempre que criar um arquivo novo, vale voltar aqui e adicionar uma linha.

## Visão geral

```
FRIDAy-Frontend/
├── index.html
├── package.json
├── vite.config.js
├── .oxlintrc.json
├── .env               (variáveis de ambiente, versionado)
├── README.md
├── vercel.json        (redirect de rotas para a Vercel)
├── docs/              (contrato de envio, estrutura, modelo financeiro e proposta de rotas dos gráficos)
├── scripts/           (contrato e validação contra o backend)
├── deploy/            (exemplo de configuração do Nginx)
├── public/            (favicon e redirects da hospedagem)
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── api/           (cliente HTTP, rotas do backend, backend falso)
    │   └── mock/
    ├── components/
    ├── config/        (chaves de recursos escondidos)
    ├── context/
    ├── data/
    ├── forms/
    ├── hooks/
    ├── layouts/
    ├── pages/
    └── testes/        (todos os testes, agrupados por tema: a11y/, alertas/, api/, financeiro/, formularios/, listas/, navegacao/, telas/, integracao/ e suporte/ com o setup e os utilitários)
```

## Como tudo se conecta (do zero até a tela)

1. O navegador abre `index.html`, que carrega `src/main.jsx`, que monta `App`.
2. `App.jsx` monta os provedores (`ErrorBoundary` → React Query, com o cliente de `api/queryClient.js` → `RouterProvider`, com `UiProvider` dentro da árvore de rotas porque usa `useNavigate`/`useLocation`) e define as **rotas**. É um roteador "de dados" (`createBrowserRouter`), exigido pelo `useBlocker` de `PaginaFormulario.jsx`. Cada página é carregada sob demanda (`React.lazy`).
3. **Login e guarda de rota** (rotas do Backend em `docs/LOGIN.md`): a primeira tela é `/login`; sem sessão, qualquer URL do sistema (inclusive as desconhecidas) leva a ele. Públicas: `/login`, `/redefinir-senha`. `/primeiro-acesso` pede sessão.
4. Uma **página** (`src/pages/`) pede dados com um **hook** de `src/hooks/useDados.js` (React Query), que chama `src/api/servicos.js`, que usa o `src/api/client.js` para falar com o backend (ou com `src/api/mock` se `VITE_USE_MOCKS=true`).
5. A página trata os três estados: carregando / erro (com "Tentar novamente") / vazio, usando `src/components/Estados.jsx`.
6. Botões "+" e "✎" chamam `useUi().openForm(...)`, que **navega** para a tela do formulário: `/{recurso}/novo` ou `/{recurso}/:id/editar` (`src/pages/PaginaFormulario.jsx`, montada a partir de `src/forms/formSpecs.js`). A tela de edição carrega o registro por `GET /recurso/{id}` e tem **Excluir** (`DELETE`) com confirmação. Ao salvar ou excluir, o cache do React Query é invalidado e a pessoa volta à tela de origem.

## Arquivos na raiz

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página HTML real que o navegador carrega (`lang="pt-BR"`), com o `<div id="root">`. Todas as fontes são locais, em WOFF2 (`src/assets/fonts/`); não há mais chamada ao Google Fonts. |
| `package.json` | Dependências (React, React Router, TanStack Query, Tailwind, Recharts) e comandos: `npm run dev`, `build`, `lint`, `preview`, `test`, `test:watch`, `contrato` e `validar-backend`. Dev: Vitest, Testing Library e jsdom. |
| `vite.config.js` | Configuração do Vite: plugins do React e do Tailwind, e a seção `test` do Vitest (ambiente jsdom, arquivo de setup, backend falso sem latência e ambiente fixado para não depender do `.env` de quem roda). |
| `vercel.json` | Redirect de rotas para o `index.html` na Vercel (ver seção Deploy do `README.md`). |
| `deploy/nginx.conf.example` | Exemplo de servidor Nginx: `try_files` com fallback para o `index.html` e cache dos assets. Não é usado pelo build; é para copiar e ajustar. |
| `.oxlintrc.json` | Configuração do linter (`oxlint`). |
| `.env` | Variáveis de ambiente (`VITE_API_URL`, `VITE_USE_MOCKS`, `VITE_API_CASE` e `VITE_MOCK_LATENCIA_MS`), explicadas no `README.md`. Versionado, sem segredos; ajustes só da sua máquina vão em `.env.local` (ignorado pelo Git). |
| `scripts/gerar-contrato.mjs` | `npm run contrato`: lê `src/forms/formSpecs.js` e gera `docs/CONTRATO_API.md`, o contrato de envio dos formulários para o backend. Nunca edite o `.md` à mão. |
| `scripts/validar-backend.mjs` | `npm run validar-backend`: lê `enums.py`, `schemas/*.py` e `models/*.py` do repositório do backend (pasta vizinha `../SIGPRO---Backend` ou `BACKEND_PATH`, **somente leitura**) e confere enums, campos, obrigatoriedade e limites de cada formulário. Lista erros do front, avisos, inconsistências do próprio backend e o que o front **adiantou** (propostas que dependem do backend). |
| `README.md` | Como rodar, variáveis de ambiente, como conectar ao backend, como fazer deploy (com os redirects por hospedagem) e como rodar os testes. |

## `docs/`

| Arquivo | Para que serve |
|---|---|
| `CONTRATO_API.md` | **Gerado** por `npm run contrato`. O que cada formulário envia ao backend: rotas, campos em snake_case, tipos, obrigatoriedade, o que fica travado na edição e valores de enum. É o documento para entregar à equipe do backend. Não edite à mão. |
| `ESTRUTURA.md` | Este arquivo. |

## `public/`

Arquivos servidos como estão, por caminho absoluto (ex: `/favicon.png`). Só ficam aqui os que precisam de caminho fixo; os ícones ficam em `src/assets/icons/` e são importados (ver `components/icones.js`).

| Arquivo | Para que serve |
|---|---|
| `favicon.png` | Ícone da aba do navegador (o símbolo da logo). |
| `_redirects` | Redirect de rotas para o `index.html` (Netlify e Cloudflare Pages). O Vite copia `public/` para o `dist/` no build. |
| `.htaccess` | O mesmo para Apache/Hostgator/cPanel (`mod_rewrite`). Arquivo oculto: fica na raiz do `dist/` e precisa ir junto no upload. |

## `src/`

### Arquivos soltos

| Arquivo | Para que serve |
|---|---|
| `main.jsx` | Ponto de entrada. Só monta o `<App />`. |
| `App.jsx` | Provedores, `QueryClient` (não tenta de novo erros 4xx), rotas com `lazy` (as do sistema atrás de `ExigeLogin`), geração das duas rotas de cada formulário a partir de `FORM_SPECS`, e a página 404. |
| `index.css` | Tema visual: `@font-face` das fontes locais, cores e espaçamentos como variáveis (`--color-accent`, `--color-high`...) no bloco `@theme`. Texto: **Manrope** (`font-sans`); títulos: **Nunito Sans** (`font-serif` e `font-titulo`, e `h1` a `h3`); valores e códigos: **IBM Plex Mono** (`font-mono`). |
| `assets/fonts/` | Manrope, Nunito Sans e IBM Plex Mono, todas em **WOFF2** (SIL OFL; o arquivo de licença de cada uma acompanha a fonte). Manrope e Nunito Sans foram reduzidas a subconjuntos latinos (Latin básico, Latin-1, Latin Estendido-A, pontuação, moedas, setas e símbolos matemáticos) com `pyftsubset`, mantendo os eixos variáveis da Nunito Sans; a IBM Plex Mono traz só os pesos 400 e 500 (`font-mono`). |
| `assets/logo/` | Logo do FRIDAy com fundo transparente, em **WebP** redimensionado para 2× o tamanho em que aparece na barra lateral: `friday-logo.webp` (símbolo + nome, 296 px de largura; menu aberto) e `friday-marca.webp` (só o símbolo, 68×68; menu recolhido). `friday-logo-dm.png` e `friday-marca-dm.png` (versões para fundo escuro) não são importados por nenhum arquivo e ficaram como estavam. |

### `src/api/`

| Arquivo | Para que serve |
|---|---|
| `client.js` | Cliente HTTP (`api.get/post/put/patch/del`). Envia `Authorization: Bearer <token>` quando há sessão (um 401 derruba a sessão), tem timeout de 15 s, converte chaves camelCase ⇄ snake_case (`VITE_API_CASE`), interpreta erros (`ApiError` com `status`, `message` e `campos` por campo, incluindo o 422 do FastAPI). Converte as datas da API (`DD/MM/AAAA`, `DD/MM/AAAA HH:MM:SS`) para ISO e traduz o `429` do limite de tentativas. Com `VITE_USE_MOCKS=true` desvia tudo para `mock/`. |
| `servicos.js` | **Único** lugar com as URLs do backend: monta, por recurso, o que as telas chamam (`servicos.projetos.listar()`, `.criar()`, `.parcial()`...). Só **compõe** as peças abaixo; o comentário do topo diz o que o backend já define e o que ainda não existe. Editar é `PUT`. |
| `sincronizacao.js` | Regras que gravam na API depois que um formulário salva: limiares do projeto e dos seus elementos (rubrica, meta, etapa, produto e lançamento; em lote, com `escopo`/`escopoId`), etapas financeiras do projeto (em lote) (`sincronizarLimiares`, `sincronizarEtapasFinanceiro`...); as fatias das rubricas o próprio backend gera e recalcula (ao criar a rubrica, mudar o valor e sincronizar as etapas), e `servicos.rubricasEtapa` só lê. `PaginaFormulario.jsx` só as chama; os testes estão em `sincronizacao.test.js`. |
| `colecoes.js` | Peças comuns de qualquer coleção: `listarTudo` (pede as listas por `skip`/`limit` até a página vir incompleta), **`colecaoCrua(base)`** (a lista sem filtro guardada no cache do React Query sob `['crua', base]`: as junções de `listagens.js`, `dashboard.js` e `cronograma.js` e o `listar` do `crud` reaproveitam o que acabou de ser baixado; usa `fetchQuery`, que respeita a invalidação), `gravando` (descarta a lista crua das coleções que uma gravação mexeu), `soAtivos` (esconde o que o backend inativou), `crud` (listar, obter, criar, atualizar por `PUT`, remover) e `porId`. Quando o backend aceita o filtro (`/rubricas?projeto_id=`, `/metas?projeto_id=`, `/etapas?meta_id=`, `/rubricas-etapa?rubrica_id=` e `?etapa_financeiro_id=`), a consulta vai com ele e usa `listarTudo`. |
| `chaves.js` | `CHAVES`: a chave de cache de cada coleção (hooks e formulários usam a mesma, então o dado é baixado uma vez só); `AFETA`: para cada recurso, o que precisa ser baixado de novo quando ele é gravado (inclui as chaves aninhadas por prefixo e as listas cruas); `invalidarRecurso` e `invalidarRecursos` (uma única chamada de invalidação). Na dúvida, a chave entra em `AFETA`: invalidar a mais custa uma requisição, invalidar a menos mostra dado velho. |
| `queryClient.js` | O `QueryClient` único do app (`staleTime` de 30 s, sem refetch ao focar a janela, nova tentativa só em falha de rede/5xx). Fica fora do `App.jsx` porque `colecaoCrua` também lê dele; os testes usam o mesmo (`setup.js` o limpa a cada teste). |
| `listagens.js` | Listagens que o backend devolve só com ids e as telas mostram com nomes: projetos (com o financiador), metas, etapas, produtos (projeto e meta), rubricas com projeto, **lançamentos (`listarDeducoes`, junta rubrica → projeto → financiador)**, `obterProjeto` (detalhe com financiador e limiares) e `proximoNumero` (sugere o número de meta e etapa). |
| `cronograma.js` | Árvore meta → etapa do projeto (aba Cronograma, ex-Planejamento Físico) montada a partir das coleções de metas e etapas. |
| `dashboard.js` | Números do Dashboard: usa `GET /dashboard` (o Backend já tem); se der 404/405/501 **calcula** (`dashboardLocal`, escondendo rubricas inativas), por instituição, aprovado, executado, saldo, distribuição por financiador, lançamentos por mês e por categoria da rubrica — visão geral e uma por projeto (`deducoesPorMes.{dados,categorias,porProjeto}`, gráfico Lançamentos ocorridas por mês) — valor aprovado das rubricas por projeto e natureza da despesa (`rubricasPorNatureza`, gráfico de barras empilhadas) e saldo (aprovado − gasto anterior − executado) por projeto e natureza, agrupado por categoria (`saldoPorCategoria`, toggle do gráfico Saldo Restante por Projeto), com as listas. "Executado" (KPI, `execucaoPorProjeto` e `saldoPorCategoria`) lê `rubrica.valorExecutado`, já calculado pelo backend (soma só lançamentos pagas e ativas — RubricaService) — só `deducoesPorMes` ainda soma a lista crua de `/deducoes`, porque precisa da quebra por mês/natureza. |
| `mock/fixtures.js` | Dados fictícios no formato dos schemas do backend (`titulo` da meta, `data_fim` e `instituicao` do projeto, `projeto_id` do produto, `status_financeiro`...). Não têm consumo nem saldo, porque o backend não os expõe. |
| `mock/fixturesDemo.js` | Base **de demonstração** (selecionada por `VITE_MOCK_DADOS=demo` com `VITE_USE_MOCKS=true`): 9 projetos com nomes realistas baseados no seed do backend (etapas financeiras, repasses, Etapa Única, etapa vencida sem encerrar, projeto finalizado), 37 rubricas, ~226 lançamentos com itens, 46 limiares e 14 notificações. Gerada de forma determinística; `testes/api/fixtures.test.js` confere a integridade. Os testes continuam usando `fixtures.js`. |
| `mock/handler.js` | Ponto de entrada do backend falso: `tratar()` (roteia a chamada, aplica a latência) e `reiniciarMock()`. O resto está em `mock/crud.js` (tabelas, validação, `ler`, listar/filtrar/paginar, `excluir`), `mock/esquemas.js` (campos, obrigatórios, únicos, padrões, pais e filtros de cada recurso) e `mock/financeiro.js` (`sincronizarEtapasFinanceiro`, `encerrarEtapaFinanceiro`, `reabrirEtapaFinanceiro`). Backend falso em memória que imita os routers e services do backend lidos em `SIGPRO---Backend`: só aceita os campos conhecidos (o Pydantic descarta o resto), valida (422, inclusive a regra da senha), devolve **400** para duplicados e **404** para pai inexistente, listas em array por `skip`/`limit`, datas `DD/MM/AAAA`, `Decimal` como texto, `GET /projetos/{id}` detalhado (financiador e conta), edição por `PUT`, **exclusão que inativa** (projetos, financiadores, rubricas, lançamentos, produtos, metas, etapas e usuários) e as travas `409`. Imita `POST /etapas-financeiro/sincronizar` (e o 405 de `POST`/`PUT`/`DELETE` numa etapa) e o `GET /rubricas` sem `projeto_id` que devolve inativas. **Não há** `GET /dashboard` no mock (cai no 404 e o front calcula). Rubrica e projeto ganham `valorExecutado`/`saldoDisponivel` computados na leitura (`ler()` em `crud.js`, soma dos lançamentos ativas e `PAGO` daquela rubrica/projeto — mesma regra do `DeducaoService._debitar_execucao` real), pra `PreviasDoFormulario.jsx` (exporta `SaldoDaRubrica`), `ExecucaoFinanceira.jsx`, `PainelDeRisco.jsx` e `api/dashboard.js` funcionarem igual com mock ou backend real. A latência simulada é 300 ms (`VITE_MOCK_LATENCIA_MS`) e `reiniciarMock()` volta ao estado das fixtures (usado pelos testes). Só entra no bundle quando os mocks estão ligados (import dinâmico). |

### `src/context/`

| Arquivo | Para que serve |
|---|---|
| `UiContext.jsx` | Estado de interface: `openForm` (navega para a tela do formulário: `openForm(chave)` → `/x/novo`; `openForm(chave, registro)` → `/x/{id}/editar` se o registro tiver `id`; `openForm(chave, { projetoId })`, sem `id`, → `/x/novo?projetoId=...` já preenchido; a tela de origem vai em `state.voltar`), o peek de alertas (`openAlertas`), o toast (`showToast`) e guarda quais alertas foram lidos (no `localStorage`, o backend não guarda isso). |
| `PreferenciasContext.jsx` | Tema da pessoa logada: `GET`/`PUT /usuarios/me/preferencias` (a escolha de agora vale mais que a guardada; o `localStorage` guarda só uma cópia, para a tela de login já sair no tema certo). Aplica `data-tema` na raiz do documento. Provedor dentro do `AuthProvider` (`App.jsx` e `testes/suporte/Raiz.jsx`). |
| `usePreferencias.js` | O contexto de preferências e o hook `usePreferencias()`, separados do provedor pelo mesmo motivo de `useUi.js`. |
| `useUi.js` | O contexto de interface e o hook `useUi()` que o lê. Fica fora de `UiContext.jsx` para esse arquivo exportar só o provedor (`UiProvider`). As telas importam `useUi` daqui. |
| `AuthContext.jsx` | Sessão de quem está logado (`{ token, usuario }`, guardada por `api/sessao.js` no `localStorage`, chave `friday_sessao`). Expõe `login(email, senha)` (`POST /login`; guarda o JWT que vem em `token`), `logout()` (apaga a sessão e limpa o cache de consultas) e `atualizarUsuario()`. Ao abrir o app com sessão guardada, confere em `GET /usuarios/me`: 401/403 derrubam a sessão. Também derruba a sessão quando o `client.js` avisa que uma rota protegida respondeu 401. |
| `useAuth.js` | O contexto de autenticação e o hook `useAuth()`, separados do provedor pelo mesmo motivo de `useUi.js`. |

### `src/forms/`

| Arquivo | Para que serve |
|---|---|
| `formSpecs.js` | Ponto de entrada: reúne os formulários de `specs/` em `FORM_SPECS` (os scripts `contrato` e `validar-backend` carregam este caminho) e reexporta `listasNecessarias`, `montarOpcoesDoCampo`, `resolverOpcoes`, `valorPadrao` e `linhasDasEtapas`. Traz também o comentário que explica as propriedades de um campo. Descrição declarativa dos formulários (`FORM_SPECS`: financiador, projeto, limiar, rubrica, lançamento, meta, etapa, produto e usuário; os escopos são estáticos e não têm formulário): campos, tipos (incluindo `mes`, `booleano`, `corLimiar` — círculos de cor, valor único — e `elementoRelacionado` — select agrupado por `<optgroup>` que combina mais de uma lista da API, ex. metas e produtos sem meta/etapa, pros 3 níveis de cascata do limiar), obrigatoriedade, limites de tamanho/valor iguais aos dos schemas do backend, valor inicial (`padrao`), regras entre campos, o recurso da API onde cada um grava e metadados de tela (`lista`, `ajuda`, `voltarPara`, `excluir`, `proposto`/`pendenteBackend`). Selects relacionais (`opcoes: 'projetos'`) são resolvidos com dados **da API** em tempo de renderização, e `filtrarPor` limita as opções ao que foi escolhido em outro campo (a meta do produto só lista as metas do projeto escolhido); `requerListas` declara listas extras que um campo usa sem ser por `opcoes` (caso do `elementoRelacionado`). Quando os campos do formulário não batem 1:1 com os da API (caso do limiar: a cascata meta/etapa/produto/rubrica vira `escopo`/`escopoId`), `paraPayload(payload)` monta o payload de verdade antes de enviar e `paraFormulario(registro, listas)` faz o caminho inverso ao editar; campos só-de-UI usam `virtual: true` (não existem no schema) e o spec declara `produzCampos` (o que `paraPayload` sintetiza) — assim `npm run validar-backend` não os acusa de inconsistência. Os specs de projeto, rubrica, meta, etapa, produto e lançamento têm `escopoLimiar` (o escopo de `LimiarProjeto` correspondente) e um campo virtual `novosLimiares` (tipo `limiares`, nunca vai no payload do próprio recurso) — é o "Limiares de alerta" desses formulários (existentes + "+ Adicionar limiar"), resolvido à parte em `PaginaFormulario.jsx`. `montarOpcoesDoCampo(campo, dados, listas)` monta a prop `opcoes` de um campo select/multiSelect/corLimiar/elementoRelacionado a partir do spec — extraído do laço de `PaginaFormulario.jsx` pra ser reaproveitado por quem monta um campo avulso fora do fluxo normal do formulário (ex. a área "Novo limiar" de `GerenciarLimiaresModal.jsx`). Os campos seguem o `schema.dbml` do backend (notas `[FRONT - FORMULÁRIO]`); `npm run validar-backend` confere isso. Formulários longos (hoje o de projeto) têm `secoes` no spec: seções com título e um índice fixo no topo (`IndiceDeSecoes`, em `pages/PaginaFormulario.jsx`) que mostra quantos erros cada uma tem. Todos os formulários validam o campo ao sair do foco (`validarAoSair`): só aquele campo, sem as listas (etapas, limiares, itens); ao salvar, tudo é validado de novo. |
| `specs/` | Um arquivo por formulário (`financiador`, `conta`, `projeto`, `limiar`, `rubrica`, `deducao`, `meta`, `etapa`, `produto`, `usuario`): campos, validação cruzada e payload de cada um. |
| `opcoes.js` | Opções dos campos montadas a partir das listas da API: `resolverOpcoes`, `montarOpcoesDoCampo`, `listasNecessarias`, `valorPadrao`. |
| `auxiliares.js` | Peças compartilhadas pelas specs: `hoje`, `ordemDeDatas`, `validarEtapasFinanceiro`, `linhasDasEtapas` e a marcação dos elementos do limiar (`marcarElemento`/`desmarcarElemento`). |
| `rotas.js` | `caminhoNovo`, `caminhoEdicao` e `prefillDaUrl`: as URLs das telas de formulário e o pré-preenchimento por parâmetros. |
| `validacao.js` | `validarFormulario` (obrigatórios, tamanhos, e-mail, URL, mês, números, regra da senha do backend, regras cruzadas) e `montarPayload` (converte texto em número, omite vazios, remove campos travados na edição e campos escondidos). Recebem também as listas carregadas da API, para campos que só aparecem quando há opções. |

### `src/hooks/`

| Arquivo | Para que serve |
|---|---|
| `useDados.js` | Um hook por dado (`useProjetos`, `useProjeto(id)`, `useNotificacoesEntregues`, `useDashboard(instituicao)`...), `useRegistro(recurso, id)` (carrega um registro para editar), `useDeducoes`, mais `useSalvarRegistro`, `useAtualizarParcial` e `useExcluirRegistro`, `useReativarRegistro` (reativa financiador, projeto ou conta pelo cartão) (gravam/excluem e invalidam **só o que o recurso afeta**, por `AFETA`; o formulário chama `useSalvarRegistro({ invalidar: false })` e invalida uma vez ao fim, depois de sincronizar limiares, etapas financeiras e fatias). |
| `useModalAcessivel.js` | Foco preso no modal enquanto aberto e devolvido ao fechar. |
| `useFiltrosNaUrl.js` | Busca, filtros e página das telas de lista na URL (`?q=...&pagina=2`): devolve `params`, `definir(chave, valor)` (vazio remove a chave e volta para a página 1), `definirPagina(n)` e `redefinir(novos)`. |

### `src/components/`

| Arquivo | Para que serve |
|---|---|
| `Icon.jsx` | Ícone por nome, a partir de `ICONES` (`icones.js`). Nome desconhecido não desenha nada e, em desenvolvimento, avisa no console. Traz também `IconeColorido`, que pinta um PNG com a cor pedida (usado em prioridade e status de produto). |
| `icones.js` | Importa todos os ícones de `src/assets/icons/` (o build os confere e versiona) e exporta `ICONES` (nome → URL, com os apelidos `download` = `exportar` e `produto` = `produtos`), `MASCARAS` (os nomes que servem de máscara para o `IconeColorido`: só os PNG) e `temMascara(nome)`. Fica fora de `Icon.jsx` para o arquivo exportar só componentes. |
| `assets/icons/` | Todos os ícones: PNG com nome do arquivo de origem (traço preto, transparentes; servem de máscara) e SVG (`limiar`, `menu`, `sino`, `usuario`; não servem). `meta`, `etapa` e `produto` (a prancheta, que é o ícone de produto em todo o sistema) vêm daqui. |
| `Sidebar.jsx` | Menu lateral recolhível, com os links dos módulos; o item da tela atual fica sem link (`aria-current`). |
| `Topbar.jsx` | Título da tela (inclui as telas de formulário), botão de início e sino (conta só os **não lidos**). Ao lado do sino fica o `MenuUsuario`. O sino mostra o selo com as notificações deixadas para "Ler depois" (`useNaoLidas`); o clique sempre abre a janela de alertas (central) direto, sem passar pelo resumo; o resumo das não lidas se reabre pelo botão **Resumo (N não lidos)** do topo da central (`ui.abrirResumo`). |
| `ExigeLogin.jsx` | Guarda de rota: mostra os filhos só com sessão; sem ela vai para `/login` com `state.de` (a tela pedida). Quem nunca acessou (`ultimoLoginEm` vazio) vai para `/primeiro-acesso`. Usada em `AppLayout.jsx` e na rota `*`. |
| `EsqueciSenhaModal.jsx` | "Esqueci a senha" do login: pede o e-mail e chama `POST /auth/esqueci-senha`; mostra a mensagem genérica do Backend. |
| `FormularioNovaSenha.jsx`, `CartaoAutenticacao.jsx` | Formulário de senha nova + confirmação (regra de senha do backend em `forms/senha.js`) e o cartão das telas `pages/PrimeiroAcesso.jsx` (`POST /auth/primeiro-acesso`) e `pages/RedefinirSenha.jsx` (`/redefinir-senha?token=`, `POST /auth/redefinir-senha`). |
| `MenuUsuario.jsx` | Ícone de pessoa ao lado do sino: abre um menu pequeno (fecha com Esc ou clique fora) com o nome e e-mail de quem está logado, o botão de **tema** (sol no claro, lua no escuro; clicar alterna), **Editar informações**, a **validade da sessão** só para ler ("Sessão ativa · validade padrão: 9 horas"; mudar vale para todos e é coisa de administrador) e **Sair** (apaga a sessão e vai para `/login`). Sem sessão, o menu só oferece **Entrar**. |
| `PerfilModal.jsx` | Diálogo "Editar informações": nome, e-mail e "Mudar a senha" (opcional, campo de texto do tipo senha). Reaproveita as regras do formulário de usuário (`FORM_SPECS.usuario` + `validarFormulario`: nome 2+, e-mail válido e a regra de senha do backend: 8+ caracteres, maiúscula, minúscula e número) e grava por `PUT /usuarios/{id}`, a rota que já existe no Backend. Atualiza a sessão sem pedir login de novo. |
| `CampoFormulario.jsx` | Um campo de formulário dirigido por uma entrada de `FORM_SPECS` (texto, número, data, mês, select, multi-select, checkbox), com erro associado (`aria-invalid`). Exporta `CLASSE_INPUT` (a classe Tailwind base de quase todo campo), pra quem monta um campo avulso fora do fluxo normal do formulário usar a mesma aparência (ex. `GerenciarLimiaresModal.jsx`). `listaResponsaveis` (só a etapa usa) é um tipo de uso único: lista de linhas nome+e-mail (tabela `RESPONSAVEL` do backend, 1-N com a etapa), cada uma com botão de remover. `limiares` (projeto, rubrica, meta, etapa, produto e lançamento usam, campo virtual `novosLimiares` com `escopo`; `CARATERES_POR_ESCOPO` em `data/limiares.js` limita os caráteres, igual à matriz do backend): mesmo padrão de lista de linhas + "+ Adicionar", cada linha com Caráter/Valor/Nome/Cor (os mesmos controles do formulário de limiar); `PaginaFormulario.jsx` pré-popula essas linhas com os limiares já existentes do projeto (`GET /limiares?projeto_id=`) — uma linha com `id` é existente (Caráter travado, mostrado como texto; sem botão de remover); uma sem `id` é nova (editável, com botão de remover). Depois do save do projeto, todas vão numa chamada só a `PUT /limiares/projeto/{id}/sincronizar`. |
| `campos/` | Os campos maiores que o `CampoFormulario` escolhe por tipo, um arquivo por componente: `InputNumerico.jsx` (milhar ao digitar, mais os formatadores), `ListaSuspensaMultipla.jsx`, `ListaResponsaveis.jsx`, `ListaLimiares.jsx`, `ItensDeducao.jsx`, `EtapasFinanceiroProjeto.jsx` e `estilos.js` (`CLASSE_INPUT`). `CampoFormulario.jsx` reexporta `CLASSE_INPUT` e `InputNumerico`. |
| `Dialogos.jsx` | Exporta os dois diálogos modais simples (`alertdialog`, foco preso, Esc): **`DialogoConfirmacao`** (confirmar/cancelar: usado para excluir, para descartar alterações e para **confirmar trocas de status** (produtos e usuários). **`DialogoAviso`** (um botão só): mostra por que o servidor recusou uma ação, como excluir um financiador que ainda tem projetos. |
| `CaixaDeBusca.jsx` | `CaixaDeBusca` (o `<form role="search">` com ⌕, campo e ✕) e `CampoDeBusca` (só a pílula, para as consultas com outros filtros no mesmo formulário). |
| `projeto/NotificarProjeto.jsx` | Toggle "Quero ser notificado sobre esse projeto" da Visão Geral (`useAlertasDoProjeto`, `useDefinirAlertasDoProjeto`): escolha da pessoa logada, por projeto, para os canais que ela usa. O mock dos alertas está em `api/mock/alertas.js`. |
| `PreferenciasDoMenu.jsx` | Preferências pessoais do menu do usuário: `BotaoTema`, `AlertasDoUsuario` (interruptores "Por e-mail" e "No sistema", e "Receber de todos os projetos", via `PUT /usuarios/me/preferencias`) e `ValidadeDaSessao` (só leitura). Usa `Interruptor.jsx` (switch pequeno). |
| `formulario/campos/DivisaoDasEtapas.jsx` | Divisão da rubrica entre as etapas financeiras no formulário de rubrica: prévia automática ou distribuição manual (% e R$ se atualizam entre si, soma 100%, etapa encerrada travada, aviso de saldo negativo, restaurar automática). A conta fica em `data/divisaoRubrica.js` (`calcularDivisao`, `reescalarLinhas`...) e o mock em `api/mock/divisao.js`. |
| `MudancaDeIntervalo.jsx` | Pop-up "Mudança de Intervalo" do alerta (dias inteiros, 1 ou mais), usado no resumo ao entrar (`NotificacoesAoEntrar.jsx`) e nos cards da central de alertas (`AlertasModal.jsx`). |
| `IntervaloPorLink.jsx` | Lê `?intervalo=<id da notificação>` (botão "Mudar o intervalo destes avisos" dos e-mails de alerta) e abre `MudancaDeIntervalo` por cima da tela; salvar ou cancelar tira o parâmetro; alerta inexistente mostra um aviso. Montado em `layouts/AppLayout.jsx`. |
| `BotaoReativar.jsx` | "Reativar" dos cartões de financiador, projeto e conta inativos (no lugar do lápis): confirmação, toast e, se o backend recusar (400/409), o motivo em diálogo. |
| `Botoes.jsx` | `BotaoIcone` (34px: "Novo …" redondo, `contorno` para "Exportar …") e `BotaoEditar` (28px, dos cartões). |
| `FiltroInativos.jsx` | "Mostrar inativos" das listas de financiadores, contas e projetos (estado em `?inativos=1`). Excluir, no backend, só inativa o registro: para a pessoa o botão é "Inativar" (com confirmação que explica isso) e o formulário de um registro inativo mostra o aviso e o botão "Reativar" (`PUT` com `ativo: true`). |
| `EtiquetaDoLimiar.jsx` | O nome do limiar como texto, numa etiqueta com a cor dele (com "Limiar:" só para leitor de tela). Usada no alerta de entrada e nos cartões da central de alertas: a cor sozinha não identifica o limiar para quem não distingue cores. |
| Criar de forma contextual | `ui.openForm(chave, { campoDoPai: id })` abre o formulário com o pai preenchido (`prefillDaUrl`, em `forms/rotas.js`). Cartão do financiador: "+ Nova conta" e "+ Novo projeto"; Visão Geral do projeto: "Nova rubrica"; aba Orçamento: rubrica e lançamento; aba Cronograma: meta, etapa e produto. O "+" geral (`/novo`) continua existindo como atalho. |
| `Paginacao.jsx` | Navegação "‹ Página N de M ›" entre páginas de uma listagem; some sozinha quando cabe tudo numa página (ver `data/paginacao.js`). |
| `DetalheRubrica.jsx` | **Center peek** só de leitura: especificações da rubrica (categoria, natureza, vigência, valores, observação) e a lista de lançamentos (só os da etapa, quando aberto a partir de uma aba de etapa; todos, com o número da etapa de cada um, na aba Total), com atalhos para editar a rubrica, editar um lançamento ou lançar um novo. Abre ao clicar no cartão da rubrica em `ExecucaoFinanceira.jsx` (fora dos botões internos). |
| `NotificacoesAoEntrar.jsx` (inclui `ResumoDeAlertas`, `CartaoDoResumo` e `MudancaDeIntervalo`) | Ao entrar no app (uma vez por carregamento da página), mostra UMA janela-resumo ("Você tem N alertas") com um cartão por notificação de limiar pendente, na cor do limiar. Cada cartão tem "Ok" (dá ciência só dele) e "Mudar intervalo" (abre `MudancaDeIntervalo`, dias inteiros de 1 em diante, gravado no servidor). "Marcar todos como lidos" dá ciência de tudo; "Ler depois" (cinza, canto superior esquerdo, sempre à mão) leva o que resta para a central de alertas, guardando os ids em `integrabio_notificacoes_adiadas` (por navegador, ver `adiar`/`darCiencia` em `data/notificacoes.js`); essas não reaparecem ao entrar e ficam como não lidas até o Ok. O resumo também se reabre pelo botão "Resumo" da central de alertas (por cima da tela atual) e, ao acabar, a central fica à mostra. |
| `PreviasDoFormulario.jsx` | Exporta duas prévias somente leitura que o formulário mostra ao lado de um campo. **`SaldoDaRubrica`**: no formulário de lançamento, ao lado do select "Rubrica e etapa": saldo restante da fatia escolhida (aprovado da etapa − lançado; vem de `montarFatias` em `data/financeiro.js`). Ligado pela chave `mostrarSaldo` do campo no `formSpecs.js`. **`DivisaoPorEtapa`**: no formulário de rubrica, abaixo de "Valor total", mostra como o valor será dividido entre as etapas do projeto (mesma conta de `dividirPorEtapas`; some com menos de 2 etapas). |
| `projeto/ModalEncerrarEtapa.jsx` | Encerrar uma etapa financeira: mostra o saldo restante (o do `/resumo` do backend, só lançamentos pagos, com um aviso do que ainda está a pagar) e, havendo próxima etapa, pergunta se repassa e como (igualmente entre as rubricas ou editando à mão, soma tem que fechar). Na última etapa só marca como concluída. |
| `projeto/execucao/` | Peças da aba Orçamento (`projeto/ExecucaoFinanceira.jsx` fica com o estado e a escolha da aba): `KpisTotal.jsx` (aba Total, com o `CartaoKpi`: aprovado, lançado e pago de todas as etapas e saldo geral; o lançado é a soma do "Lançado" das fatias, calculada no Front porque o backend não manda o total), `AbaEtapa.jsx` (uma etapa financeira), `CartaoFatiaRubrica.jsx` (rubrica numa etapa) e `CartaoRubrica.jsx` (rubrica geral, com Aprovado, Lançado, Pago e Saldo = aprovado − lançado). |
| `AlertasModal.jsx` (exporta também `AlertasPeek`, o conteúdo da janela) | O sino da barra superior: modal com o histórico das notificações **já entregues** (`ultimoEnvio`), um card de texto por notificação, da mais recente à mais antiga (10 por vez, com "Ver mais" para o resto; o sino não tem selo numérico). Esc e clique fora fecham. As não lidas sobem para o topo da lista, em destaque (selo "Não lida" e botão "Marcar como lida"). Com não lidas, o topo da central ganha **Resumo (N não lidos)** (reabre a janela-resumo) e **Marcar todos como lidos**. |
| `Estados.jsx` | `Carregando` (esqueleto cinza no formato da tela, por `forma`: `cartoes`, `lista`, `formulario`, `bloco`; texto só para leitores de tela) e `ErroCarga` (com "Tentar novamente"). |
| `ErrorBoundary.jsx` | Evita a tela em branco quando algo lança erro ao renderizar. |

### Responsáveis, tema e horas de sessão (Backend)

- `/responsaveis` (`pages/Responsaveis.jsx`, item **Responsáveis** do menu lateral): tabela do cadastro global (`GET`/`POST`/`PUT`/`DELETE /responsaveis`): adicionar, editar na linha, **Inativar**/**Reativar** (`PUT { ativo }`), "Mostrar inativos" (`?ativo=false`) e remover com confirmação. Renomear atualiza o coordenador dos projetos dele (o Backend faz); remover desfaz as ligações.
- **Tema e validade da sessão** (`components/PreferenciasDoMenu.jsx`, no menu do usuário da barra superior): o tema vai para `PUT /usuarios/me/preferencias`; a validade do token JWT é só leitura (`GET /configuracoes/sistema`, lido quando o menu abre). Editar a validade (`PUT /configuracoes/sistema`) vale para todos os usuários e fica para uma tela de administrador, que depende de o Backend ter perfil de usuário.
- O campo **Coordenador** do projeto (`tipo: 'responsavel'`) escolhe uma pessoa do cadastro e manda `coordenador_id` (o Backend copia o nome para `coordenador`); projeto antigo só com o texto aparece como "sem cadastro" e, sem mexer, não perde o nome. O campo **Responsáveis** da etapa (`tipo: 'listaResponsaveis'`) manda `responsaveis_ids` (N–N) e a leitura traz `responsaveis` completos; só entram pessoas ativas (422 senão). `PUT /etapas/{id}/responsaveis` sincroniza o lote por fora do formulário (`servicos.etapas.sincronizarResponsaveis`). Detalhes em `docs/CONFIGURACOES.md`.

### Lembrete de pagamento do lançamento (Backend)

- O formulário de lançamento (`forms/specs/deducao.js`) tem **Data prevista de pagamento** (`data_prevista_pagamento`) e **Lembrar do pagamento** (`lembrar_pagamento`). Só aparecem com situação diferente de PAGO. Mesmas regras do Backend: lembrar exige a data, e ela não pode ser anterior a hoje; ao mudar para PAGO o Backend apaga o lembrete.
- Na **Consulta de Lançamentos**, o cartão de um lançamento "a pagar" sem lembrete traz **Criar lembrete de pagamento**: abre a edição com o lembrete já marcado (ainda não salvo; `ui.openForm(chave, registro, preencher)` passa os campos pelo `state` da rota). Com lembrete criado, o cartão mostra "Lembrete de pagamento: data".

### "Ir para o item" nos alertas

- Cada alerta (janela de resumo ao entrar e central do sino) tem **Ir para o item** quando há para onde ir (`destino` em `montarAlerta`, calculado por `destinoDoAlerta` em `data/notificacoes.js`): projeto (`/projetos/:id`), rubrica e lançamento (aba Orçamento com a rubrica destacada, `?aba=financeiro&rubrica=`), meta, etapa e produto (aba Cronograma, `?aba=plano`). Elemento removido leva ao projeto; projeto removido não mostra o link.
- Na janela de resumo, ir para o item **deixa os alertas que restam na central** (mesmo efeito de "Ler depois"); na central, só fecha a janela.

### `src/data/`

| Arquivo | Para que serve |
|---|---|
| `limiares.js` | `CARATERES_POR_ESCOPO` (quais caráteres cada escopo de limiar aceita, espelho da matriz do backend), `caraterValidoParaEscopo` e `caraterEmDias` (cronograma e pagamento medem dias; orçamento, porcentagem). Usado pelo formulário (`ListaLimiares`), pelos alertas e pelo mock. |
| `enums.js` | Os enums do backend como `{ valor, rotulo }` (`statusProjetoOpcoes`, `situacaoFinanceiraOpcoes`, `categoriaRubricaOpcoes`, `caracterLimiarOpcoes`...). O `valor` é **exatamente** o do `enums.py` do backend (escrito à mão, não derivado); `npm run validar-backend` lê este arquivo e detecta qualquer divergência. Nenhum registro do sistema mora aqui. |
| `formatadores.js` | Formatação (`formatarMoeda`, que aceita o `Decimal` em texto, `formatarMoedaCompacta`, `formatarData`, `hojeLocal`), rótulos (`rotuloDe`, `rotuloProjeto`, `rotuloMeta`, `rotuloEtapa`...) e cores de status, módulo, instituição, financiador e nível de alerta. |
| `filtros.js` | `normalizar` (minúsculas, sem acentos), `filtrarProjetos` (texto + financiador), `FILTRO_SEM_FINANCIADOR`, `filtrarFinanciadores` (nome, sigla, site e descrição; cada palavra digitada precisa aparecer), `filtrarDeducoes`/`ordenarDeducoes`/`ordenacaoDeducoesOpcoes` (Consulta de Lançamentos: busca, projeto, financiador, status financeiro, período, faixa de valor e ordenação) e `periodoDoMes` (primeiro/último dia de um mês "AAAA-MM"; usado pelo clique num ponto do gráfico Lançamentos ocorridas por mês). |
| `preferencias.js` | Tema (cópia local) e `validarHorasToken` (inteiro de 1 a 168, a regra de `PUT /configuracoes/sistema`). |
| `responsaveis.js` | `chaveDoResponsavel` e `validarResponsavel` (nome 2–150, e-mail válido e único): só avisam antes de enviar; o Backend decide (400 para duplicado, 422 por campo). |
| `planilha.js` | `gerarPlanilha` (linhas → `Blob` XLSX, via `write-excel-file`) e `salvarArquivo` (dispara o download). Usado pelos botões de exportar (hook `useExportarPlanilha`) de Usuários, Financiadores, Contas, Projetos, Consulta de Lançamentos e Rubricas — sempre com a lista já filtrada/ordenada da tela, nunca a lista inteira. |
| `paginacao.js` | `paginar(lista, pagina)`: corta em páginas de 50 (`TAMANHO_PAGINA`), sem nunca passar do total (clampa pra última página válida se um filtro reduzir a lista). Usado por `Financiadores.jsx`, `Projetos.jsx`, `Usuarios.jsx` e `ConsultaDeducoes.jsx`, com `?pagina=` na URL (some quando `pagina=1`). A exportação usa sempre a lista inteira filtrada, não só a página visível. |

### `src/config/`

| Arquivo | Para que serve |
|---|---|
| `recursos.js` | Chaves de recursos: telas prontas mas escondidas do usuário, congeladas (`Object.freeze`) em `RECURSOS`. **`limiares`** (`VITE_RECURSO_LIMIARES`): atalho "Novo limiar de alerta" no hub `/novo`; o "+" do Painel de Risco do projeto não depende dela. **`historico`** (`VITE_RECURSO_HISTORICO`, ligada em `.env`): página Histórico de atividades (`/historico`, `pages/Historico.jsx`), aberta pelo relógio da barra superior; lê `GET /logs` (trilha de auditoria do backend; o mock imita o formato em `fixturesDemo.js`); desligada, a URL redireciona para `/dashboard`. Uma chave liga com `true` ou `1` (qualquer caixa, espaços ignorados, função `ligado`); outro valor ou variável ausente deixa desligada. O valor é lido no build: mudar exige gerar de novo. Consultam as chaves: `Sidebar.jsx`, `App.jsx` (rota) e `NovoElemento.jsx`. Teste: `recursos.test.js`. |

### Testes (`npm test`)

Vitest + Testing Library + jsdom. Usam o backend falso (sem latência) e são reiniciados a cada teste, então não precisam de rede nem do backend. Todos ficam em `src/testes/<tema>/`, um arquivo por assunto (até ~350 linhas); quando juntei arquivos pequenos, cada original virou um `describe` próprio.

| Arquivo | O que cobre |
|---|---|
| `src/testes/suporte/setup.js`, `utilitarios.jsx`, `Raiz.jsx`, `LocalAtual.jsx` | Preparação comum: `jest-dom`, polyfills do jsdom, limpeza do cache do React Query e reinício do backend falso entre testes; `renderizarNaRota` monta uma página com roteador, React Query e `UiProvider`. |
| `api/http.test.js` | Cliente HTTP e serviços contra um **servidor HTTP de mentira** (sem mocks): snake/camel, datas, 422 do FastAPI, mensagens por status, download, erro de rede, paginação por `skip`/`limit`, `PUT`, produtos com `projeto_id`, numeração sugerida de meta e etapa e o dashboard calculado quando `/dashboard` não existe. |
| `api/servicos.test.js` | Serviços com o backend falso: adaptadores, criação, edição, validações (422/409) e exclusão com travas e cascatas. |
| `api/sincronizacao.test.js` | Regras que gravam na API depois de salvar um formulário (limiares, etapas financeiras, fatias de rubrica). |
| `api/cache.test.js` | Chaves de cache, invalidação seletiva (`AFETA`, `invalidarRecurso`) e `colecaoCrua` (reaproveita a lista e baixa de novo depois de uma gravação). |
| `desempenho.test.jsx` | Conta as requisições GET ao backend falso para carregar Dashboard, Visão Geral e Orçamento do projeto, Consulta de Lançamentos, novo lançamento e salvar rubrica, com tetos (`TETOS`) que acusam regressões. `LISTAR_GETS=1` mostra quais são. |
| `api/fixtures.test.js` | Coerência da base de demonstração (`fixturesDemo.js`). |
| `navegacao/rotas.test.jsx` | Rotas do app: raiz (vai direto para `/dashboard`), 404, precedência de `/projetos/novo`, **chaves de recursos** (menu e redirect). |
| `navegacao/layout.test.jsx` | Barra superior (alertas). |
| `navegacao/recursos.test.js` | Chaves de recursos escondidos (`config/recursos.js`). |
| `navegacao/hospedagem.test.js` | Conteúdo dos arquivos de redirect (`_redirects`, `.htaccess`, `vercel.json`, exemplo do Nginx). |
| `alertas/alertas.test.jsx` | Janela de alertas (histórico, filtros por projeto, caráter e período), alerta ao entrar no sistema e as regras de `data/notificacoes.js`. `alertas/ler-depois.test.jsx` cobre o "Ler depois", o selo do sino, a revisão no centro da tela e o destaque na janela. |
| `listas/busca-e-paginacao.test.jsx` | Componente de paginação, `paginar` e os filtros de busca de contas e financiadores. |
| `formularios/campos.test.jsx` | Campo numérico com milhar (`InputNumerico`). |
| `formularios/especificacoes.test.js` | Integridade das specs (`FORM_SPECS`), valores de enum do backend, rotas e pré-preenchimento. |
| `formularios/validacao.test.js` | Validação (obrigatório, tamanhos, e-mail, URL, mês, números, datas, campos condicionais) e montagem do payload. |
| `formularios/opcoes-e-formatadores.test.js` | Formatadores, rótulos e os filtros (projetos e financiadores). |
| `formularios/pagina.test.jsx` | As telas de formulário (criar, editar, excluir, erros, descartar alterações). |
| `formularios/financeiros.test.jsx` | Formulários do modelo financeiro: etapas do projeto, fatias do lançamento e valor total da rubrica. |
| `financeiro/regras.test.js` | Cálculos do modelo financeiro (`data/financeiro.js`) e da Consulta de Rubricas. |
| `financeiro/etapas.test.jsx` | Etapas financeiras: abas, encerrar com repasse e reabrir. |
| `financeiro/detalhe-rubrica-etapa.test.jsx` | Detalhe da rubrica aberto de uma aba de etapa: lista só os lançamentos da etapa e sugere a etapa da aba no "Novo lançamento". |
| `financeiro/consultas.test.jsx` | Consulta Financeira e Consulta de Lançamentos (filtros na URL, ordenação, exportação). |
| `telas/dashboard.test.jsx` | Dashboard (abas por instituição). |
| `telas/projetos.test.jsx` | Listagem de projetos (filtro por financiador). |
| `telas/projeto-detalhe.test.jsx` | Detalhe do projeto e suas abas. |
| `telas/cadastros.test.jsx` | Financiadores (busca, grade) e Usuários (confirmação de status). |
| `a11y/tabelas.test.jsx` | Tabela de usuários: `table` com legenda, cabeçalhos de coluna e de linha, ações dentro da linha, `switch` com estado. |
| `a11y/buscas.test.jsx` | Buscas e filtros (Projetos, Financiadores, Contas e Consulta Financeira): `search` com nome, campos e listas com nome, Enter sem recarregar, contagem em região `aria-live`, breadcrumb. |
| `a11y/formularios.test.jsx` | Todos os formulários de `FORM_SPECS`: `form` com nome, todo controle e botão com nome acessível, `aria-required`, erro ligado ao campo (`aria-describedby`), lista suspensa de status. |
| `a11y/dialogos.test.jsx` | Diálogos (peek da rubrica e confirmação de exclusão): `dialog`/`alertdialog` modais com nome e descrição, foco entra, Tab preso, Esc fecha e o foco volta. |
| `a11y/teclado.test.jsx` | Teclado e abas: cartões clicáveis abrem com Enter e Espaço, botões internos não disparam o cartão, `tablist`/`tab` com `aria-selected` (seções do projeto e etapas financeiras). |
| `a11y/nomes.test.jsx` | Nomes acessíveis: nenhum botão ou link sem nome nas telas principais, "Editar <nome>" em vez de só "Editar", imagens decorativas com `alt=""`, cartões como `article` com título. |
| `integracao/backend-real.integracao.js` | Fluxos de escrita contra o Backend de verdade (sem mock), por `npm run test:integracao` (`vitest.integracao.config.js`). Grava no banco: só em desenvolvimento. |

- **Testes**: mudou um comportamento? Rode `npm test` e atualize/adicione o teste no arquivo do tema em `src/testes/<tema>/`. Novo formulário ou tela: acrescente-o aos testes de `formularios/especificacoes` e de `a11y/`. Tela nova com tabela ou busca: use `<table>` e `<form role="search">`.


## Vocabulário da interface

As mesmas palavras em todas as telas (o nome técnico fica só no código, na API e nos testes de contrato):

| Na tela | No código / API | Quer dizer |
|---|---|---|
| **Lançamento** | dedução (`deducoes`, `deducao`) | Um gasto lançado em uma rubrica, formado por itens (produto ou beneficiário) |
| **Lançado** | `deduzido` | Tudo o que foi lançado e está ativo, pago ou ainda a pagar (o saldo das etapas e da aba Total é aprovado − lançado) |
| **Pago** | `executado` (`valorExecutado`, `totalExecutado`) | Só o que foi lançado como pago: o dinheiro que efetivamente saiu (Dashboard, Consulta de Rubricas, lista de projetos) |
| **Aprovado** | `valorOrcado` | Valor reservado para o projeto, a rubrica ou a etapa |
| **Saldo** | `saldo` | O que resta: aprovado − lançado nas etapas e na aba Total; aprovado − pago no Dashboard e nas consultas |
| **Etapa** | `etapas` | Fase do cronograma físico (filha de uma meta) |
| **Etapa financeira** | `etapasFinanceiro` | Parcela do dinheiro liberada pelo financiador; nas abas do Orçamento aparece como "Etapa 1, 2…" |
| **Inativar / Reativar** | `ativo=false` / `ativo=true` (o `DELETE` do backend só inativa) | Tirar das listas e das escolhas sem apagar o histórico |

"Gasto anterior ao sistema" (campo da rubrica) é outro conceito: o que já tinha sido gasto antes de o projeto entrar no FRIDAy.
