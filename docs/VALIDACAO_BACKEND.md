# Validação do front contra o repositório do backend

Última revisão: 01/10/2026. Backend lido: `SIGPRO---Backend` (branch `main`, commit `8185786`), **somente leitura, nada foi alterado lá**.

## Como foi feito, e o que isto NÃO é

- **Leitura estática** do código do backend: `src/routers/*`, `src/services/*`, `src/repositories/*`, `src/schemas/*`, `src/models/*`, `src/main.py`, `src/core/*` e os `.md` de `docs/files/`. O backend **não foi executado** e não há requisições reais entre os dois: o contrato conferido é o do código, não o de uma API rodando.
- Para repetir a conferência: `npm run validar-backend` (lê a pasta vizinha `../SIGPRO---Backend`, ou `BACKEND_PATH`). Compara enums, campos, obrigatoriedade e limites de cada formulário com os schemas Pydantic. Resultado atual: **0 erros no front**, 6 avisos deliberados, 2 problemas no backend.
- O job `contrato-backend` do CI roda o mesmo validador, sem bloquear o merge.
- Os contratos também são protegidos por testes (`npm test`: `src/forms/*.test.js`, `src/api/*.test.js`).

## O que o backend entregou desde a revisão anterior (`a02068e` → `8185786`)

| Item | Estado agora |
|---|---|
| Routers e services | **Existem** para usuários, financiadores, projetos, rubricas, deduções, metas, etapas, produtos, alertas e logs (`src/routers/`, `src/services/`, `src/repositories/`). Antes só havia modelos e schemas. |
| Verbo de edição | **`PUT`** (corpo parcial: os `*Update` têm todos os campos opcionais). O front usava `PATCH`. |
| Listas | **Arrays** com `?skip=&limit=` (padrão 100, máximo 500; alertas: padrão 50, máximo 200). Sem `fastapi-pagination`. |
| Produto | `projeto_id` agora existe no modelo e é obrigatório; `meta_id` e `etapa_id` são opcionais. O problema do `ProdutoCreate` foi resolvido, mas na direção contrária da que o front assumia. |
| Projeto | Novo campo `instituicao` (`ITCBIO` ou `UFRPE`, padrão `ITCBIO`). Os 4 limiares padrão são criados junto com o projeto. |
| Financiador | Novo campo `logo_url`; `site` e `logo_url` são validados como `http(s)`. Rota `PATCH /financiadores/{id}/logo`. |
| Usuário | Senha com **no mínimo 8 caracteres, 1 maiúscula, 1 minúscula e 1 número** (antes: 6). `DELETE` inativa a conta. |
| Exclusão | `DELETE` **inativa** (`ativo = false`) projetos, financiadores, rubricas, deduções e produtos; **exclui de verdade** metas, etapas e alertas. Travas com `409`: financiador com projetos, projeto e rubrica com deduções, meta com produto concluído ou entregue. |
| Duplicados | `400` com a mensagem em `detail` (nome de financiador, nome e apelido de projeto, nome de rubrica no projeto, e-mail de usuário). |
| Alertas | `GET /alertas` (com filtros) e `POST/DELETE /alertas/{id}/leitura?usuario_id=`. |
| Auditoria | `GET /logs` (filtros usuário, entidade, ação) e um decorator `registrar_log` em `src/utils/`. |

## O que mudou no front por isso

| Tema | Mudança |
|---|---|
| Edição | `PATCH` → `PUT` em todos os recursos (incluindo as trocas de status de produto e usuário). |
| Listas | `skip`/`limit` em páginas de 100, até vir uma página incompleta. |
| Exclusão | Projetos, financiadores e produtos com `ativo = false` somem das telas (o front filtra). Reativar um deles só é possível pelo formulário, se a URL for aberta à mão. |
| Escopos do Dashboard | **Removidos.** As abas são a `instituicao` do projeto (`ITCBIO` e `UFRPE`, mais "Todos"). Saíram `/escopos`, `escopo_id` e o formulário de escopo. |
| Dashboard | `GET /dashboard` não existe: o front **calcula** orçado, executado, saldo, distribuição por financiador e evolução do executado com as listas (e passa a usar a rota quando ela existir, com `?instituicao=`). A execução trimestral fica vazia. |
| Produto | Formulário com **Projeto obrigatório**; Meta e Etapa opcionais, e filtradas pelo que foi escolhido acima. A lista de produtos usa o `projeto_id` do próprio produto. |
| Meta e etapa | O schema ainda exige `numero`; o front calcula o próximo (máximo + 1 no projeto ou na meta) quando o campo vem vazio. |
| Usuário | Senha com a regra nova, validada no formulário. |
| Financiador | Campo "Logo (URL da imagem)"; o cartão mostra a logo (ou as iniciais, se a URL falhar). |
| Limiares | O router **não existe**: os formulários e os botões "+ limiar" e editar ficam escondidos (`VITE_RECURSO_LIMIARES=true` reativa). A tela do projeto continua listando os 4 limiares vindos de `GET /projetos/{id}`. |

## Pendências do backend (em ordem de urgência para o MVP)

