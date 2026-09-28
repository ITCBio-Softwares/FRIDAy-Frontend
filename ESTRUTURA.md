# Estrutura do Repositório

Guia rápido de cada pasta e arquivo do projeto, para você se localizar sozinha. Sempre que criar um arquivo novo, vale voltar aqui e adicionar uma linha.

## Visão geral

```
SIGPRO-Frontend/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── .oxlintrc.json
├── .gitignore
├── .env.example
├── README.md
├── public/
│   ├── favicon.svg
│   └── (ícones das páginas — ver tabela abaixo)
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── api/
    ├── auth/
    ├── components/
    ├── context/
    ├── data/
    ├── hooks/
    ├── layouts/
    └── pages/
```

`src/assets/` existe mas está vazia hoje — é reservada para imagens/ícones que algum dia sejam **importados diretamente no código** (`import logo from './assets/logo.svg'`), diferente dos ícones de página, que ficam em `public/` (veja o porquê logo abaixo). Pastas vazias não aparecem no Git, então ela só volta a existir no repositório quando alguém colocar um arquivo dentro.

## Como tudo se conecta (do zero até a tela)

1. O navegador abre `index.html`, que carrega `src/main.jsx`.
2. `main.jsx` monta o componente `App` (de `src/App.jsx`) dentro da `<div id="root">`.
3. `App.jsx` define todas as **rotas** (com `react-router-dom`): cada URL (`/login`, `/dashboard`, etc.) aponta para um componente de `src/pages/`.
4. Cada rota é envolvida por um **layout** (`src/layouts/`), que desenha a moldura repetida da tela (ex: sidebar + topbar) e encaixa a página no meio.
5. A página usa **componentes** (`src/components/`) para pedaços reutilizáveis, os **dados** (`src/data/dados.js`) para listar registros, e o **contexto de UI** (`src/context/UiContext.jsx`) quando precisa abrir um modal ou mostrar um toast.

## Arquivos na raiz

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página HTML real que o navegador carrega. Tem o `<div id="root">` onde o React "planta" a aplicação, e os links das fontes do Google Fonts (Archivo, IBM Plex Mono, Simonetta). |
| `package.json` | Lista as dependências do projeto (React, React Router, Tailwind...) e os comandos disponíveis: `npm run dev` (servidor local), `npm run build` (gera a versão de produção em `dist/`), `npm run lint`, `npm run preview`. |
| `package-lock.json` | Gerado automaticamente pelo `npm` para travar as versões exatas das dependências. Nunca precisa editar isso na mão. |
| `vite.config.js` | Configuração do Vite (a ferramenta que roda e empacota o projeto). Aqui é onde os plugins do React e do Tailwind CSS são ligados. Também tem um `resolve.alias` para o CSS da `frappe-gantt` — essa biblioteca não declara esse arquivo no `exports` do `package.json` dela, então o Vite recusa importar direto sem esse atalho. |
| `.oxlintrc.json` | Configuração do linter (`oxlint`), que aponta erros comuns de código. |
| `.gitignore` | Lista o que o Git deve ignorar — principalmente `node_modules/` (dependências baixadas), `dist/` (build gerado) e `.env` (variáveis de ambiente locais, nunca commitadas). |
| `.env.example` | Modelo das variáveis de ambiente que o projeto usa (hoje só `VITE_API_URL`, a URL base da API do backend). Para usar de verdade, copie para um arquivo `.env` (que o Git ignora) e ajuste o valor. |
| `README.md` | Primeira página que alguém vê ao abrir o repositório. |

## `public/`

Arquivos servidos exatamente como estão, sem passar pelo processo de build do React. São referenciados por caminho absoluto (ex: `/favicon.svg`).

É aqui, e não em `src/assets/`, que ficam os ícones das páginas — porque o `Icon.jsx` (veja abaixo) monta o caminho do arquivo como uma string em tempo de execução (`` /${name}.svg ``). Isso só funciona com arquivos de `public/`, servidos num caminho fixo e previsível. Arquivos de `src/assets/` são processados pelo Vite através de `import`, que precisa saber o nome do arquivo em tempo de build — não dá pra "adivinhar" o nome a partir de uma variável.

