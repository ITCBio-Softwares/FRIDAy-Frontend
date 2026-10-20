# Proposta de rotas — modelo financeiro com conta, etapa e itens de dedução

> **Atualização (Backend `9b783fa`).** Boa parte desta proposta **já existe no Backend** (contas, etapas financeiras com
> `encerrar`/`reabrir`, fatias, itens de dedução, saldo negativo permitido). O que ainda falta e onde o Backend
> difere do que está descrito abaixo (por exemplo: `reabrir` sem corpo e sempre em cascata, `encerrar` sem
> validar a soma e ignorando valores negativos) está na seção 3.9 de `docs/Adaptação do Financeiro.md`. Este texto
> continua sendo a referência do que o front espera.

O front já trabalha com o modelo descrito em "Adaptação do Financeiro" (conta, etapas financeiras, rubrica por
etapa, dedução com itens), mas **nenhuma destas rotas existe no backend**: tudo roda no backend falso
(`src/api/mock/handler.js`). Este documento descreve exatamente o que o front chama e espera, para o backend
implementar sem adivinhar. Nomes em `snake_case` na API (o `src/api/client.js` converte de/para `camelCase`).

## Entidades

| Entidade | Campos |
|---|---|
| **Conta** | `id`, `financiador_id` (ITCBio também é um financiador), `nome`, `identificador` (banco, agência, número, característica…), `ativo` |
| **Projeto** (novo) | `conta_id` (obrigatório; conta padrão) |
| **Rubrica** (muda) | `conta_id` (opcional no banco: nulo = herda a do projeto; o formulário exige e já vem com a do projeto), `valor_orcado` = valor TOTAL da rubrica geral |
| **EtapaFinanceiro** | `id`, `projeto_id`, `numero` (ordem), `data_inicio`, `data_fim`, `valor_distribuido`, `status` (`aberta` \| `encerrada`), `sobra_repassada`, `saldo_final`, `encerrada_em`, `encerrada_por` |
| **RubricaEtapa** (fatia) | `id`, `rubrica_id`, `etapa_financeiro_id`, `valor_base`, `sobra_recebida`, `ajustado_manualmente`; derivados na leitura: `orcado` (= `valor_base + sobra_recebida`), `deduzido`, `saldo` |
| **Deducao** (muda) | `rubrica_etapa_id` (no lugar de `rubrica_id`), `itens: [{ tipo: "produto" \| "beneficiario", descricao, valor }]`; `valor` = soma dos itens |

## Rotas

### Contas
`GET/POST /contas`, `GET/PUT/DELETE /contas/{id}` (excluir inativa, como financiadores).
`GET /contas/exportar?formato=xlsx` (mesmo padrão das outras listas).

### Etapas financeiras
- `GET /etapas-financeiro?projeto_id=` · `POST` · `GET/PUT/DELETE /etapas-financeiro/{id}`.
  - `DELETE` recusa com **409** se a etapa já tem deduções; ao excluir, apaga as fatias (`RubricaEtapa`) dela.
  - Regras: `UNIQUE (projeto_id, numero)`; a soma de `valor_distribuido` do projeto é igual a `projeto.valor_orcado`
    (o front valida antes de gravar).
- **Status pela data:** a pessoa vê a etapa como *aberta* até `data_fim` e *encerrada* depois (ou antes, se encerrada
  manualmente). O backend só guarda o `status` manual; a leitura "encerrada pela data" é do front
  (`statusDaEtapa`, `src/data/financeiro.js`). Encerrar formalmente é o que registra o saldo e repassa.
- `POST /etapas-financeiro/{id}/encerrar` — corpo `{ repassar: boolean, distribuicao: [{ rubrica_id, valor }] }`:
  - `saldo` da etapa = soma do `saldo` de cada fatia dela (pode ser negativo);
  - havendo etapa seguinte e `repassar` ≠ false, soma cada `distribuicao[].valor` em `sobra_recebida` da fatia da
    mesma rubrica na etapa seguinte; **a soma dos valores tem que ser igual ao saldo** (senão **400**). O front
    oferece "igualmente entre as rubricas" ou edição manual e já manda a distribuição pronta;
  - sem corpo: repassa o saldo de cada rubrica para ela mesma (compatibilidade);
  - registra `status = encerrada`, `sobra_repassada`, `saldo_final`, `encerrada_em/por` e **guarda o repasse**
    (`repasse: [{ rubrica_id, valor }]`) para poder desfazê-lo;
  - última etapa: nada a repassar; o saldo fica em `saldo_final` (saldo final do projeto);
  - **400** se a etapa já estava encerrada. O front só oferece encerrar a primeira etapa ainda aberta (em ordem).
- `POST /etapas-financeiro/{id}/reabrir` — corpo `{ cascata: boolean }`: desfaz o repasse (tira das fatias da etapa
  seguinte o que esta somou) e volta a `aberta`. Só se a etapa seguinte **não tiver deduções**, ou se **também for
  reaberta**: com a seguinte encerrada e `cascata = false` → **400**; com `cascata = true` reabre as seguintes
  encerradas (da última para a primeira). Seguinte aberta com deduções → **400**.

### Fatias de rubrica
`GET/POST /rubricas-etapa`, `GET/PUT/DELETE /rubricas-etapa/{id}` (filtros `rubrica_id`, `etapa_financeiro_id`).
O front cria e recalcula as fatias ao salvar a rubrica e ao mudar as etapas (`PaginaFormulario.jsx`):

- divisão: `valor_base = valor_total × valor_distribuido da etapa ÷ soma dos valor_distribuido`, em centavos, com a
  diferença de arredondamento na última etapa (`dividirPorEtapas`);
- fatias com `ajustado_manualmente = true` não são recalculadas;
- projeto sem etapas definidas tem a **Etapa Única** (100%, vigência do projeto), que acompanha o valor orçado; ao
  cadastrar etapas reais, a Etapa Única vira a Etapa 1 (mesmo registro) e todas as rubricas são redistribuídas.

> Sugestão ao backend: fazer essa redistribuição no servidor (hoje o front chama `PUT/POST /rubricas-etapa` uma
> a uma). Um `POST /projetos/{id}/redistribuir-rubricas` resolveria numa chamada e de forma atômica.

### Deduções
`POST/PUT /deducoes` recebem `rubrica_etapa_id` e `itens`. Deduções que deixam a fatia negativa são **permitidas** (o
front só avisa antes de gravar). `GET /deducoes?conta_id=&etapa_financeiro_id=&rubrica_etapa_id=` filtram a consulta.

## Consulta Financeira (front)

`/consulta-financeira` pergunta se a pessoa quer consultar **deduções** (`/consulta-financeira/deducoes`; a URL antiga
`/deducoes` redireciona) ou **rubricas** (`/consulta-financeira/rubricas`). Os filtros de conta, etapa e rubrica são
feitos no front sobre as listas; `?conta_id=` etc. só são necessários se o backend passar a filtrar.
