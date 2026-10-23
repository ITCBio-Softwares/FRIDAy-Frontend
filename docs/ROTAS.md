# Rotas pedidas ao Backend

Documento único (junta o antigo `FINANCEIRO.md` e o `PROPOSTA_ROTAS_GRAFICOS.md`): o modelo financeiro, as regras de
negócio e as **rotas que o Front pede ao Backend**. Estado conferido no Backend `91b5801` (23/10/2026). Nomes na API em
`snake_case`; o `src/api/client.js` converte de/para `camelCase`. Os campos enviados pelos formulários estão em
`CONTRATO_API.md` (gerado).

## 1. Modelo

```
Financiador (o ITCBio também é um) ──< Conta
Projeto ── conta padrão (Conta)           Projeto ──< EtapaFinanceiro (1..n, em ordem)
   └──< Rubrica (valor TOTAL; conta opcional) ──< RubricaEtapa (fatia) >── EtapaFinanceiro
                                                       └──< Deducao ──< DeducaoItem (produto | beneficiario)
```

| Entidade | Campos principais |
|---|---|
| **Conta** | `financiador_id`, `nome`, `banco`, `agencia`, `conta`, `observacao`, `ativo` |
| **Projeto** | `conta_id` (conta padrão), `valor_orcado`, `data_inicio`, `data_fim` |
| **Rubrica** | `conta_id` (opcional: nulo herda a do projeto), `valor_orcado` = valor **total** da rubrica geral |
| **EtapaFinanceiro** | `projeto_id`, `numero`, `data_inicio`, `data_fim`, `valor_distribuido`, `status` (`aberta`/`encerrada`), `sobra_repassada`, `saldo_final`, `encerrada_em/por` |
| **RubricaEtapa** (fatia) | `rubrica_id`, `etapa_financeiro_id`, `valor_base`, `sobra_recebida`, `ajustado_manualmente`; derivados: `orcado` (= `valor_base + sobra_recebida`), `deduzido`, `saldo` |
| **Deducao** | `rubrica_etapa_id`, `itens: [{ tipo, descricao, valor }]`; `valor` = soma dos itens |

Não confundir **EtapaFinanceiro** (dinheiro) com **Etapa** (cronograma físico, filha de Meta).

## 2. Regras de negócio

| Regra | Descrição |
|---|---|
| Quem edita o quê | A pessoa edita só a **rubrica geral**; o sistema recalcula as **fatias**. A fatia nunca é editada à mão. |
| Divisão | `valor_base = valor_total × valor_distribuido da etapa ÷ soma dos valor_distribuido`, em centavos; a diferença de arredondamento cai na **última** etapa. Front: `dividirPorEtapas` (`src/data/financeiro.js`). |
| Etapa Única | Projeto sem etapas tem uma automática (100%, vigência do projeto). Ao cadastrar etapas reais ela vira a Etapa 1 (mesmo registro). |
| Soma das etapas | `Σ valor_distribuido = projeto.valor_orcado`. |
| Saldo da fatia | `orcado − deduzido`; pode ficar **negativo** (a dedução que estoura é permitida; só há aviso). |
| Dedução | Liga-se sempre à **fatia**, nunca à rubrica geral. |
| Conta efetiva | `rubrica.conta_id ?? projeto.conta_id`. |
| Executado × deduzido | `valor_executado` e `saldo_disponivel` contam só deduções **ativas e pagas** (o `gasto_anterior` não entra). `deduzido` da fatia conta **toda dedução ativa**, paga ou não. Os dois números existem de propósito. |
| Situação da etapa | `encerrada` (à mão **ou** vigência vencida), `atual` (hoje na vigência) ou `aberta`. O Backend guarda só o `status` manual; a leitura por data é do Front (`situacaoDaEtapa`). |
| Encerrar | Só a primeira etapa ainda aberta (em ordem). Repassa o saldo à seguinte, rubrica por rubrica, "igualmente" ou à mão, e a soma deve bater com o saldo. Na última etapa não há repasse: o saldo é o saldo final do projeto. |
| Reabrir | Desfaz o repasse e reabre também as etapas seguintes já encerradas (sempre em cascata). |