| Arquivo | Para que serve |
|---|---|
| `favicon.svg` | Ícone que aparece na aba do navegador. |
| `dashboard.svg`, `usuarios.svg`, `financiadores.svg`, `projetos.svg`, `produtos.svg`, `cronograma.svg`, `novo.svg` | Ícone de cada módulo, usados nos cards da tela `/inicio` e na sidebar. |
| `home.svg`, `menu.svg`, `sino.svg`, `usuario.svg`, `filtro.svg`, `download.svg` | Ícones de interface (não representam uma página): botão de início, hambúrguer da sidebar, alertas e usuário na topbar, filtro em Projetos, exportar em Usuários. |
| `alertas.svg` | Sem uso hoje — Alertas saiu da grade de módulos e virou um peek (veja `AlertasPeek.jsx`), que não usa esse ícone. Pode ser removido, ou reaproveitado no cabeçalho do peek se quiser um ícone lá. |

## `src/`

### Arquivos soltos

| Arquivo | Para que serve |
|---|---|
| `main.jsx` | Ponto de entrada da aplicação React. Só monta o `<App />` na página — normalmente não precisa mexer aqui. |
| `App.jsx` | Define todas as rotas do app (qual componente aparece em cada URL), envolve tudo no `UiProvider` (para os modais/toasts funcionarem em qualquer tela) e protege as rotas autenticadas com `RotaProtegida`. |
| `index.css` | Tema visual do projeto: cores, fontes e espaçamentos, definidos como variáveis (`--color-accent`, `--font-serif`, etc.) dentro do bloco `@theme`. Mudar uma cor aqui muda em todas as telas que a usam. |

### `src/hooks/`

| Arquivo | Para que serve |
|---|---|
| `useModalAcessivel.js` | Hook usado pelos dois modais de `UiContext.jsx`: ao abrir, manda o foco pro modal; enquanto aberto, prende o Tab dentro dele (não deixa vazar pro conteúdo por trás); ao fechar, devolve o foco pra quem estava focado antes. |

### `src/api/`

| Arquivo | Para que serve |
|---|---|
| `client.js` | Cliente HTTP central (`api.get`, `api.post`, `api.put`, `api.del`). Aponta para `VITE_API_URL` (ou `http://localhost:8000` se essa variável não estiver definida). Anexa `Authorization: Bearer <token>` automaticamente em toda chamada quando `obterToken()` (de `src/auth/sessao.js`) retorna algo; se a API responder `401`, chama `encerrarSessao()` (o próximo render de `RotaProtegida` já manda pro `/login` sozinho). Ainda não é usado para nada além do `GET /health` no Dashboard (só pra testar a conexão) — é aqui que futuras chamadas reais à API do backend devem ser adicionadas. |

### `src/auth/`

| Arquivo | Para que serve |
|---|---|
| `sessao.js` | Controla duas coisas separadas em `localStorage`: se a pessoa passou pela tela de login (`sessaoAtiva()`, flag `integrabio_sessao`, usado pela guarda de rota) e um token JWT de verdade opcional (`obterToken()`, chave `integrabio_token`, usado por `client.js` pra montar o header `Authorization`). Não existe `/auth/login` no backend ainda, então hoje `iniciarSessao()` é chamado sem argumento (`Login.jsx`) e só marca a sessão como ativa, sem token nenhum. Quando o login real existir, basta `Login.jsx` chamar `iniciarSessao(tokenRecebidoDaApi)` — o resto (guarda de rota, header automático) já funciona sem mudar mais nada. |

### `src/components/`

Pedaços de interface reutilizados em várias telas.

