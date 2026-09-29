# Contrato de envio dos formulários (front → backend)

> Gerado por `npm run contrato` a partir de `src/forms/formSpecs.js`. Não edite à mão.
> Os nomes e limites seguem `src/schemas/*.py` e `docs/diagrams/schema.dbml` do backend; `npm run validar-backend` confere isso.

## Convenções

- Corpo em JSON com chaves em snake_case (`VITE_API_CASE=snake`, o padrão). Datas em `AAAA-MM-DD` (o backend também aceita `DD/MM/AAAA`).
- **Criação** (`POST /recurso`): campos opcionais vazios são **omitidos**.
- **Edição** (`PATCH /recurso/{id}`): os `*Update` do backend são parciais, então só vão os campos editáveis; campos opcionais apagados vão como `null`; campos "travado" **não são enviados**.
- **Exclusão** (`DELETE /recurso/{id}`, resposta `204`): o front pede confirmação e mostra a mensagem do backend se ele recusar. Travas esperadas (mapa de telas): financiador com projetos; projeto com deduções (execução financeira); rubrica com deduções → `409` com `{ "detail": "texto" }`. Cascatas: projeto → rubricas, metas, etapas, produtos e limiares; meta → etapas e produtos; etapa → produtos ficam sem etapa.
- Para editar, o front carrega o registro com `GET /recurso/{id}`.
- Alterações rápidas também são `PATCH`: `produtos` → `{ status }` ou `{ prioridade }`; `usuarios` → `{ status: "ATIVO" | "INATIVO" }`.
- Erro de validação: `422` com `{ "detail": [{ "loc": ["body", "campo"], "msg": "texto" }] }`. A mensagem aparece sob o campo do formulário. Outros erros: `{ "detail": "texto" }`.
- Listas: aceita array simples ou `{ items, total, page, size, pages }` (fastapi-pagination); o front pede `?page=N&size=100` até esgotar as páginas.
- Respostas: datas `DD/MM/AAAA` e `Decimal` como texto são aceitos; o front converte.
- O front valida obrigatoriedade, formato e limites, mas **o backend deve revalidar tudo**.
- Após criar/editar, a resposta deve ser o registro completo (qualquer 2xx serve; o front recarrega as listas).

## Financiador (`financiador`)

`POST /financiadores` · `GET /financiadores/{id}` · `PATCH /financiadores/{id}` · `DELETE /financiadores/{id}`
Telas do front: `/financiadores/novo` e `/financiadores/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 2 caracteres, ≤ 150 caracteres | editável |  |
| `sigla` | string | não | ≤ 50 caracteres | editável |  |
| `site` | string (URL http/https) | não | ≤ 255 caracteres | editável |  |
| `descricao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Projeto (`projeto`)

`POST /projetos` · `GET /projetos/{id}` · `PATCH /projetos/{id}` · `DELETE /projetos/{id}`
Telas do front: `/projetos/novo` e `/projetos/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `apelido` | string | não | ≤ 50 caracteres | editável |  |
| `coordenador` | string | não | ≤ 150 caracteres | editável |  |
| `financiador_id` | string (id) | não |  | editável | id de `financiadores` |
| `escopo_id` | string (id) | não (proposto) |  | editável | id de `escopos` |
| `data_inicio` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_fim` | string `AAAA-MM-DD` | não |  | editável |  |
| `valor_orcado` | number | sim | ≥ 0 | editável |  |
| `status` | array de string (enum) | não |  | editável | `EM_PROCESSO`, `EM_EXECUCAO`, `APOSTILAMENTO`, `FINALIZADO`, `PRESTACAO_CONTAS_PARCIAL`, `PRESTACAO_CONTAS_FINAL`, `PENDENTE`, `EM_TERMO_ADITIVO` |
| `link_pasta` | string (URL http/https) | não |  | editável |  |
| `descricao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Limiar de Alerta (`limiar`)

`POST /limiares` · `GET /limiares/{id}` · `PATCH /limiares/{id}` · `DELETE /limiares/{id}`
Telas do front: `/limiares/novo` e `/limiares/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | sim |  | travado | id de `projetos` |
| `tipo` | string (enum) | sim |  | editável | `ORCAMENTO`, `CRONOGRAMA` |
| `nivel` | string (enum) | sim |  | editável | `AVISO`, `ATENCAO`, `CRITICO` |
| `porcentagem` | number | sim (conforme o tipo) | ≥ 0, ≤ 100 | editável |  |
| `dias_antecedencia` | integer | sim (conforme o tipo) | ≥ 1 | editável |  |
| `entidade` | string (enum) | não |  | editável | `RUBRICA`, `ETAPA`, `PRODUTO`, `PROJETO` |
| `mensagem` | string | não | ≤ 200 caracteres | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Rubrica (`rubrica`)

