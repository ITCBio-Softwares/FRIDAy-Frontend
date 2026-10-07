# Diagnóstico do SIGPRO-Frontend (INTEGRABIO), 3ª edição

O que falta para o front ser funcional, **sem contar a lógica de negócios do backend**. Esta edição substitui as anteriores e descreve o estado atual, depois de: camada de dados e mock, formulários como telas com rota própria e exclusão, validação contra o repositório do backend, remoção da autenticação, busca e carrossel de financiadores, abas do Dashboard por instituição do projeto, confirmação de status, Gantt escondido, redirect de rotas, testes automatizados e ajuste de roles.

A lista do que fazer, com dependências, está em [`TODO.md`](./TODO.md); o que o backend ainda precisa entregar, na seção 2 do mesmo arquivo.

## Como ler este documento

Cada item traz um estado: ✅ resolvido, 🟡 parcial, ⏸ desativado de propósito, ❌ pendente.

**O que foi verificado.** Li o código de `src/`, `scripts/` e `docs/`; `npm run lint` (1 aviso, ver 1.4), `npm run build` (passa), `npm test` (**150 testes, 14 arquivos, passam**) e `npm run validar-backend` (0 erros no front).

**O que não foi verificado.**
- **Não abri o app num navegador.** Os testes rodam em **jsdom**: não conferem layout, foco visual nem o desenho de gráficos (Recharts) e do Gantt.
- **Não testei contra um backend rodando.** O backend (commit `8185786`) já tem routers e services, mas o contrato validado é o do código lido, sem executá-lo.
- Não medi acessibilidade com leitor de tela nem contraste, e não confirmei o redirect de rotas em nenhuma hospedagem real.

---

## 1. Panorama

### 1.1 Bloqueios da primeira edição

| # | Bloqueio | Estado | Onde |
|---|---|---|---|
| 1 | Rota 404 e error boundary | ✅ | `App.jsx`, `pages/NaoEncontrado.jsx`, `components/ErrorBoundary.jsx` |
| 2 | Dados assíncronos (as opções dos selects eram congeladas na importação) | ✅ | `hooks/useDados.js`, `forms/formSpecs.js` (`resolverOpcoes`) |
| 3 | Formulários sem `<form>`, validação nem estado "salvando" | ✅ | `pages/PaginaFormulario.jsx`, `forms/validacao.js` |
| 4 | Autenticação só com uma flag no `localStorage` | ⏸ | **retirada por enquanto** (seção 3); plano em `TODO.md` |
| 5 | Sem mocks para desenvolver sem backend | ✅ | `api/mock/` |
| 6 | Cliente HTTP fraco | ✅ | `api/client.js` |
| 7 | Deploy sem fallback de SPA | 🟡 | configuração pronta para 4 tipos de hospedagem (seção 7); falta escolher a hospedagem e confirmar na prática |
| 8 | Estados de carregando e erro nas telas | ✅ | `components/Estados.jsx`, todas as páginas |

### 1.2 O que mudou desde então (resumo)

| Tema | Estado |
|---|---|
| Contratos do backend (enums, nomes de campo, login, datas, Decimal, paginação) | ✅ conferidos por `npm run validar-backend`; divergências corrigidas |
| Formulários como telas com URL própria (`/{recurso}/novo`, `/{recurso}/:id/editar`) e **Excluir** | ✅ 10 formulários |
| Confirmação em diálogo nas trocas de status (produtos e usuários) | ✅ |
| Financiadores: busca e cartões em grade | ✅ |
| Projetos: filtro por financiador visível, na URL | ✅ |
| Dashboard: abas por instituição (ITCBIO e UFPE) e números calculados no front | 🟡 o backend não tem `GET /dashboard` |
| Gantt (`/cronograma`) | ⏸ escondido por chave de recurso |
| Redirect de rotas para o `index.html` | 🟡 configurado e testado; falta confirmar em hospedagem real |
| Testes automatizados | ✅ 150 testes (jsdom) |
| Roles: tabela de usuários e buscas/formulários | ✅ |
| Sino de alertas (só não lidos), `lang="pt-BR"`, id inexistente, Esc/clique fora nos menus, toast sem vazar timer | ✅ |