## 3. O que o Backend já tem (não precisa pedir)

- `/contas`; `GET /etapas-financeiro`, `/{id}`, `/garantir-etapa-unica`; `/rubricas-etapa` (`GET` com `?rubrica_id=` e
  `?etapa_financeiro_id=`, `POST`, `PUT`); `/deducoes` com `rubrica_etapa_id` e `itens`; saldo negativo permitido.
- `GET /rubricas/{id}/dados-financeiros` e `GET /projetos/{id}/dados-financeiros`.
- `POST /etapas-financeiro/sincronizar` `{ projeto_id, etapas: [{ id?, numero, data_inicio, data_fim, valor_distribuido }] }`:
  **única** forma de gravar etapas (`POST`/`PUT`/`DELETE` de uma etapa dão 405). Valida soma = `valor_orcado`,
  duplicados, vigência dentro do projeto e sem sobreposição (400); etapa omitida é removida (409 se tiver lançamentos
  ou deduções). O Front já usa (`src/api/sincronizacao.js`).
- `GET /dashboard` (`?instituicao=`): o Front o usa primeiro e só calcula localmente (`dashboardLocal`) se vier
  404/405/501.
- `POST /etapas-financeiro/{id}/reabrir` (sem corpo, sempre em cascata): fica como está.

## 4. Rotas pedidas

### 4.1 Dividir a rubrica por etapas

Hoje o Front calcula as fatias e grava uma a uma (`PUT`/`POST /rubricas-etapa`, em `operacoesDeDivisao`), depois de
salvar a rubrica e de salvar as etapas do projeto. O Backend passaria a fazer isso sozinho.

`POST /rubricas/{id}/dividir-por-etapas` (sem corpo)

- Divide o `valor_orcado` **salvo** da rubrica pelas etapas do projeto, pela regra da seção 2 (`dividir_por_etapas`
  já existe em `RubricaEtapaService`, mas nenhum router o chama).
- Para cada etapa: cria a fatia se não existe (`UNIQUE (rubrica_id, etapa_financeiro_id)`) ou atualiza o
  `valor_base`, sempre com `ajustado_manualmente = false` e **preservando** `sobra_recebida`.
- Resposta `200`: lista de `RubricaEtapaResponse`, em ordem de etapa. `404` se a rubrica não existe.
- Atômica: ou grava todas as fatias ou nenhuma.
- **O mesmo serviço roda sozinho** em dois momentos, para o Front parar de gravar fatias:
  1. ao criar a rubrica, e ao editá-la quando `valor_orcado` muda (`POST`/`PUT /rubricas`);
  2. ao sincronizar as etapas do projeto, para **todas** as rubricas dele.
  A rota existe para refazer a divisão sob demanda (reparo de dados antigos, por exemplo).
- Hoje o Front atualiza também as fatias de etapas já encerradas; manter esse comportamento (o saldo pode ficar
  negativo, o que o modelo permite).
- Ao ficar pronta, o Front apaga `sincronizarRubricasEtapa`, `redistribuirRubricasDoProjeto` e `operacoesDeDivisao`.

### 4.2 Filtros por conta, etapa e projeto em deduções

`GET /deducoes` ganha três filtros opcionais, combináveis com os atuais (`rubrica_id`, `rubrica_etapa_id`,
`competencia`, `situacao_financeira`, `apenas_ativas`, `skip`, `limit`):

| Parâmetro | Filtra |
|---|---|
| `projeto_id` | deduções cuja rubrica pertence ao projeto |
| `etapa_financeiro_id` | deduções cuja fatia é daquela etapa financeira |
| `conta_id` | deduções cuja **conta efetiva** (`rubrica.conta_id ?? projeto.conta_id`) é a conta |

