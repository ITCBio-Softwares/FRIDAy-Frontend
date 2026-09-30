# TO-DO: funcionalidades a adicionar ou modificar

Lista viva do que falta no front (e do que ele espera do backend), com dependências. Complementa o [`DIAGNOSTICO.md`](./DIAGNOSTICO.md) (fotografia do estado atual) e o [`VALIDACAO_BACKEND.md`](./VALIDACAO_BACKEND.md) (o que o backend precisa ajustar).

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
| AUTH-13 | Atualizar `README.md`, `ESTRUTURA.md`, `DIAGNOSTICO.md` (seção 3), `VALIDACAO_BACKEND.md` e `scripts/gerar-contrato.mjs` | Dívida | P1 | AUTH-06 | docs | A fazer |

**Enquanto AUTH-01..06 não existirem:** não publicar o front nem expor a API fora de rede interna (README, item 7).

---

## 2. Dependências do backend (bloqueiam ou refinam o front)

Detalhes e justificativas em [`VALIDACAO_BACKEND.md`](./VALIDACAO_BACKEND.md). Nada disto é alterado por este repositório.

| ID | Item | Tipo | Prio. | Depende de | Impacto no front | Status |
|---|---|---|---|---|---|---|
| BACK-01 | Routers e services das entidades (`financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios`, `limiares`) e confirmação dos caminhos e do verbo de edição (`PATCH`) | Backend | P0 | `BACK` | Hoje os caminhos são suposições em `src/api/servicos.js`; sem eles o app só roda com mocks | A fazer |
| BACK-02 | Tirar `projeto_id` de `ProdutoBase`/`ProdutoCreate` (o modelo e o DBML ligam o produto à **meta**) | Backend | P0 | `BACK` | Criar produto falha até corrigir; o front não envia `projeto_id` | A fazer |
| BACK-03 | `numero` opcional em `MetaCreate` e `EtapaCreate` (o serviço numera sozinho) | Backend | P1 | `BACK` | O formulário mostra "Número" e o 422 aparece nele; depois pode-se esconder o campo (FE-12) | A fazer |
| BACK-04 | Expor consumo (%), saldo, executado e semáforo por rubrica (schema ou endpoint de resumo) | Backend | P1 | `BACK` | Barras de consumo, gauge, semáforo e KPIs do projeto hoje mostram "—" | A fazer |
| BACK-05 | `dashboard_schema.py` e `GET /dashboard`; `GET /alertas` (com `entidade`/`entidade_id`) | Backend | P1 | `BACK` | O front aceita o formato proposto em `PADROES_DE_PROJETO.md`; confirmar nomes | A fazer |
| BACK-06 | CORS: `expose_headers=["Content-Disposition"]` | Backend | P2 | `BACK` | Nome do CSV baixado | A fazer |
| BACK-07 | Exportação de usuários (`GET /usuarios/exportar`) e trilha de auditoria (`GET` de `logs_auditoria` com filtros usuário/entidade/ação/período) | Backend | P1 | `BACK` | Habilita FE-04 e a exportação por API (hoje há reserva local) | A fazer |
| BACK-08 | Filtro `?ativo=` nas listagens (soft delete) e paginação padronizada (`items/total/page/size/pages`) | Backend | P2 | `BACK` | O front mostra tudo que vier; hoje junta todas as páginas | A fazer |
| BACK-09 | **Escopos (abas do Dashboard) no banco:** tabela `escopos` (`id`, `nome`, `descricao`, `ativo`), `GET/POST /escopos` e `GET/PATCH/DELETE /escopos/{id}`, `escopo_id` opcional em `projetos` (FK com `ON DELETE SET NULL`) e `GET /dashboard?escopo_id=`. O front só **lê** os escopos (estáticos: sem criar, editar ou excluir pela tela); se forem fixos no banco, bastam `GET /escopos` e `escopo_id` no projeto | Backend | P2 | `DEC` (D4) | `src/api/servicos.js`, `src/forms/formSpecs.js` (`projeto.escopoId`), `Dashboard.jsx` | A fazer |
| BACK-10 | Alinhar `MAPA_DE_TELAS_E_PROTOTIPOS.md` com os schemas (campos que só o mapa cita) | Dívida | P2 | `DEC` (D3) | Define se aditivos, CNPJ, favorecido etc. entram | A fazer |
| BACK-11 | Rodar `npm run validar-backend` no CI do backend ou do front sempre que `schemas/` mudar | Dívida | P2 | QUAL-04 | Evita divergência silenciosa | A fazer |