### 1.3 Números

| Métrica | 1ª edição | Agora |
|---|---|---|
| Arquivos em `src/` | 26 | 55 (41 de código + 14 de teste) |
| Testes no repositório | 0 | 150 (14 arquivos) |
| Formulários com tela própria | 0 (modal) | 10 |
| Bundle inicial (gzip) | único, com Recharts e Gantt | 89 kB; Dashboard (Recharts) 113 kB e Cronograma 14 kB só quando a rota abre |

### 1.4 Lint

Um aviso `only-export-components`, em `UiContext.jsx`: o arquivo exporta o provedor **e** o hook. Não há erro nem efeito em produção; só o recarregamento a quente em desenvolvimento recarrega a página inteira nesse arquivo.

---

## 2. Stack e configuração

- **Stack:** React 19, Vite 8, React Router 7, Tailwind 4, TanStack Query 5, Recharts, frappe-gantt e oxlint; testes com Vitest 5, Testing Library e jsdom. JavaScript sem TypeScript.
- **Scripts:** `dev`, `build`, `lint`, `preview`, `test`, `test:watch`, `contrato` e `validar-backend`. Continuam ausentes `format` e `typecheck`.
- **Variáveis de ambiente** (`.env.example`, explicadas no README):

| Variável | Efeito |
|---|---|
| `VITE_API_URL` | Base da API. Em dev cai em `http://localhost:8080`. Em produção, se faltar, o build **só loga erro no console do navegador**, não falha. |
| `VITE_USE_MOCKS` | `true` troca o `fetch` pelo backend falso. |
| `VITE_API_CASE` | `snake` (padrão) ou `camel`. O front converte as chaves nos dois sentidos. |
| `VITE_RECURSO_GANTT` | `true` reativa a página Gantt (escondida por padrão). |
| `VITE_MOCK_LATENCIA_MS` | Atraso simulado do backend falso (padrão 300; os testes usam 0). |

- ❌ **Mocks em produção não têm trava.** Um build de produção com `VITE_USE_MOCKS=true` funciona com dados fictícios e sem aviso (só o Dashboard mostra "Modo demonstração"). Sugestão: falhar o build ou exibir um banner permanente (QUAL-03).
- ❌ Sem proxy de desenvolvimento para a API no `vite.config.js`.
- ❌ Lint com só 2 regras; sem Prettier nem `.editorconfig`. `@types/react` está instalado e não é usado.
- ❌ Fontes vêm do Google Fonts, uma dependência externa.
- ✅ O ambiente dos testes é fixado em `vite.config.js`, então o resultado não depende do `.env` de quem roda.

---

## 3. Autenticação: retirada por enquanto

A autenticação por token **foi removida do front** e será implementada depois (plano em `TODO.md`, itens `AUTH-*`). Hoje:

- Não existe tela de login, contexto de sessão, guarda de rota, menu do usuário nem logout. Todas as rotas são abertas; `/` leva a `/inicio`.
- Nenhuma chamada envia `Authorization`, e um `401` da API é tratado como um erro comum.
- Não há restrição por perfil no front (o backend também não tem perfis: "todos os usuários ativos têm acesso completo").
- O **cadastro de usuários** continua (tela `/usuarios`, formulário com senha, inativar/reativar por `status`): é gestão de contas e não depende de sessão.

Consequências e cuidados:

- ❌ **Não publicar assim.** Sem login, qualquer pessoa que alcance a URL usa o sistema. Serve para desenvolvimento e homologação interna.
- ❌ O backend precisa **não exigir token** nas rotas que o front usa enquanto isso durar, ou o front receberá `401`.
- ❌ O que dependia de "usuário atual" ficou sem fonte: nome no topo, "quem lançou" na auditoria e alertas lidos por usuário (o "lido" segue guardado no navegador).