| Arquivo | Para que serve |
|---|---|
| `Icon.jsx` | Um único componente de ícone: recebe um nome (`<Icon name="dashboard" />`) e carrega `public/dashboard.svg` como imagem. Todos os ícones do menu, da topbar e da tela inicial vêm daqui. |
| `Sidebar.jsx` | Menu lateral recolhível, com os links de navegação entre os módulos. O item da página em que você já está fica visível mas com opacidade reduzida e sem clique (em vez de sumir da lista). Não tem botão de início — isso fica só na `Topbar`. |
| `Topbar.jsx` | Barra superior: título da tela, botão de início (escondido só em `/inicio`, via prop `mostrarHome={false}` — é a única página sem `Sidebar`, então não faz sentido mostrar "voltar ao início" nela), sino de alertas e menu do usuário. Usada pelo `AppLayout` e também renderizada direto em `Inicio.jsx`. |
| `AlertasPeek.jsx` | Conteúdo da tela de Alertas (colunas de Cronograma/Orçamento), renderizado dentro de um modal centralizado pelo `UiContext.jsx` — não é uma página própria. Aberto pelo sino na `Topbar` ou pelo botão "Ver todos" do card de Alertas no Dashboard, via `useUi().openAlertas()`. |
| `GanttChart.jsx` | Wrapper em volta da biblioteca `frappe-gantt` (que não é feita pra React — é uma classe JS que desenha um SVG dentro de um elemento). Usa `useRef` + `useEffect` pra montar o gráfico manualmente. Usado hoje só em `Cronograma.jsx`. |
| `RotaProtegida.jsx` | Guarda de rota: se `sessaoAtiva()` (de `src/auth/sessao.js`) for falso, redireciona pra `/login`; senão, renderiza a rota normalmente (`<Outlet />`). Envolve `/inicio` e todo o grupo de rotas do `AppLayout` em `App.jsx`. |

### `src/context/`

| Arquivo | Para que serve |
|---|---|
| `UiContext.jsx` | Um "contexto" do React (estado compartilhado por toda a aplicação) que controla o **modal de formulário** (usado nos botões "+"/"✎" de cada tela), o **peek de Alertas** (`AlertasPeek.jsx`, aberto via `openAlertas()`) e o **toast** (aviso que aparece embaixo, tipo "registro salvo"). Qualquer página chama `useUi()` para abrir um formulário, abrir os alertas ou mostrar um aviso. Os campos de cada formulário (`FORM_SPECS`) seguem o dicionário "Campos de Formulário" fornecido pela equipe — inclui campos numéricos (`float`/`inteiro`), campo de senha (mascarado só ao criar; "visualizável" e travado ao editar), multi-select (`status` do projeto), e um campo condicional (Produto pergunta se é vinculado a Projeto ou Meta, e só mostra o select correspondente — via `mostrarSe`). Campos marcados `editavelEmEdicao: false` ficam travados quando o modal abre em modo edição, mesmo com valor preenchido — é assim que o dicionário marca campos relacionais (Financiador, Projeto, Rubrica, Meta, Status, Categoria, Natureza) como não-editáveis depois de criados. Selects de enum do banco (`status`, `categoria`, `natureza`, `prioridade`...) ficam com `opcoes: []` até o backend existir — não inventamos os valores. Os campos capturados hoje só caem no console do navegador ao salvar, porque ainda não existe endpoint pra enviar; quando existir, é só trocar o `console.log` da função `salvar()` por uma chamada `api.post(...)`. `openForm(chave, valoresIniciais)` aceita um segundo argumento opcional: se vier preenchido, o modal abre em **modo edição** (título vira "Editar X", pré-preenche os campos, e a mensagem final diz "atualizado" em vez de "salvo"). Os dois modais fecham com **Esc** ou clicando fora (no fundo escurecido), além do botão ✕/Cancelar; também têm `role="dialog"`/`aria-modal`/`aria-labelledby` e prendem o foco enquanto abertos, via `useModalAcessivel` (`src/hooks/`). |

### `src/data/`

