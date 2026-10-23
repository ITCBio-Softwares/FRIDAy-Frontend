# Rotas pedidas ao Backend

1. **Dividir a rubrica por etapas:** `POST /rubricas/{id}/dividir-por-etapas` (sem corpo). Resposta: lista de fatias.
2. **Filtros em deduções:** `GET /deducoes?projeto_id=&etapa_financeiro_id=&conta_id=` (somados aos filtros atuais).
3. **Encerrar etapa:** `POST /etapas-financeiro/{id}/encerrar` (já existe), com `{ repassar, distribuicao: [{ rubrica_id, valor }] }`.
   Faltam: validar a soma da distribuição, calcular `saldo_final`, exigir a ordem das etapas e aceitar repasse negativo.
4. **Resumo da etapa:** `GET /etapas-financeiro/{id}/resumo`. Resposta: etapa, totais e saldo por rubrica.
5. **Prévia da divisão:** `POST /rubricas/previa-divisao` com `{ projeto_id, valor_orcado, rubrica_id? }`. Resposta: fatias por etapa, sem gravar.
