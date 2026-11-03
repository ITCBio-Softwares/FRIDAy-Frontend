# CLAUDE.md — SIGPRO Frontend (FRIDAy)

Contexto para uma nova sessão. Detalhes por pasta em `docs/ESTRUTURA.md`; campos enviados ao backend em `docs/CONTRATO_API.md` (gerado, não edite).

## O que é
Front-end do FRIDAy: gestão física e financeira de convênios/TEDs de pesquisa. React 19 + Vite 8 + React Router 7 + Tailwind 4 + TanStack Query 5 + Recharts; testes com Vitest + Testing Library + jsdom; lint com oxlint. Idioma do código, dos textos e da documentação: **português** (identificadores de domínio em português, como no backend).

Repositório irmão (**somente leitura, nunca alterar**): `SIGPRO---Backend` (FastAPI + SQLAlchemy + Pydantic v2; caminho local em `CLAUDE.local.md`). O front segue os schemas e o `docs/diagrams/schema.dbml` dele.

## Comandos
```
npm run dev              # http://localhost:3000 (host 127.0.0.1, porta fixa: falha se estiver ocupada)
npm run dev:mock         # igual ao dev, mas com a base de demonstração (src/api/mock/fixturesDemo.js, VITE_MOCK_DADOS=demo), sem backend: usa .env.mock
npm test                 # testes (Vitest, com o backend falso)
npm run lint             # oxlint (0 avisos hoje)
npm run build            # falha com VITE_USE_MOCKS=true (salvo VITE_PERMITIR_MOCKS_EM_PRODUCAO=true)
npm run contrato         # regenera docs/CONTRATO_API.md a partir de src/forms/formSpecs.js
npm run test:integracao  # fluxos de escrita contra o Backend REAL (sem mock; INTEGRACAO_API_URL, padrão :8080). Grava no banco: só em dev, nunca com .env.prod
npm run validar-backend  # confere formulários x schemas do backend (0 erros hoje)
```
Backend para teste real: `uv run alembic upgrade head` e `uv run uvicorn src.main:app --reload --port 8080`; no front `.env`: `VITE_USE_MOCKS=false`, `VITE_API_URL=http://localhost:8080`. Variáveis em `.env` (versionado; ajustes só da sua máquina em `.env.local`; mocks, caso snake/camel, `VITE_RECURSO_GANTT`, `VITE_RECURSO_LIMIARES`).

## Arquitetura (página → hook → serviço → cliente)
- `src/api/client.js`: fetch, converte camelCase⇄snake_case, datas `DD/MM/AAAA`→ISO, `ApiError` (com `campos` do 422), desvia para `api/mock/` com `VITE_USE_MOCKS=true`.
- `src/api/servicos.js`: **único** lugar com URLs; só compõe os módulos `colecoes.js` (paginação `skip`/`limit`, `soAtivos`, `crud`), `listagens.js`, `cronograma.js`, `dashboard.js`.
- `src/hooks/useDados.js`: um hook por dado (React Query); gravar invalida só os recursos afetados (`AFETA` em `api/chaves.js`); as junções reaproveitam as listas já baixadas (`colecaoCrua`) e o que o backend filtra vai no servidor (`?projeto_id=`).
- `src/forms/formSpecs.js`: 10 formulários declarativos (financiador, conta, projeto, limiar, rubrica, dedução, meta, etapa, produto, usuário); `validacao.js` valida e monta o payload; `PaginaFormulario.jsx` gera as telas `/{recurso}/novo` e `/{recurso}/:id/editar` (rotas geradas em `App.jsx`).
- `src/pages/` (telas; `projeto/` e `dashboard/` guardam os componentes de cada aba/bloco), `src/components/`, `src/context/` (`UiContext.jsx` = provedor; `useUi.js` = hook), `src/data/enums.js` (enums como `{valor, rotulo}`) e `src/data/formatadores.js` (formatadores, rótulos, cores), `src/config/recursos.js` (flags de telas escondidas).
- `src/api/mock/`: backend falso que imita os routers/services lidos do backend (PUT, `skip`/`limit`, inativação, travas 409, duplicado 400). Estado volta ao das fixtures em cada teste.