- O filtro vai no servidor, antes da paginação (`skip`/`limit`).
- Hoje a Consulta Financeira baixa todas as deduções e filtra no Front. Com os parâmetros ela pede só o necessário.
- O mesmo vale para a aba Orçamento do projeto (`?projeto_id=`) e para a tela de Contas (`?conta_id=`).

### 4.3 Encerrar etapa

`POST /etapas-financeiro/{id}/encerrar` já existe; faltam as validações e o cálculo do saldo.

Corpo (como hoje): `{ "repassar": true, "distribuicao": [{ "rubrica_id": "uuid", "valor": 123.45 }] }`.
Sem corpo, `repassar = true` com o saldo de cada rubrica para a mesma rubrica da etapa seguinte.

O Backend deve:

1. **Calcular o `saldo_final`** da etapa: soma de `orcado − deduzido` das fatias dela (hoje fica `0.00`). Na última
   etapa é o saldo final do projeto.
2. **Validar a soma:** com `repassar = true`, `Σ distribuicao.valor` tem que ser igual ao saldo da etapa (`400`, por
   exemplo `A distribuição do saldo precisa somar 500.00 (soma recebida: 400.00).`).
3. **Exigir a ordem:** só encerra a primeira etapa ainda aberta (`400` se existe etapa anterior aberta) e `400` se a
   etapa já está encerrada.
4. **Aceitar valor negativo** em `distribuicao`: o estouro de uma rubrica reduz a mesma rubrica na etapa seguinte.
   Hoje o Backend ignora valores ≤ 0 (e `reabrir` só desfaz os positivos); os dois devem tratar negativos igual.
5. `400` se uma rubrica da distribuição não tem fatia na etapa seguinte; na última etapa, ignorar a distribuição
   (`sobra_repassada = 0`).
6. Preencher `sobra_repassada`, `saldo_final`, `encerrada_em` e `encerrada_por`, e guardar o repasse feito para o
   `reabrir` desfazê-lo exatamente.

Resposta `200`: `EtapaFinanceiroResponse` já com os valores acima.

### 4.4 Resumo da etapa

`GET /etapas-financeiro/{id}/resumo`

Entrega pronto o que o cartão da etapa (aba Orçamento) hoje monta no Front somando fatias e deduções:

```jsonc
{
  "etapa": { "id": "uuid", "projeto_id": "uuid", "numero": 1, "data_inicio": "2026-01-01", "data_fim": "2026-06-30",
             "status": "aberta", "valor_distribuido": 600.00, "sobra_repassada": 0.00, "saldo_final": 0.00 },
  "totais": {
    "valor_base": 600.00,     // Σ valor_base das fatias
    "sobra_recebida": 0.00,   // Σ sobra_recebida (pode ser negativa)
    "orcado": 600.00,         // valor_base + sobra_recebida
    "deduzido": 100.00,       // toda dedução ativa
    "executado": 100.00,      // só ativas e pagas
    "saldo": 500.00           // orcado − deduzido
  },
  "rubricas": [
    { "rubrica_id": "uuid", "rubrica_etapa_id": "uuid", "nome": "Material de consumo", "categoria": "MATERIAL_CONSUMO",
      "valor_base": 600.00, "sobra_recebida": 0.00, "orcado": 600.00, "deduzido": 100.00, "executado": 100.00, "saldo": 500.00 }
  ]
}
```

- `404` se a etapa não existe. Só considera rubricas e deduções ativas.
- Os decimais seguem o padrão do Backend (texto, ex.: `"600.00"`).
- Com isso o Front deixa de baixar fatias e deduções do projeto inteiro só para mostrar uma aba de etapa.
- Também serve para a projeção do repasse (o modal de encerrar usa `saldo` por rubrica).

### 4.5 Prévia da divisão

