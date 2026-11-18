# Contrato de envio dos formulários (front → backend)

> Gerado por `npm run contrato` a partir de `src/forms/formSpecs.js`. Não edite à mão.
> Os nomes e limites seguem `src/schemas/*.py` e `docs/diagrams/schema.dbml` do backend; `npm run validar-backend` confere isso.

## Convenções

- Corpo em JSON com chaves em snake_case (`VITE_API_CASE=snake`, o padrão). Datas em `AAAA-MM-DD` (o backend também aceita `DD/MM/AAAA`).
- **Criação** (`POST /recurso`): campos opcionais vazios são **omitidos**.
- **Edição** (`PUT /recurso/{id}`): os `*Update` do backend são parciais (todos os campos opcionais), então só vão os campos editáveis; campos opcionais apagados vão como `null`; campos "travado" **não são enviados**.
- **Exclusão** (`DELETE /recurso/{id}`, resposta `204`): o front pede confirmação e mostra a mensagem do backend se ele recusar (`409` com `{ "detail": "texto" }`). No backend, projetos, financiadores, rubricas, deduções e produtos são **inativados** (`ativo = false`); metas e etapas são excluídas de verdade; usuários passam a `INATIVO`. Travas: financiador com projetos; projeto e rubrica com deduções; meta com produto concluído ou entregue.
- Para editar, o front carrega o registro com `GET /recurso/{id}`.
- Alterações rápidas também são `PUT`: `produtos` → `{ status }` ou `{ prioridade }`; `usuarios` → `{ status: "ATIVO" | "INATIVO" }`.
- Erro de validação: `422` com `{ "detail": [{ "loc": ["body", "campo"], "msg": "texto" }] }`. A mensagem aparece sob o campo do formulário. Outros erros (`400` de duplicado, `404`, `409`): `{ "detail": "texto" }`.
- Listas: arrays paginados por `?skip=N&limit=100` (máximo 500); o front pede páginas de 100 até vir uma incompleta. Projetos, financiadores e produtos inativos são escondidos no próprio front.
- Respostas: datas `DD/MM/AAAA` e `Decimal` como texto são aceitos; o front converte.
- O front valida obrigatoriedade, formato e limites, mas **o backend deve revalidar tudo**.
- Após criar/editar, a resposta deve ser o registro completo (qualquer 2xx serve; o front recarrega as listas).

## Financiador (`financiador`)

`POST /financiadores` · `GET /financiadores/{id}` · `PUT /financiadores/{id}` · `DELETE /financiadores/{id}`
Telas do front: `/financiadores/novo` e `/financiadores/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 2 caracteres, ≤ 150 caracteres | editável |  |
| `sigla` | string | não | ≤ 50 caracteres | editável |  |
| `site` | string (URL http/https) | não | ≤ 255 caracteres | editável |  |
| `logo_url` | string (URL http/https) | não | ≤ 500 caracteres | editável |  |
| `descricao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Conta (`conta`)

`POST /contas` · `GET /contas/{id}` · `PUT /contas/{id}` · `DELETE /contas/{id}`
Telas do front: `/contas/novo` e `/contas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 2 caracteres, ≤ 200 caracteres | editável |  |
| `financiador_id` | string (id) | sim |  | editável | id de `financiadores` |
| `banco` | string | não | ≤ 100 caracteres | editável |  |
| `conta` | string | não | ≤ 30 caracteres | editável |  |
| `agencia` | string | não | ≤ 20 caracteres | editável |  |
| `observacao` | string | não | ≤ 255 caracteres | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Projeto (`projeto`)

`POST /projetos` · `GET /projetos/{id}` · `PUT /projetos/{id}` · `DELETE /projetos/{id}`
Telas do front: `/projetos/novo` e `/projetos/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `apelido` | string | não | ≤ 50 caracteres | editável |  |
| `coordenador_id` | string (id) | não |  | editável | id de `responsaveis` |
| `financiador_id` | string (id) | não |  | editável | id de `financiadores` |
| `conta_id` | string (id) | não |  | editável | id de `contas` |
| `instituicao` | string (enum) | sim |  | editável | `ITCBIO`, `UFPE` |
| `data_inicio` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_fim` | string `AAAA-MM-DD` | não |  | editável |  |
| `valor_orcado` | number | não | ≥ 0 | editável |  |
| `status` | array de string (enum) | não |  | editável | `EM_PROCESSO`, `EM_EXECUCAO`, `APOSTILAMENTO`, `FINALIZADO`, `PRESTACAO_CONTAS_PARCIAL`, `PRESTACAO_CONTAS_FINAL`, `PENDENTE`, `EM_TERMO_ADITIVO` |
| `link_pasta` | string (URL http/https) | não |  | editável |  |
| `descricao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |
| `etapas_financeiro` | undefined | não |  | só do front (não enviado) |  |
| `novos_limiares` | undefined | não |  | só do front (não enviado) |  |