## Contrato com o backend (commit lido: `d6d4963`)
- Edição é **`PUT`** (corpo parcial). Listas são **arrays** com `?skip=&limit=` (máx. 500). Erros: `422` por campo, `400` duplicado, `409` trava, `404`.
- Excluir **inativa** (`ativo=false`) projeto, financiador, rubrica, dedução, produto, meta e etapa (o front esconde inativos); usuário vira `INATIVO`. Financiador só sai se nenhum projeto (nem inativo) o referenciar: o front mostra a recusa num alerta (`DialogoAviso`).
- Projeto tem `instituicao` (`ITCBIO` ou `UFPE`): **são as abas do Dashboard** (não existem mais "escopos"). Produto exige `projeto_id`; meta/etapa são opcionais. Senha de usuário: 8+, maiúscula, minúscula, número. Financiador tem `logo_url`.
- **`GET /dashboard` existe** (o front o usa e mantém `api/dashboard.js` só de reserva). **Não existem no backend:** painel de risco pronto (fica no front, decidido), `GET /usuarios/exportar` (CSV gerado no front), perfis/permissões de usuário. `/limiares` (escopo polimórfico: `nome`, `valor`, `carater`, `escopo`, `escopoId`, `cor`) só se **grava** em lote e só para o projeto inteiro: `PUT /limiares/projeto/{id}/sincronizar` (sem `POST`/`PUT`/`DELETE` soltos); os limiares de rubrica, meta, etapa e produto são só leitura no front. O atalho no hub `/novo` continua opcional por `VITE_RECURSO_LIMIARES`.
- **Rubrica:** criar ou mudar o `valor_orcado` faz o backend gerar e recalcular as fatias por etapa; o front só redistribui quando as etapas do projeto mudam.
- Todas as rotas de negócio exigem token (ver `docs/LOGIN.md`). O teste de integração entra com `admin@sigpro.org` (ou `INTEGRACAO_EMAIL` e `INTEGRACAO_SENHA`).
- **Responsáveis, tema e validade do token já estão no backend** (`docs/CONFIGURACOES.md`): `/responsaveis` (cadastro global, N–N com etapas por `responsaveis_ids`, `coordenador_id` no projeto), `GET`/`PUT /configuracoes/sistema` (`token_validade_horas`, 1 a 168) e `GET`/`PUT /usuarios/me/preferencias` (`tema`). O front usa só essas rotas, sem guardar nada no navegador além de uma cópia do tema para a tela de login.
- `numero` de meta/etapa ainda é obrigatório no schema: o front sugere o próximo (`proximoNumero`).
- **Financeiro (já no backend):** contas, etapas financeiras (gravadas só por `POST /etapas-financeiro/sincronizar`; `POST`/`PUT`/`DELETE` de uma etapa dão 405; `encerrar`, `reabrir` sempre em cascata e sem corpo), fatias (`/rubricas-etapa`, sem `DELETE`), deduções ligadas à fatia com `itens`, saldo negativo permitido e `dados-financeiros`. **Rotas pedidas ao backend** (`docs/ROTAS.md`): dividir a rubrica por etapas ao sincronizar as etapas do projeto (ao criar ou editar a rubrica o backend já divide), filtros de dedução por conta/etapa/projeto, validações do encerrar (soma, ordem, `saldo_final`, repasse negativo), resumo da etapa e prévia da divisão. `devolver-saldo-negativo` **não vai existir** (removido do front).

## Decisões já tomadas (não reabrir sem pedir)
- Branch `auth-login`: a primeira tela é o **login** e nenhuma rota abre sem sessão (`ExigeLogin`, `AuthContext`), com menu do usuário, "Editar informações", "Esqueci a senha", `/redefinir-senha` e `/primeiro-acesso`. Usa as rotas reais do Backend (`POST /login`, `GET /usuarios/me`, `/auth/...`; ver `docs/LOGIN.md`): o token vai em toda chamada e um 401 derruba a sessão. O mock imita essas rotas só para a suíte de testes.
- Gantt escondido (`VITE_RECURSO_GANTT`). Cálculos do dashboard e o CSV ficam no front. Pendências 3, 5 e 7 do backend aceitas.
- Visual: fontes **Manrope** (texto), **Nunito Sans** (títulos, classe `font-serif`) e **IBM Plex Mono** (`font-mono`), todas locais, em WOFF2, em `src/assets/fonts` (nada de Google Fonts); logo em `src/assets/logo/`; todos os ícones (PNG e SVG) em `src/assets/icons/`, por nome em `components/icones.js`; só os PNG servem de máscara no `IconeColorido`.
- Caráter de limiar `PAGAMENTO` (enum do backend): **ignorar até segunda ordem**; fora do escopo atual.
- Escopo do MVP: financiadores, projetos, rubricas, deduções, metas, etapas, produtos, usuários.

## Convenções
- **Commits:** Conventional Commits **em inglês**, vários commits por escopo (nunca um gigante), **sem push** a menos que peçam. Antes de commitar: `npm test` e `npm run lint`.
- Testes agrupados por tema em `src/testes/<tema>/`; um arquivo por assunto, até ~350 linhas; telas testadas por papel/nome acessível (Testing Library). Rodar tudo após qualquer mudança de contrato, e `npm run contrato` + `npm run validar-backend` se mexer em `formSpecs.js`.
- Acessibilidade: diálogos com `role` e foco preso (`useModalAcessivel`), tabelas e buscas com roles certos, `aria-label` nos botões de ícone.
- Documentação em português; o que mudou de contrato vai para `docs/ESTRUTURA.md`.

## Armadilhas do ambiente (Windows + PowerShell 5.1)
- Git pode não estar no PATH (comum em instalação só via GitHub Desktop): o comando para colocá-lo no `$env:Path` nesta sessão está em `CLAUDE.local.md` (caminho e versão do GitHub Desktop variam por máquina). Avisos de CRLF são normais.
- Em strings do PowerShell, **crases e `${...}` são interpretados** (`` `v `` e `` `f `` viram caracteres de controle; `${x}` some). Para editar código com template literals, prefira a ferramenta Edit ou here-strings **entre aspas simples**, e leia/grave arquivos com `UTF8Encoding($false)`. Não use a função/alias `R` (colide com `Invoke-History`).
- `Get-Content` sem `-Encoding UTF8` mostra acentos quebrados mesmo com o arquivo correto.
- Servidor de dev iniciado em segundo plano precisa ser encerrado (porta 3000 fixa).

## Pendências abertas
Consumo/saldo/semáforo (BACK-04); rodar o **roteiro de aceite** contra o backend de verdade, ainda não feito; tela de Auditoria (`GET /logs` existe); produtos sem meta não aparecem na árvore do Planejamento Físico; testes E2E (Playwright) e CI no GitHub (`.github/workflows/ci.yml`, ainda não executado no GitHub).