---

## 4. Camada de dados e API

### 4.1 Arquitetura

```
página → hook (useDados.js) → servicos.js → client.js → fetch  (ou mock/handler.js)
```

- `client.js`: `get/post/put/patch/del/baixar`, timeout de 15 s, sem token, conversão camelCase ⇄ snake_case, conversão das datas do backend (`DD/MM/AAAA`) para ISO, `ApiError { status, message, campos }` com tradução do 422 do FastAPI, mensagens padrão por status (400, 401, 403, 404, 409, 422, 429, 5xx) e `status 0` para rede/timeout.
- `servicos.js`: **único** lugar com URLs, e também o que **adapta** as respostas às telas: pede as listas por `skip`/`limit`, troca ids por nomes, esconde o que foi inativado, calcula o dashboard quando a rota não existe, monta cronograma e Gantt a partir de metas e etapas, agrupa alertas pelo `tipo`, normaliza o dashboard. Recursos: `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios` (+ `exportar`), `limiares` (o backend ainda não tem o router), `alertas`, `dashboard(instituicao)`, `cronograma`, `saude`. Editar é `PUT`; excluir é `DELETE` (o backend inativa).
- `useDados.js`: um hook por dado, mais `useRegistro`, `useSalvarRegistro`, `useAtualizarParcial` e `useExcluirRegistro`. Depois de gravar ou excluir, **invalida o cache inteiro**.
- `QueryClient`: `staleTime` de 30 s, sem refetch ao focar a janela, e **sem retry em 4xx** (falha de rede ou 5xx ganha 1 nova tentativa).

### 4.2 Backend falso (mock)

`api/mock/handler.js` imita os routers e services do backend lidos em `SIGPRO---Backend`: só aceita os campos conhecidos (o Pydantic descarta o resto em silêncio), valida (422), devolve 400 para duplicados e 404 para pai inexistente, lista em array por `skip`/`limit`, devolve datas `DD/MM/AAAA` e `Decimal` como texto, responde `GET /projetos/{id}` detalhado (financiador e limiares), edita por `PUT` e implementa a **inativação** (`ativo = false`) e as **travas** `409` de exclusão. Não tem `GET /dashboard`, como o backend. É carregado por `import()` dinâmico (sai do bundle com os mocks desligados) e tem `reiniciarMock()` para os testes.

- 🟡 **O mock é fiel ao que o código do backend permite prever, não a um backend rodando.** Vale rodar o roteiro de aceite da seção 7 de `docs/TODO.md` contra a API de verdade.

### 4.3 Exportação (Usuários, Financiadores, Projetos, Consulta de Deduções)

`GET /{recurso}/exportar?formato=xlsx` → o backend devolveria a planilha como anexo. Nenhuma das quatro rotas existe ainda (404/405/501 ou 422, quando `/exportar` cai em `/{id}`): a tela sempre **gera a planilha local** (`write-excel-file`, reserva), com a lista já filtrada e ordenada que a tela mostra, nunca a lista inteira nem a paginada. Qualquer outro erro vira toast.

- ❌ O nome do arquivo viria do header `Content-Disposition`, então, quando a rota existir, o CORS do backend precisa expô-lo.
- 🟡 A reserva local **mascara** a falta do endpoint em produção (FE-16).

### 4.4 Contrato de envio

`npm run contrato` gera `docs/CONTRATO_API.md` a partir das specs: rotas (`POST`, `GET`, `PUT`, `DELETE`), telas do front, campos em snake_case, tipos, limites, obrigatoriedade, campos travados e valores de enum. `npm run validar-backend` confere isso contra os schemas do backend.

- ❌ O contrato descreve o que o front **envia**; o formato das **respostas** só está implícito nas fixtures e nos adaptadores.
- ❌ Sem validação de resposta (por exemplo com Zod): uma resposta fora do esperado só quebra ao renderizar.