## Limiar de Alerta (`limiar`)

> **Não há limiares padrão:** valem só os cadastrados no banco (escopo polimórfico: projeto, rubrica, meta, etapa, produto ou dedução).

`POST /limiares` · `GET /limiares/{id}` · `PUT /limiares/{id}` · `DELETE /limiares/{id}`
Telas do front: `/limiares/novo` e `/limiares/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `carater` | string (enum) | sim |  | editável | `FINANCEIRO`, `CRONOGRAMA`, `PAGAMENTO` |
| `projeto_id` | string (id) | sim |  | travado | id de `projetos` |
| `meta_relacionada` | undefined | não (conforme o tipo) |  | só do front (não enviado) |  |
| `etapa_relacionada` | undefined | não (conforme o tipo) |  | só do front (não enviado) |  |
| `produto_relacionado` | undefined | não (conforme o tipo) |  | só do front (não enviado) |  |
| `rubrica_selecionada` | string (id) | não (conforme o tipo) |  | só do front (não enviado) | id de `rubricas` |
| `valor_dias` | integer | sim (conforme o tipo) | ≥ 1 | só do front (não enviado) |  |
| `valor_percentual` | number | sim (conforme o tipo) | ≥ 0, ≤ 100 | só do front (não enviado) |  |
| `nome` | string | sim | ≥ 2 caracteres, ≤ 200 caracteres | editável |  |
| `cor` | undefined | não |  | editável | `#488399`, `#8366C9`, `#E2735F`, `#D9A441`, `#4F7FBF`, `#7ED957`, `#C45B8A`, `#9ABAC6` |
| `ativo` | boolean | não |  | editável |  |

## Rubrica (`rubrica`)

`POST /rubricas` · `GET /rubricas/{id}` · `PUT /rubricas/{id}` · `DELETE /rubricas/{id}`
Telas do front: `/rubricas/novo` e `/rubricas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | sim |  | travado | id de `projetos` |
| `nome` | string | sim | ≥ 2 caracteres, ≤ 200 caracteres | editável |  |
| `categoria` | string (enum) | não |  | editável | `MATERIAL_PERMANENTE`, `MATERIAL_CONSUMO`, `SERVICO_TERCEIRO`, `RECURSOS_HUMANOS`, `OUTROS` |
| `natureza_despesa` | string (enum) | não |  | editável | `EQUIPAMENTO`, `INSUMOS_LABORATORIAIS`, `CONSUMIVEIS_EXPEDIENTE`, `CONSUMIVEIS_EPI`, `CONSUMIVEIS_ALIMENTICIOS`, `CONSUMIVEIS_LIMPEZA`, `REDISTRIBUICAO_CONSUMIVEIS`, `LOCACAO_VEICULAR`, `DESIGNER`, `COMUNICACAO`, `DIARIAS`, `PASSAGENS_AEREAS`, `COMBUSTIVEIS`, `ANALISES`, `JURIDICO`, `MANUTENCAO`, `MATERIAIS_GRAFICOS`, `ALIMENTACAO_CAPACITACAO`, `OUTROS`, `PAGAMENTO_BOLSAS`, `REDISTRIBUICAO_BOLSAS` |
| `conta_id` | string (id) | não |  | editável | id de `contas` |
| `data_inicio` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_conclusao` | string `AAAA-MM-DD` | não |  | editável |  |
| `valor_orcado` | number | não | ≥ 0 | editável |  |
| `divisao_etapas` | undefined | não |  | só do front (não enviado) |  |
| `gasto_anterior` | number | não | ≥ 0 | editável |  |
| `observacao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |
| `novos_limiares` | undefined | não |  | só do front (não enviado) |  |

## Lançamento (`deducao`)

`POST /deducoes` · `GET /deducoes/{id}` · `PUT /deducoes/{id}` · `DELETE /deducoes/{id}`
Telas do front: `/deducoes/novo` e `/deducoes/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `rubrica_etapa_id` | string (id) | sim |  | travado | id de `fatias` |
| `data_lancamento` | string `AAAA-MM-DD` | sim |  | editável |  |
| `itens` | undefined | não |  | editável |  |
| `situacao_financeira` | string (enum) | sim |  | editável | `A_PAGAR`, `PAGO` |
| `data_prevista_pagamento` | string `AAAA-MM-DD` | não |  | editável |  |
| `lembrar_pagamento` | boolean | não |  | editável |  |
| `situacao_envio` | string (enum) | não |  | editável | `A_RECEBER`, `RECEBIDO` |
| `situacao_nota_fiscal` | string (enum) | não |  | editável | `AGUARDANDO_NOTA_FISCAL`, `NOTA_FISCAL_OK`, `AGUARDANDO_CC`, `CARTA_CORRECAO_OK` |
| `competencia` | string `AAAA-MM` | não | ≤ 7 caracteres | editável |  |
| `nota_fiscal` | string | não | ≤ 100 caracteres | editável |  |
| `justificativa` | string | não |  | editável |  |
| `observacao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |
| `novos_limiares` | undefined | não |  | só do front (não enviado) |  |

## Meta (`meta`)

`POST /metas` · `GET /metas/{id}` · `PUT /metas/{id}` · `DELETE /metas/{id}`
Telas do front: `/metas/novo` e `/metas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | sim |  | travado | id de `projetos` |
| `numero` | integer | não | ≥ 1 | editável |  |
| `titulo` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `objetivo` | string | não |  | editável |  |
| `status` | string (enum) | não |  | editável | `A_INICIAR`, `EM_ANDAMENTO`, `CONCLUIDA`, `PENDENTE` |
| `novos_limiares` | undefined | não |  | só do front (não enviado) |  |

