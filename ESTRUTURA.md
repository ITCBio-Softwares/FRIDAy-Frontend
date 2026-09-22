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
├── README.md
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── assets/
    ├── components/
    ├── context/
    ├── data/
    ├── layouts/
    └── pages/
```

## Como tudo se conecta (do zero até a tela)

1. O navegador abre `index.html`, que carrega `src/main.jsx`.
2. `main.jsx` monta o componente `App` (de `src/App.jsx`) dentro da `<div id="root">`.
3. `App.jsx` define todas as **rotas** (com `react-router-dom`): cada URL (`/login`, `/dashboard`, etc.) aponta para um componente de `src/pages/`.
4. Cada rota é envolvida por um **layout** (`src/layouts/`), que desenha a moldura repetida da tela (ex: sidebar + topbar) e encaixa a página no meio.
5. A página usa **componentes** (`src/components/`) para pedaços reutilizáveis, **dados fictícios** (`src/data/mock.js`) para preencher a tela, e o **contexto de UI** (`src/context/UiContext.jsx`) quando precisa abrir um modal ou mostrar um toast.

## Arquivos na raiz

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página HTML real que o navegador carrega. Tem o `<div id="root">` onde o React "planta" a aplicação, e os links das fontes do Google Fonts (Archivo, IBM Plex Mono, Simonetta). |
| `package.json` | Lista as dependências do projeto (React, React Router, Tailwind...) e os comandos disponíveis: `npm run dev` (servidor local), `npm run build` (gera a versão de produção em `dist/`), `npm run lint`, `npm run preview`. |
| `package-lock.json` | Gerado automaticamente pelo `npm` para travar as versões exatas das dependências. Nunca precisa editar isso na mão. |
| `vite.config.js` | Configuração do Vite (a ferramenta que roda e empacota o projeto). Aqui é onde os plugins do React e do Tailwind CSS são ligados. |
| `.oxlintrc.json` | Configuração do linter (`oxlint`), que aponta erros comuns de código. |
| `.gitignore` | Lista o que o Git deve ignorar — principalmente `node_modules/` (dependências baixadas) e `dist/` (build gerado). |
| `README.md` | Primeira página que alguém vê ao abrir o repositório. |

## `public/`

Arquivos servidos exatamente como estão, sem passar pelo processo de build do React. São referenciados por caminho absoluto (ex: `/favicon.svg`).

| Arquivo | Para que serve |
|---|---|
| `favicon.svg` | Ícone que aparece na aba do navegador. |
| `icons.svg` | Sobra do template inicial do Vite — não é usado em nenhuma tela hoje. Pode ser removido com segurança quando quiser. |

## `src/`

### Arquivos soltos

| Arquivo | Para que serve |
|---|---|
| `main.jsx` | Ponto de entrada da aplicação React. Só monta o `<App />` na página — normalmente não precisa mexer aqui. |
| `App.jsx` | Define todas as rotas do app (qual componente aparece em cada URL) e envolve tudo no `UiProvider` (para os modais/toasts funcionarem em qualquer tela). |
| `index.css` | Tema visual do projeto: cores, fontes e espaçamentos, definidos como variáveis (`--color-accent`, `--font-serif`, etc.) dentro do bloco `@theme`. Mudar uma cor aqui muda em todas as telas que a usam. |

### `src/assets/`

Imagens/ícones importados diretamente no código React (diferente de `public/`, que são arquivos soltos). Hoje só tem `vite.svg`, também uma sobra do template inicial, sem uso atual.

### `src/components/`

Pedaços de interface reutilizados em várias telas.

| Arquivo | Para que serve |
|---|---|
| `Icon.jsx` | Um único componente de ícone que desenha o SVG certo a partir de um nome (`<Icon name="dashboard" />`). Todos os ícones do menu e da topbar vêm daqui. |
| `Sidebar.jsx` | Menu lateral recolhível, com os links de navegação entre os módulos. |
| `Topbar.jsx` | Barra superior: título da tela, botão de início, sino de alertas e menu do usuário. |

### `src/context/`

| Arquivo | Para que serve |
|---|---|
| `UiContext.jsx` | Um "contexto" do React (estado compartilhado por toda a aplicação) que controla o **modal de formulário** (usado nos botões "+" de Novo Projeto, Nova Rubrica, etc.) e o **toast** (aviso que aparece embaixo, tipo "registro salvo"). Qualquer página chama `useUi()` para abrir um formulário ou mostrar um aviso. |

### `src/data/`

| Arquivo | Para que serve |
|---|---|
| `mock.js` | Dados fictícios (projetos, financiadores, alertas, usuários, produtos, cronograma) usados para preencher as telas enquanto o backend ainda não tem endpoints prontos. Quando a API estiver pronta, esses dados vão sendo trocados por chamadas reais, tela por tela. |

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
| `Produtos.jsx` | `/produtos` | Acompanhamento de produtos, com abas Planejado/Real. |
| `Cronograma.jsx` | `/cronograma` | Gráfico de Gantt (planejado x realizado) por projeto. |
| `NovoElemento.jsx` | `/novo` | Hub central com atalhos para cadastrar qualquer tipo de registro. |
| `Alertas.jsx` | `/alertas` | Lista de alertas de orçamento e cronograma. |

## Convenções que valem seguir

- **Nomes de arquivo de componente/página**: `PascalCase.jsx` (ex: `Sidebar.jsx`), igual ao nome do componente exportado.
- **Cores**: nunca usar um código hexadecimal direto no meio de uma página — sempre `var(--color-algo)`, definido em `src/index.css`. Assim, trocar a paleta inteira do site é uma mudança em um arquivo só.
- **Dados fictícios**: ficam centralizados em `src/data/mock.js`, não espalhados dentro de cada página.