### 4.5 Pontos frágeis da integração

- **Faltam no backend:** `/limiares` (as telas ficam escondidas), `GET /dashboard` (o front calcula) e `GET /{recurso}/exportar` de usuários, financiadores, projetos e deduções (o front gera a planilha). As demais rotas existem e foram conferidas no código (BACK-01 resolvido).
- **As abas do Dashboard são a `instituicao` do projeto** (`ITCBIO` ou `UFPE`): não há cadastro nem formulário para elas.
- **`status` do projeto é multi-select** (lista); o schema do backend também aceita lista.
- **Campos travados na edição não vão no `PUT`.** Se o backend exigir o objeto completo, remova o filtro em `forms/validacao.js` (`campoEditavel`).
- **Produto:** o front liga o produto à **meta** (como o modelo e o DBML) e não envia `projeto_id`; o `ProdutoCreate` do backend exige `projeto_id`, e isso é um defeito do backend (BACK-02).
- **Campos calculados que o front espera:** `consumo`, saldo, status de rubrica e os dados do dashboard e dos alertas. Sem eles, o front mostra "—" ou esconde a barra (BACK-04, BACK-05). O gauge de cronograma lê `projeto.atrasoMeses` (nome inventado) e o ponteiro **continua parado**.
- ❌ Sem busca nem paginação no servidor: as listas são juntadas e filtradas no cliente.
- ❌ O cancelamento de requisições ao navegar não é usado (DIV-02).

---

## 5. Formulários

### 5.1 Como funcionam

`forms/formSpecs.js` descreve os **10** formulários (financiador, projeto, limiar de alerta, rubrica, dedução, meta, etapa, produto e usuário). Cada campo tem `chave`, `tipo`, `obrigatorio`, limites (`minLen`, `maxLen`, `min`, `max`, `positivo`), `opcoes`, `padrao`, `editavelEmEdicao` e `mostrarSe`; cada formulário tem `recurso`, `lista`, `ajuda`, `voltarPara`, `excluir` e, se for proposta, `proposto`. Cada um tem **duas telas com URL própria**, geradas em `App.jsx` e renderizadas por `pages/PaginaFormulario.jsx`:

- `/{recurso}/novo` (cria; aceita pré-preenchimento pela URL, ex.: `/rubricas/novo?projetoId=p1`) e `/{recurso}/:id/editar` (carrega por `GET /recurso/{id}`; id inexistente mostra "Registro não encontrado").
- Os botões "+" e "✎" só navegam (`useUi().openForm`), levando a tela de origem em `state.voltar`. Ao salvar ou cancelar a pessoa volta para lá; com link direto, para a tela da entidade (ou o projeto e a aba, no caso de rubrica, meta e limiar).
- ✅ **Excluir** (`DELETE`) na tela de edição, com diálogo de confirmação; se o backend recusar (409/400), a mensagem aparece no diálogo. Usuário não tem exclusão (a conta é inativada).
- ✅ **Trocas de status pedem confirmação em diálogo:** produtos (status na aba Real e prioridade na aba Planejado, mostrando "de X para Y") e usuários (inativar/reativar). Escolher o valor atual não faz nada; se o servidor recusar, o erro aparece no diálogo.
- ✅ `<form noValidate>` com nome acessível (o título); Enter envia; "Salvando…"; erros por campo com `aria-invalid`/`aria-describedby`; foco no primeiro campo inválido (inclusive nos 422); erro geral em `role="alert"`.
- ✅ Validação: obrigatório, tamanhos, e-mail, URL `http(s)`, mês `AAAA-MM`, números, ordem de datas e campos condicionais (limiar) e a regra da senha do backend.
- ✅ Alterações não salvas: `beforeunload` ao fechar a aba e diálogo "Descartar alterações?" em Cancelar.
- ✅ Pontos de entrada: projeto (cards e botão Editar no detalhe), financiador, usuário, produto, rubrica, meta e etapa (✎ na árvore), dedução (listada dentro da rubrica, com ✎), limiar (painel do projeto). Escopos são estáticos: sem ponto de entrada de cadastro.