`POST /rubricas` · `GET /rubricas/{id}` · `PATCH /rubricas/{id}` · `DELETE /rubricas/{id}`
Telas do front: `/rubricas/novo` e `/rubricas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | sim |  | travado | id de `projetos` |
| `nome` | string | sim | ≥ 2 caracteres, ≤ 200 caracteres | editável |  |
| `categoria` | string (enum) | sim |  | editável | `MATERIAL_PERMANENTE`, `MATERIAL_CONSUMO`, `SERVICO_TERCEIRO`, `OUTROS` |
| `natureza_despesa` | string (enum) | não |  | editável | `EQUIPAMENTO`, `INSUMOS_LABORATORIAIS`, `CONSUMIVEIS_EXPEDIENTE`, `CONSUMIVEIS_EPI`, `CONSUMIVEIS_ALIMENTICIOS`, `CONSUMIVEIS_LIMPEZA`, `LOCACAO_VEICULAR`, `DESIGNER`, `COMUNICACAO`, `DIARIAS`, `PASSAGENS_AEREAS`, `COMBUSTIVEIS`, `ANALISES`, `JURIDICO`, `MANUTENCAO`, `MATERIAIS_GRAFICOS`, `ALIMENTACAO_CAPACITACAO`, `OUTROS` |
| `data_inicio` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_conclusao` | string `AAAA-MM-DD` | não |  | editável |  |
| `valor_previsto` | number | sim | ≥ 0 | editável |  |
| `gasto_anterior` | number | não | ≥ 0 | editável |  |
| `observacao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Dedução (`deducao`)

`POST /deducoes` · `GET /deducoes/{id}` · `PATCH /deducoes/{id}` · `DELETE /deducoes/{id}`
Telas do front: `/deducoes/novo` e `/deducoes/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `rubrica_id` | string (id) | sim |  | travado | id de `rubricas` |
| `data_lancamento` | string `AAAA-MM-DD` | sim |  | editável |  |
| `valor` | number | sim | > 0 | editável |  |
| `status_financeiro` | string (enum) | sim |  | editável | `A_PAGAR`, `PAGO`, `A_RECEBER`, `RECEBIDO`, `PEDIDO_FEITO`, `ENTREGUE`, `AGUARDANDO_NF`, `AGUARDANDO_CC` |
| `competencia` | string `AAAA-MM` | não | ≤ 7 caracteres | editável |  |
| `nota_fiscal` | string | não | ≤ 100 caracteres | editável |  |
| `observacao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Meta (`meta`)

`POST /metas` · `GET /metas/{id}` · `PATCH /metas/{id}` · `DELETE /metas/{id}`
Telas do front: `/metas/novo` e `/metas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `projeto_id` | string (id) | sim |  | travado | id de `projetos` |
| `numero` | integer | não | ≥ 1 | editável |  |
| `titulo` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `objetivo` | string | não |  | editável |  |
| `status` | string (enum) | não |  | editável | `A_INICIAR`, `EM_ANDAMENTO`, `CONCLUIDA` |