| Arquivo | Para que serve |
|---|---|
| `dados.js` | Onde os dados reais (projetos, financiadores, alertas, usuários, produtos, cronograma, o `gantt` que alimenta o `GanttChart.jsx` — cada tarefa tem um `projetoId` pra ligar com os chips de projeto em `Cronograma.jsx` —, e os três conjuntos que alimentam os gráficos do Dashboard: `distribuicaoFinanciadores`, `execucaoTrimestral`, `evolucaoFinanceira`) vão entrar quando o backend tiver os endpoints prontos. Hoje exporta listas vazias (`[]`) — é só trocar cada `export const x = []` por uma chamada real à API (usando `src/api/client.js`) para a tela correspondente passar a mostrar dados de verdade. `saldoGlobal`/`totalExecutado` são `null` pelo mesmo motivo (viram número quando o backend calcular). Também guarda funções que não são dado nenhum — são regra visual/formatação e podem ficar como estão: `corPorcentagem`, `corPrioridade` (cor por status/prioridade) e `formatarMoeda` (formata número como R$ no padrão brasileiro). As listas `*Opcoes` (`statusProjetoOpcoes`, `statusFinanceiroOpcoes`, `categoriaRubricaOpcoes`, `naturezaDespesaOpcoes`, `statusMetaOuEtapaOpcoes`, `statusProdutoOpcoes`) são os valores reais dos enums do backend (`src/models/enums.py`), traduzidos pra português — usadas pelos selects em `UiContext.jsx`. Se o backend mudar esses enums, é aqui que atualiza. |

### `src/layouts/`

Layouts são a "moldura" que se repete ao redor de várias páginas.

| Arquivo | Para que serve |
|---|---|
| `AppLayout.jsx` | Layout das telas autenticadas: desenha a `Sidebar` e a `Topbar` ao redor do conteúdo da página. |
| `AuthLayout.jsx` | Layout simples e centralizado, usado só na tela de login. |

### `src/pages/`

Uma página por tela do sistema — é aqui que fica a maior parte do conteúdo específico de cada módulo.

| Arquivo | Rota | Para que serve |
|---|---|---|
| `Login.jsx` | `/login` | Tela de entrada (login/senha). |
| `Inicio.jsx` | `/inicio` | Grade de seleção de módulo, mostrada depois do login. |
| `Dashboard.jsx` | `/dashboard` | Painel executivo: KPIs, prévia de projetos/alertas, gráficos. |
| `Usuarios.jsx` | `/usuarios` | Lista de usuários e status (ativo/inativo). |
| `Financiadores.jsx` | `/financiadores` | Carrossel dos financiadores cadastrados. |
| `Projetos.jsx` | `/projetos` | Lista de projetos com busca, filtro e cards de progresso. |
| `ProjetoDetalhe.jsx` | `/projetos/:id` | Detalhe de um projeto: abas de visão geral, execução financeira e planejamento físico. |
| `Produtos.jsx` | `/produtos` | Acompanhamento de produtos, com abas Planejado (mostra todos) e Real (só os que já tiveram um status marcado pelo menu do card). |
| `Cronograma.jsx` | `/cronograma` | Gráfico de Gantt de verdade (via `GanttChart.jsx`/`frappe-gantt`), com zoom, arrastar pra redimensionar e linha de "hoje" nativos da biblioteca. Os chips de projeto no topo filtram as tarefas mostradas (por `projetoId`). |
| `NovoElemento.jsx` | `/novo` | Hub central com atalhos para cadastrar qualquer tipo de registro. |

Alertas **não é mais uma página/rota própria** — virou um "center peek" (modal centralizado sobre a tela atual). Veja `AlertasPeek.jsx` em `src/components/`.

## Convenções que valem seguir

- **Nomes de arquivo de componente/página**: `PascalCase.jsx` (ex: `Sidebar.jsx`), igual ao nome do componente exportado.
- **Cores**: nunca usar um código hexadecimal direto no meio de uma página — sempre `var(--color-algo)`, definido em `src/index.css`. Assim, trocar a paleta inteira do site é uma mudança em um arquivo só.
- **Dados**: ficam centralizados em `src/data/dados.js`, não espalhados dentro de cada página. Toda tela já trata o caso de lista vazia com uma mensagem tipo "Nenhum projeto cadastrado ainda." — não precisa (e não deveria) inventar dado de exemplo direto na página.