### 5.2 Lacunas

- ❌ **Exclusão depende das regras do backend.** Travas e cascatas estão só no mock; falta confirmar exclusão física ou soft delete (`ativo`), decisão D5.
- ❌ Não há listagem própria de etapas nem de deduções fora da tela do projeto (a dedução aparece dentro da rubrica, sem filtro por competência).
- ❌ Datas não são checadas contra o período do projeto; sem máscara de moeda; selects sem cascata (natureza x categoria, etapa x meta).
- ❌ Senha: só os limites do schema (6 a 100), sem confirmação nem redefinição de senha.
- ❌ O status do projeto é um `<select multiple>`, ruim no celular.
- ✅ Sair pela barra lateral, pelo botão voltar ou por qualquer link do app com alterações não salvas pergunta antes de descartar (`useBlocker`, FE-10); salvar também pede confirmação antes de gravar.

---

## 6. Rotas, telas e navegação

| Rota | Estado |
|---|---|
| `/` | ✅ vai para `/inicio` |
| `/inicio` | ✅ grade de módulos, com numeração contínua (o Gantt não aparece) |
| `/dashboard` | ✅ cada bloco tem carregando e erro; **abas por instituição** ("Todos", ITCBIO, UFPE) filtram a prévia e os números, que o front calcula (o backend não tem `GET /dashboard`) |
| `/usuarios` | ✅ **tabela** (`<table>`), criar, editar, inativar/reativar com confirmação, exportar |
| `/financiadores` | ✅ **busca** (nome, sigla, site, descrição; na URL) e cartões em **grade** (era carrossel; trocado), contagem de projetos, total orçado e atalho "Ver projetos" (listagem já filtrada) |
| `/projetos` | ✅ busca e **filtro por financiador visível** (contagens, "Sem financiador"; tudo na URL), dentro de `<form role="search">` |
| `/projetos/:id` | ✅ abas (na URL), "não encontrado", editar projeto, atalhos para criar/editar rubrica, meta, etapa, dedução e limiar, "Saldo a alocar" |
| `/{recurso}/novo`, `/{recurso}/:id/editar` | ✅ uma tela por formulário (10 recursos), com excluir; ver seção 5 |
| `/produtos` | ✅ prioridade e status com **confirmação**, edição por cartão |
| `/cronograma` | ⏸ **Gantt escondido:** sai do menu e da tela inicial e a URL redireciona para `/inicio` (`src/config/recursos.js`; `VITE_RECURSO_GANTT=true` reativa). A aba "Cronograma" do projeto (ex-"Planejamento Físico") continua ativa — nomes parecidos, telas diferentes |
| `/novo` | ✅ hub de cadastro |
| `*` | ✅ 404 |

### Pendências de telas

- ❌ **Auditoria** (prometida no menu "Usuários e Auditoria"): não existe (FE-04, depende de BACK-07).
- ❌ **Detalhe de financiador:** o cartão já mostra contagem e atalho para os projetos, mas não há tela própria.
- ❌ Gantt (quando for liberado): sem seletor de modo de visualização, sem edição por arrastar, ids com espaço podem quebrar o gráfico (FE-09).

---

## 7. Deploy e operação

