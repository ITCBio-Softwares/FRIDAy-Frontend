# Rotas pedidas ao Backend

Campos em `snake_case`. Valores monetários como o Backend já devolve (decimal).

## 1. Dividir as rubricas ao sincronizar as etapas

O Backend já gera e recalcula as fatias quando a rubrica é criada ou muda o `valor_orcado`. Falta o mesmo quando as
etapas do projeto mudam: `POST /etapas-financeiro/sincronizar` não mexe nas fatias, e o Front refaz a divisão de todas
as rubricas do projeto, uma fatia por vez.

`POST /rubricas/{id}/dividir-por-etapas` (ou o próprio `sincronizar` chamando a mesma divisão para todas as rubricas do projeto)

**Recebe:** nada (sem corpo). Usa o `valor_orcado` já salvo da rubrica.

**Devolve** `200`: as fatias da rubrica, em ordem de etapa.

```json
[
  {
    "id": "uuid",
    "rubrica_id": "uuid",
    "etapa_financeiro_id": "uuid",
    "valor_base": 600.0,
    "sobra_recebida": 0.0,
    "ajustado_manualmente": false
  }
]
```

Erro: `404` se a rubrica não existe.

## 2. Filtros em deduções

`GET /deducoes?projeto_id=&etapa_financeiro_id=&conta_id=` (somados a `rubrica_id`, `rubrica_etapa_id`, `competencia`,
`situacao_financeira`, `apenas_ativas`, `skip`, `limit`)

**Recebe:** os três parâmetros de query, todos opcionais e combináveis.

```json
{
  "projeto_id": "uuid",
  "etapa_financeiro_id": "uuid",
  "conta_id": "uuid"
}
```

**Devolve** `200`: a lista de deduções que atende a todos os filtros informados (mesmo formato de hoje).

```json
[
  {
    "id": "uuid",
    "rubrica_id": "uuid",
    "rubrica_etapa_id": "uuid",
    "valor": 100.0,
    "competencia": "2026-02",
    "situacao_financeira": "PAGO",
    "itens": [{ "tipo": "beneficiario", "descricao": "Fulano", "valor": 100.0 }]
  }
]
```

## 3. Encerrar etapa

`POST /etapas-financeiro/{id}/encerrar` (a rota já existe; faltam as validações e o `saldo_final`)

**Recebe:**

```json
{
  "repassar": true,
  "distribuicao": [
    { "rubrica_id": "uuid", "valor": 300.0 },
    { "rubrica_id": "uuid", "valor": 200.0 }
  ]
}
```

**Devolve** `200`: a etapa encerrada, com o saldo calculado.

```json
{
  "id": "uuid",
  "projeto_id": "uuid",
  "numero": 1,
  "status": "encerrada",
  "valor_distribuido": 600.0,
  "sobra_repassada": 500.0,
  "saldo_final": 500.0,
  "encerrada_em": "2026-07-01T12:00:00",
  "encerrada_por": "uuid"
}
```

Faltam no Backend hoje:

- `saldo_final` calculado (hoje fica `0.00`);
- `400` se `distribuicao` não soma o saldo da etapa;
- `400` se existe etapa anterior aberta ou se a etapa já está encerrada;
- aceitar `valor` negativo em `distribuicao`.

## 4. Resumo da etapa

`GET /etapas-financeiro/{id}/resumo`

**Recebe:** nada além do `id` na URL.

**Devolve** `200`:

```json
{
  "etapa": {
    "id": "uuid",
    "projeto_id": "uuid",
    "numero": 1,
    "data_inicio": "2026-01-01",
    "data_fim": "2026-06-30",
    "status": "aberta",
    "valor_distribuido": 600.0,
    "sobra_repassada": 0.0,
    "saldo_final": 0.0
  },
  "totais": {
    "valor_base": 600.0,
    "sobra_recebida": 0.0,
    "orcado": 600.0,
    "deduzido": 100.0,
    "executado": 100.0,
    "saldo": 500.0
  },
  "rubricas": [
    {
      "rubrica_id": "uuid",
      "rubrica_etapa_id": "uuid",
      "nome": "Material de consumo",
      "categoria": "MATERIAL_CONSUMO",
      "valor_base": 600.0,
      "sobra_recebida": 0.0,
      "orcado": 600.0,
      "deduzido": 100.0,
      "executado": 100.0,
      "saldo": 500.0
    }
  ]
}
```

Erro: `404` se a etapa não existe.

## 5. Prévia da divisão

`POST /rubricas/previa-divisao` (calcula, não grava nada)

**Recebe:**

```json
{
  "projeto_id": "uuid",
  "valor_orcado": 1000.0,
  "rubrica_id": "uuid (opcional)"
}
```

**Devolve** `200`: o total e as fatias por etapa. `deduzido` e `saldo` só vêm quando `rubrica_id` é enviado.

```json
{
  "total": 1000.0,
  "fatias": [
    {
      "etapa_financeiro_id": "uuid",
      "numero": 1,
      "valor_distribuido": 600.0,
      "valor_base": 600.0,
      "deduzido": 100.0,
      "saldo": 500.0
    },
    {
      "etapa_financeiro_id": "uuid",
      "numero": 2,
      "valor_distribuido": 400.0,
      "valor_base": 400.0,
      "deduzido": 0.0,
      "saldo": 400.0
    }
  ]
}
```

Erros: `404` se o projeto não existe; `422` se `valor_orcado` é negativo.