## Etapa (`etapa`)

`POST /etapas` · `GET /etapas/{id}` · `PUT /etapas/{id}` · `DELETE /etapas/{id}`
Telas do front: `/etapas/novo` e `/etapas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | não |  | só do front (não enviado) | id de `projetos` |
| `meta_id` | string (id) | sim |  | travado | id de `metas` |
| `numero` | integer | não | ≥ 1 | editável |  |
| `titulo` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `status` | string (enum) | não |  | editável | `A_INICIAR`, `EM_ANDAMENTO`, `CONCLUIDA`, `PENDENTE` |
| `data_inicio_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_fim_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_inicio_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_fim_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `descricao` | string | não |  | editável |  |
| `acoes` | string | não |  | editável |  |
| `justificativa_atraso` | string | não |  | editável |  |
| `responsaveis_ids` | array de string (ids de responsáveis do cadastro) | não |  | editável |  |
| `novos_limiares` | undefined | não |  | só do front (não enviado) |  |

## Produto (`produto`)

`POST /produtos` · `GET /produtos/{id}` · `PUT /produtos/{id}` · `DELETE /produtos/{id}`
Telas do front: `/produtos/novo` e `/produtos/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | sim |  | editável | id de `projetos` |
| `meta_id` | string (id) | não |  | editável | id de `metas` |
| `etapa_id` | string (id) | não |  | editável | id de `etapas` |
| `titulo` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `status` | string (enum) | não |  | editável | `PLANEJADO`, `EM_ANDAMENTO`, `CONCLUIDO`, `ENTREGUE`, `CANCELADO` |
| `data_inicio_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_entrega_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_inicio_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_entrega_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `link_pasta` | string (URL http/https) | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |
| `novos_limiares` | undefined | não |  | só do front (não enviado) |  |

## Usuário (`usuario`)

`POST /usuarios` · `GET /usuarios/{id}` · `PUT /usuarios/{id}`
Telas do front: `/usuarios/novo` e `/usuarios/:id/editar`. Sem exclusão (a conta é inativada).

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 2 caracteres, ≤ 150 caracteres | editável |  |
| `email` | string (e-mail) | sim |  | editável |  |
| `senha` | string | só ao criar | ≥ 8 caracteres, ≤ 100 caracteres | não enviado |  |
| `receber_alertas_email` | boolean | não |  | não enviado |  |

## Rotas assumidas pelo front

Caminhos usados pelo front (todos em `src/api/servicos.js`), conferidos com os routers do backend:

- Autenticação (login e token) foi retirada do front por enquanto: nenhuma chamada envia `Authorization`.
- Existem no backend: `GET/POST /x` e `GET/PUT/DELETE /x/{id}` para `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos` e `usuarios` (em usuários, `DELETE` inativa); `GET /alertas`; `GET /logs`. `GET /projetos/{id}` devolve `financiador` e `limiares` (`ProjetoDetalhadoResponse`).
- **Não existem ainda no backend:** `/limiares` (CRUD), `GET /dashboard` e `GET /usuarios/exportar`. O front calcula o dashboard com as listas (e aceita a rota quando ela existir, com `?instituicao=ITCBIO|UFPE`) e gera o CSV de usuários localmente.
- As abas do Dashboard são a **instituição executora** do projeto (`instituicao`: `ITCBIO` ou `UFPE`).