- ✅ **Redirect de rotas.** O app é uma SPA: sem devolver o `index.html` para qualquer caminho, F5 em `/dashboard` daria 404. Configuração pronta para Netlify/Cloudflare (`public/_redirects`), Apache/Hostgator (`public/.htaccess`), Vercel (`vercel.json`) e Nginx (`deploy/nginx.conf.example`, com cache dos assets). O conteúdo é testado (`src/deploy/redirects.test.js`) e o build copia `public/` para o `dist/`.
- 🟡 Falta escolher a hospedagem e conferir na prática (F5 numa rota interna). O app só funciona na **raiz** do domínio (QUAL-10).
- ❌ Sem CI (`.github/`), Dockerfile nem hooks de git.
- ❌ `VITE_API_URL` é embutida **em tempo de build** (QUAL-08).
- ❌ Sem monitoramento de erros: o `ErrorBoundary` só faz `console.error`.
- ❌ Sem `LICENSE`, `CONTRIBUTING`, `.editorconfig`.

---

## 8. Testes

- ✅ **150 testes em 14 arquivos** (`npm test`; Vitest + Testing Library + jsdom), com o backend falso sem latência, reiniciado a cada teste. Cobrem:
  - **Formulários:** validação, montagem do payload, integridade das specs e valores de enum do backend.
  - **API:** o cliente HTTP e os serviços contra um **servidor HTTP de mentira** (snake/camel, datas, 422, mensagens por status, download, erro de rede, paginação por `skip`/`limit`, `PUT`, dashboard calculado), e os serviços com o backend falso (adaptadores, criação, edição, exclusão com travas e cascatas).
  - **Telas:** Financiadores, filtro de Projetos, confirmação de status (Usuários), abas por instituição do Dashboard, detalhe do projeto e as telas de formulário (criar, editar, excluir, erros do servidor).
  - **Roles:** `table`, `search` e `form`.
  - **Rotas do app:** raiz, 404, precedência de `/projetos/novo`, Gantt escondido e reativado, e a configuração de redirect.
- ✅ Checagem de sanidade: reativando o Gantt, 5 testes falham; escondido (padrão), todos passam.
- ❌ São testes em **jsdom**, não em navegador; falta um teste ponta a ponta (QUAL-11).
- ❌ Sem medição de cobertura; faltam testes de `Cronograma` e `Inicio` isolados.
- ❌ Sem CI: nada roda os testes a cada alteração (QUAL-04).

---

## 9. Acessibilidade e responsividade

**Já estava bom e continua:** modais e diálogos com `role`, `aria-modal`, foco preso e devolvido; `label` com `htmlFor`; toast com `role="status"`; botões de ícone com `aria-label`.

**Melhorou:**
- Campos com erro têm `aria-invalid` e mensagem associada; `Carregando` usa `role="status"` e o erro `role="alert"`; Esc e clique fora fecham o menu de produto.
- **Tabela de usuários** é uma `<table>` de verdade (legenda, `th scope`, nome da linha como `rowheader`); as **buscas** são `<form role="search">`; cada formulário de cadastro tem nome acessível. Tudo coberto por testes (`src/a11y/roles.test.jsx`).
- O botão ✕ da busca de financiadores tem um nome diferente do link "Limpar busca" (antes eram iguais).
- Cartões de projeto ignoram Enter e Espaço vindos do botão de editar interno.

**Continua pendente:**

- ❌ **Sidebar fixa em 276 ou 84 px, sem modo celular** (A11Y-01).
- ❌ Abas (Dashboard, Projeto) são botões sem `role="tablist"`, `role="tab"` nem `aria-selected` (A11Y-02).
- ❌ Gráficos do Recharts, gauge e Gantt sem alternativa em texto.
- ❌ Contraste de `--color-muted-4` e `--color-muted-5` sobre branco abaixo de 4,5:1.
- ❌ Sem "pular para o conteúdo"; `Inicio.jsx` não usa `<main>`.
- ❌ "Salvando…" só é anunciado pelo toast; o botão não tem `aria-busy`.
- ❌ Os botões ✎ e ⊘ só têm símbolo visível (têm `aria-label`, mas não foram testados com leitor de tela de verdade).

---

## 10. Segurança