`POST /rubricas/previa-divisao` — calcula e **não grava nada**. Alimenta o quadro "divisão por etapa" do formulário
de rubrica (`DivisaoPorEtapa`), que hoje usa `dividirPorEtapas` no Front.

Corpo: `{ "projeto_id": "uuid", "valor_orcado": 1000.00, "rubrica_id": "uuid (opcional)" }`

- `projeto_id` define as etapas usadas; `valor_orcado` é o total digitado, ainda não salvo.
- `rubrica_id` (opcional): quando vem, a prévia também traz `deduzido` e `saldo` de cada fatia existente.

Resposta `200`:

```jsonc
{
  "total": 1000.00,
  "fatias": [
    { "etapa_financeiro_id": "uuid", "numero": 1, "valor_distribuido": 600.00, "valor_base": 600.00, "deduzido": 100.00, "saldo": 500.00 },
    { "etapa_financeiro_id": "uuid", "numero": 2, "valor_distribuido": 400.00, "valor_base": 400.00, "deduzido": 0.00, "saldo": 400.00 }
  ]
}
```

- Usa a **mesma função** da rota 4.1, para a prévia nunca divergir do que será gravado.
- Projeto sem etapas: prévia com a Etapa Única (100%). `404` para projeto inexistente; `422` para valor negativo.
- O formulário chama a rota ao sair do campo (ou com *debounce*), não a cada tecla.

## 5. Fora de escopo (decidido)

- **Devolver saldo negativo** (`devolver-saldo-negativo`): não vai existir. Foi removido do Front e do mock.
- **Caráter de limiar `PAGAMENTO`**: ignorado até segunda ordem (o Backend não o usa e o painel não precisa dele).
- **Painel de Risco**: continua calculado no Front (`PainelDeRisco.jsx`, `infoDoElemento`); o progresso financeiro já
  usa o `valor_executado` do Backend. Sem rota de painel, `elemento_titulo` ou `elemento_progresso`.
- Fora desta lista, também não serão pedidos: `DELETE /rubricas-etapa`, `?projeto_id=` em `/rubricas-etapa`,
  exportação em planilha (o Front gera os arquivos), validação da soma dos itens da dedução, auditoria de conta,
  etapa e fatia, e a migração dos dados antigos.

## 6. Problemas conhecidos do Backend (o Front contorna)

- **`GET /rubricas` sem `projeto_id` ignora `apenas_ativas`** e devolve rubricas inativas. O `GET /dashboard` as soma
  (`rubricasPorNatureza` e `saldoPorCategoria`; visto em SOLAR-EPESA, natureza OUTROS: 150.000 no Backend × 190.000
  no Front). O Front esconde as inativas na lista geral e no cálculo local (`soAtivos`).
- O teste do Backend `test_rubrica_service_auto_gera_fatias_proporcionais` falha: o `RubricaService` não gera fatias
  (é o que a rota 4.1 resolve).
- `GET /dashboard` ordena os projetos por nome e devolve decimais como texto; o Front aceita os dois.
- **`deduzido` e `saldo` da fatia** vêm sempre `0.00` do Backend (as propriedades não existem no model): o Front os
  recalcula em `listarRubricasEtapa` (`src/api/listagens.js`). A rota 4.4 devolve os valores corretos.
- `PUT /rubricas-etapa/{id}` marca `ajustado_manualmente = true` quando só o `valor_base` muda; por isso o Front manda
  `ajustadoManualmente: false` nas redistribuições automáticas (a rota 4.1 faz isso por dentro).
- Dedução em etapa já encerrada: o Backend não recusa nem recalcula o repasse; o Front só não oferece a fatia de etapa
  encerrada em lançamento novo.

## 7. Conferir

`npm run validar-backend` compara os formulários com os schemas do Backend e `npm run contrato` regenera o
`CONTRATO_API.md`; rode os dois depois de mexer em `src/forms/`. `npm run test:integracao` cobre os fluxos de escrita
(etapas, fatias, dedução com itens, encerrar e reabrir) contra o Backend real.
