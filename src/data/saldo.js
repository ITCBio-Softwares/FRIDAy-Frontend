// Saldo restante de uma rubrica: valor orçado − gasto anterior ao sistema − executado. `valorExecutado` já
// vem calculado pelo backend em toda rubrica (GET /rubricas, GET /rubricas/{id}/saldo — RubricaService): só
// conta deduções pagas e ativas, então não precisamos mais buscar e somar as deduções no front.
// `null` sem rubrica ou sem valor orçado.
export function saldoDaRubrica(rubrica) {
  if (!rubrica || rubrica.valorOrcado == null) return null
  return Number(rubrica.valorOrcado) - Number(rubrica.gastoAnterior ?? 0) - Number(rubrica.valorExecutado ?? 0)
}