- ❌ Sem autenticação, **toda tela e toda rota da API ficam abertas** a quem alcançar a URL (seção 3). Quando ela voltar, a checagem real precisa estar no backend; o front é só conforto de interface.
- 🟡 A senha do usuário vai no corpo de `POST /usuarios` como texto: exige HTTPS em produção e o backend não pode logar o corpo.
- ✅ Não há `dangerouslySetInnerHTML`; o React escapa tudo que renderiza.
- ✅ A exportação trocou de CSV para XLSX (`write-excel-file`): toda célula de texto é escrita com tipo `String` explícito, nunca `Formula`, então o Excel não interpreta `=`, `+`, `-` ou `@` no início como fórmula — o risco de injeção que existia no CSV em texto puro não existe mais (FE-15 resolvido). Vale a mesma atenção se, um dia, a exportação passar a ser gerada pelo backend.
- ❌ Sem cabeçalhos de segurança (CSP etc.): é da hospedagem, mas as fontes externas do Google complicam uma CSP restrita.

---

## 11. Dívida técnica

- `context/UiContext.jsx` exporta provedor e hook no mesmo arquivo (aviso de lint; DIV-01).
- `Icon.jsx` usa `alt=""` fixo, adequado enquanto os ícones forem decorativos.
- O `QueryClient` invalida o cache **inteiro** a cada gravação: simples e seguro, mas refaz todas as consultas ativas (DIV-03).
- O `openForm` guarda a origem em `state.voltar` do roteador; depende de `BrowserRouter` sem `basename` (QUAL-10).
- `public/alertas.svg` continua sem uso; `@types/react*` instalados sem uso (DIV-04).
- Sem tratamento específico para `429` além da mensagem, nem fila de reenvio offline.

---

## 12. Resumo priorizado (sem contar a lógica de negócios do backend)

**Antes de integrar com o backend real**

1. Backend: routers e services (BACK-01), corrigir `ProdutoCreate.projeto_id` (BACK-02) e o `numero` obrigatório (BACK-03).
2. Travar mocks em produção (QUAL-03).
3. Expor `Content-Disposition` no CORS e decidir sobre a reserva local da planilha.
4. Ligar `npm test`, `lint`, `build` e `validar-backend` a um CI (QUAL-04).

**Funcionalidade**

6. Confirmar as regras de exclusão com o backend (D5) e criar listagens próprias de etapa e de dedução.
7. Tela de Auditoria (BACK-07) e detalhe de financiador, ou remover as promessas do menu.
8. Backend: router de limiares (BACK-12) e consumo/saldo/semáforo (BACK-04) para ligar barras, gauge e KPIs. Lista completa em `docs/TODO.md`, seção 2.
9. Reimplementar a autenticação (`AUTH-*`) **antes de qualquer publicação**.

**Qualidade**

10. Teste ponta a ponta (QUAL-11) e cobertura dos testes.
11. Sidebar responsiva (A11Y-01), `role="tab"` nas abas e contraste (A11Y-02, A11Y-03).
12. Escolher a hospedagem, confirmar o redirect em produção e configurar monitoramento de erros (QUAL-06, QUAL-07).
13. Prettier e mais regras de lint, incluindo acessibilidade (QUAL-05).

---

## Apêndice: arquivos centrais citados

`src/App.jsx`, `src/config/recursos.js`, `src/api/client.js`, `src/api/servicos.js`, `src/api/mock/handler.js`, `src/api/mock/fixtures.js`, `src/context/UiContext.jsx`, `src/hooks/useDados.js`, `src/forms/formSpecs.js`, `src/forms/validacao.js`, `src/forms/rotas.js`, `src/pages/PaginaFormulario.jsx`, `src/pages/*.jsx`, `src/components/DialogoConfirmacao.jsx`, `public/_redirects`, `public/.htaccess`, `vercel.json`, `deploy/nginx.conf.example`, `scripts/gerar-contrato.mjs`, `scripts/validar-backend.mjs`, `docs/CONTRATO_API.md`, `.env.example`, `README.md`, `ESTRUTURA.md`.