1. **Router de limiares** (`/limiares`: `GET/POST` e `GET/PUT/DELETE /{id}`). Sem ele não dá para criar nem ajustar alertas pela tela. Os schemas e o repositório já existem.
2. **Números calculados** (consumo %, saldo, executado e semáforo por rubrica e por projeto) em `RubricaResponse` e `ProjetoResponse`. Sem eles, barras, gauge e KPIs do projeto mostram "—". Fórmulas em `docs/files/ESPECIFICACAO_REGRAS_DE_SERVICO.md` (seção 3).
3. **`MetaCreate.numero` e `EtapaCreate.numero` opcionais**, com numeração no serviço (já descrita na especificação). Hoje o front contorna com um `GET` extra a cada criação, que pode colidir se duas pessoas criarem ao mesmo tempo.
4. **`GET /dashboard`** (KPIs, distribuição por financiador, execução trimestral e curva S). Formato que o front aceita: ver `adaptarDashboard` em `src/api/servicos.js`, com `?instituicao=`.
5. **Inativação coerente.** (a) O financiador só pode ser excluído se **nenhum** projeto o referenciar, e os projetos "excluídos" continuam referenciando: o financiador fica preso para sempre. (b) `nome` e `apelido` de projeto são únicos **inclusive entre os inativos**: não dá para recriar um projeto excluído com o mesmo nome. (c) `GET /projetos`, `/financiadores`, `/produtos` e `/usuarios` devolvem inativos por padrão (rubricas e deduções, não): sugiro `apenas_ativos=true` como padrão, ou o parâmetro em `/produtos`.
6. **CORS:** `expose_headers=["Content-Disposition"]` (nome do arquivo baixado) e `GET /usuarios/exportar` (hoje o front gera o CSV sozinho).
7. **Autenticação** (`POST /auth/login`, `GET /auth/me`, dependência nas rotas). Sem ela a API fica aberta: só mostrar em rede local ou restrita. As rotas de leitura de alertas pedem `usuario_id` na URL, e por isso o "lido" ainda é guardado no navegador.
8. **Mensagens e códigos:** duplicados respondem `400` (o front mostra a mensagem do mesmo jeito; `409` seria mais exato). `PUT` parcial com `null` em campo obrigatório deve responder `422`.
9. **Documentação:** `ARQUITETURA_E_TECNOLOGIAS.md` cita `passlib`/`python-jose` (o código usa `bcrypt` e `PyJWT`); `MAPA_DE_TELAS_E_PROTOTIPOS.md` cita campos que os schemas não têm (código/sigla e objeto do projeto, CNPJ e tipo do financiador, termos aditivos, favorecido da dedução, datas da meta, parecer do produto, e nomes de status diferentes). O front seguiu **schemas e DBML**.

## Diferenças deliberadas (avisos do validador)

O front é **mais rígido** que o schema nestes campos, por decisão de negócio dos documentos: `valor_orcado` do projeto, `categoria` e `valor_previsto` da rubrica, `status_financeiro` da dedução. O caso inverso é `numero` de meta e etapa (pendência 3). O padrão de `status_financeiro` também diverge entre o schema (`PAGO`) e o DBML (`A_PAGAR`); o front não assume padrão.

## Como conferir com o backend rodando

1. No backend: `uv sync`, `uv run alembic upgrade head`, opcionalmente o seed (`uv run python -m src.scripts.seed_inicial`) e `uv run uvicorn src.main:app --reload --port 8080`. O CORS do `.env.example` dele já libera `localhost:3000`, `5173` e `8080`.
2. No front, em `.env`: `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:8080`; depois `npm run dev` (abre em `http://localhost:3000`).
3. Roteiro de aceite (marque cada item):
   - [ ] Criar **financiador** (com e sem logo); aparece na lista e na busca.
   - [ ] Criar **projeto** (escolhendo a instituição) com esse financiador; aparece na lista, no filtro por financiador e na aba da instituição no Dashboard.
   - [ ] Abrir o projeto: mostra financiador, instituição e os 4 limiares padrão.
   - [ ] Criar **rubrica** e **dedução**; o saldo a alocar do projeto bate com a fórmula.
   - [ ] Criar **meta** (o número é sugerido), **etapa** e **produto** (com projeto, sem meta, e com meta).
   - [ ] **Editar** um registro de cada recurso (o formulário abre preenchido; campos travados não mudam). A edição é `PUT`.
   - [ ] Provocar um **422** (nome de 1 letra; senha de usuário sem maiúscula) e um **400** (nome de financiador repetido): a mensagem aparece na tela.
   - [ ] **Excluir** um financiador com projeto e um projeto com dedução: recusa com mensagem (`409`). Excluir um projeto sem dedução: some das listas.
   - [ ] Trocar o **status** de um produto e de um usuário (center peek, depois confirmação).
   - [ ] F5 numa rota interna (ex.: `/projetos`): carrega sem 404.

## O que continua pendente no front

- Tela de **Auditoria** (agora há `GET /logs`) e **marcar alerta como lido no servidor** (aguarda autenticação para saber o `usuario_id`). Ver `docs/TODO.md`.
- Produtos **sem meta** (só do projeto) ainda não aparecem na árvore de metas e etapas da aba Planejamento Físico; aparecem na página Produtos.
- Listagens próprias de etapas e de deduções.
- Testar **contra o backend rodando**: os testes atuais usam um servidor HTTP de mentira e o backend falso (que imita os routers lidos), em jsdom, não em navegador.