## Etapa (`etapa`)

`POST /etapas` · `GET /etapas/{id}` · `PATCH /etapas/{id}` · `DELETE /etapas/{id}`
Telas do front: `/etapas/novo` e `/etapas/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `meta_id` | string (id) | sim |  | travado | id de `metas` |
| `numero` | integer | não | ≥ 1 | editável |  |
| `titulo` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `responsavel` | string | não | ≤ 150 caracteres | editável |  |
| `status` | string (enum) | não |  | editável | `A_INICIAR`, `EM_ANDAMENTO`, `CONCLUIDA` |
| `data_inicio_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_fim_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_inicio_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_fim_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `descricao` | string | não |  | editável |  |
| `acoes` | string | não |  | editável |  |
| `justificativa_atraso` | string | não |  | editável |  |

## Produto (`produto`)

`POST /produtos` · `GET /produtos/{id}` · `PATCH /produtos/{id}` · `DELETE /produtos/{id}`
Telas do front: `/produtos/novo` e `/produtos/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `meta_id` | string (id) | sim |  | editável | id de `metas` |
| `etapa_id` | string (id) | não |  | editável | id de `etapas` |
| `titulo` | string | sim | ≥ 3 caracteres, ≤ 200 caracteres | editável |  |
| `prioridade` | string (enum) | não |  | editável | `DESEJAVEL`, `BAIXA`, `MEDIA`, `ALTA`, `ALTISSIMA` |
| `status` | string (enum) | não |  | editável | `PLANEJADO`, `EM_ANDAMENTO`, `CONCLUIDO`, `ENTREGUE`, `CANCELADO` |
| `data_inicio_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_entrega_prevista` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_inicio_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `data_entrega_real` | string `AAAA-MM-DD` | não |  | editável |  |
| `link_pasta` | string (URL http/https) | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Escopo (`escopo`)

> **Proposto pelo front:** ainda não existe tabela nem schema no backend (ver `docs/TODO.md`, BACK-09).

`POST /escopos` · `GET /escopos/{id}` · `PATCH /escopos/{id}` · `DELETE /escopos/{id}`
Telas do front: `/escopos/novo` e `/escopos/:id/editar`.

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 2 caracteres, ≤ 60 caracteres | editável |  |
| `descricao` | string | não |  | editável |  |
| `ativo` | boolean | não |  | editável |  |

## Usuário (`usuario`)

`POST /usuarios` · `GET /usuarios/{id}` · `PATCH /usuarios/{id}`
Telas do front: `/usuarios/novo` e `/usuarios/:id/editar`. Sem exclusão (a conta é inativada).

| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |
|---|---|---|---|---|---|
| `nome` | string | sim | ≥ 2 caracteres, ≤ 150 caracteres | editável |  |
| `email` | string (e-mail) | sim |  | editável |  |
| `senha` | string | só ao criar | ≥ 6 caracteres, ≤ 100 caracteres | não enviado |  |

## Rotas assumidas pelo front

O backend ainda não tem routers; estes caminhos estão em `src/api/servicos.js` e precisam ser confirmados:

- Autenticação (login e token) foi retirada do front por enquanto: nenhuma chamada envia `Authorization`. Ver `docs/TODO.md`.
- Coleções `GET/POST /x` e `GET/PATCH/DELETE /x/{id}` para `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios` e `limiares`. `GET /projetos/{id}` deve devolver `financiador` e `limiares` (`ProjetoDetalhadoResponse`).
- `GET /alertas`, `GET /dashboard` e `GET /usuarios/exportar?formato=csv` (formatos ainda não definidos no backend; ver `docs/VALIDACAO_BACKEND.md`).
- **Escopos (abas do Dashboard), proposto:** `GET /escopos` (lista `{ id, nome, descricao, ativo }`; se a rota responder 404 o front não mostra abas), `escopo_id` opcional no projeto e `GET /dashboard?escopo_id=...` para os números de uma aba.