---

## 3. Funcionalidades do front a adicionar ou modificar

| ID | Item | Tipo | Prio. | Depende de | Onde | Status |
|---|---|---|---|---|---|---|
| FE-01 | ~~Botões de editar meta e etapa e edição de dedução~~ (feito: ✎ na árvore do planejamento e deduções dentro de cada rubrica). **Resta:** listagem/extrato de deduções por competência e rubrica e listagem de etapas | Nova | P2 | BACK-01 | `src/pages/ProjetoDetalhe.jsx` | Em andamento |
| FE-02 | Exclusão: **feito no front** (botão Excluir com diálogo em todas as telas de edição, menos usuário). **Resta:** confirmar as regras no backend (travas, cascatas, soft delete `ativo`) e ajustar o mock e as mensagens | Modif. | P1 | BACK-01, `DEC` (D5) | `src/pages/PaginaFormulario.jsx`, `src/api/mock/handler.js` | Em andamento |
| FE-03 | **Detalhe do financiador.** O cartão já mostra número de projetos, total orçado e o atalho "Ver projetos" (listagem filtrada); falta, se quiserem, uma tela própria (contatos, histórico de convênios) ou aceitar o cartão como suficiente | Nova | P3 | BACK-01, `DEC` | `src/pages/Financiadores.jsx` | A fazer |
| FE-04 | **Tela de Auditoria** (`/usuarios`, seção 2 do mapa de telas): filtros, tabela, exportar | Nova | P1 | BACK-07 | `src/pages/Usuarios.jsx` ou rota nova | Bloqueado |
| FE-05 | **Central de alertas** (`/alertas`, Tela 8): filtros por projeto/nível/categoria/período | Nova | P2 | BACK-05 | página nova | A fazer |
| FE-06 | **Relatórios e carga Excel** (Tela 6): importar planilha, pré-visualizar, exportar relatórios | Nova | P2 | `BACK` (módulo 7), `DEC` | página nova | A fazer |
| FE-07 | Ligar consumo, saldo e semáforo quando o backend expuser (barras, gauge de orçamento e de cronograma, KPIs) | Modif. | P1 | BACK-04 | `Projetos.jsx`, `ProjetoDetalhe.jsx`, `Dashboard.jsx` | Bloqueado |
| FE-08 | Dashboard: ranking dos 5 maiores consumos, barras por rubrica, filtro de projeto e de período na curva S (mapa de telas, Tela 2) | Nova | P2 | BACK-05 | `src/pages/Dashboard.jsx` | A fazer |
| FE-09 | **Gantt (página escondida por enquanto):** reativar com `VITE_RECURSO_GANTT=true` quando for liberada. Antes: planejado x realizado, marcador "hoje", modo de visualização (mês/semana), tarefas com ids seguros e teste do gráfico (o jsdom não desenha o SVG) | Modif. | P2 | `DEC` (quando liberar) | `src/config/recursos.js`, `src/components/GanttChart.jsx`, `Cronograma.jsx` | Bloqueado |
| FE-10 | Confirmar antes de perder um formulário ao **sair pela barra lateral ou pelo botão voltar** (hoje só cobre Cancelar e fechar a aba; exige trocar `BrowserRouter` por um roteador de dados para usar `useBlocker`) | Modif. | P3 | — | `src/App.jsx`, `src/pages/PaginaFormulario.jsx` | A fazer |
| FE-11 | Formulários: selects em cascata (natureza depende da categoria; etapa filtrada pela meta), máscara de moeda, datas dentro do período do projeto | Modif. | P2 | — | `src/forms/formSpecs.js`, `src/pages/PaginaFormulario.jsx`, `src/components/CampoFormulario.jsx` | A fazer |
| FE-12 | Esconder "Número" de meta/etapa e deixar o backend numerar | Modif. | P3 | BACK-03 | `src/forms/formSpecs.js` | Bloqueado |
| FE-13 | Múltiplo status do projeto com chips em vez de `<select multiple>`; foco inicial no primeiro campo do formulário | Modif. | P3 | — | `src/components/CampoFormulario.jsx` | A fazer |
| FE-14 | Paginação e busca no servidor nas listas que crescerem; filtro `ativo` | Modif. | P2 | BACK-08 | `src/api/servicos.js`, telas | A fazer |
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
| DIV-01 | Separar provedor e hook do `UiContext` (aviso de lint do fast refresh) | Dívida | P3 | — | `src/context/UiContext.jsx` | A fazer |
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
| D2 | Métodos de edição: `PATCH` para tudo (como o front usa hoje) ou `PUT` em algumas entidades? | backend | BACK-01, `servicos.js` |
| D3 | Qual documento prevalece quando `MAPA_DE_TELAS_E_PROTOTIPOS.md` e os schemas divergem (aditivos, CNPJ, favorecido, datas da meta, status do produto...)? | equipe | BACK-10, FE-01, FE-06 |
| D4 | Confirmar o modelo de escopos proposto (tabela própria + `escopo_id` no projeto) ou usar outro (ex.: enum fixo, tag)? | negócio + backend | BACK-09, Dashboard |
| D5 | Exclusão é física ou só `ativo = false`? Quais travas (mapa de telas: sem execução financeira, sem pagamentos)? | negócio + backend | FE-02 |
| D6 | Manter a reserva local do CSV de usuários quando o endpoint existir? | equipe | FE-16 |
| D7 | Onde será hospedado (define fallback de SPA, CSP, monitoramento e fontes)? | infraestrutura | QUAL-06, QUAL-07, DIV-05 |
| D8 | Regras em que o front é mais rígido que o schema: `valor_orcado`, `categoria`, `valor_previsto`, `status_financeiro`, `meta_id` — manter ou seguir o schema? (lista no `npm run validar-backend`) | negócio | `formSpecs.js` |
| D9 | Tamanho mínimo da senha: 6 (schema) ou 8 (mapa de telas)? | backend | `formSpecs.js`, AUTH-10 |

---

## Histórico

- 29/09/2026: revisão geral dos `.md` (DIAGNOSTICO reescrito como 3ª edição; QUAL-02 unificado em QUAL-11; FE-03 reduzido; referências ao `FormModal` removidas).
- 29/09/2026: Gantt escondido por chave de recurso (FE-09 reescrito); redirect de rotas para as hospedagens (QUAL-06 parcial); 150 testes automatizados (QUAL-01 parcial); tabela e formulários com roles corretos (A11Y-02 parcial).
- 29/09/2026: busca e carrossel novos em Financiadores; abas de escopo do Dashboard passam a vir de um cadastro no banco (`/escopos`, proposta: BACK-09 reescrito, D4 reformulada); confirmação (diálogo) nas trocas de status de produtos e usuários.
- 29/09/2026: formulários viraram telas com rota própria (/{recurso}/novo, /{recurso}/:id/editar), com excluir; filtro por financiador visível na listagem de projetos; editar meta, etapa e dedução a partir do projeto (FE-01/FE-02 parciais, FE-10 e FE-13 reescritos).
- 29/09/2026: criação. Autenticação por token retirada do front; itens levantados a partir do `DIAGNOSTICO.md` e da validação contra o backend.
