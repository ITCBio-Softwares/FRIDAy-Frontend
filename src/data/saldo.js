// Saldo restante de uma rubrica: valor orçado − executado, a mesma conta do backend (`saldo_disponivel` na
// rubrica e `saldo` em GET /rubricas/{id}/dados-financeiros). `valorExecutado` já vem calculado em toda rubrica
// (RubricaService) e só conta deduções pagas e ativas. O `gastoAnterior` é informativo e não entra na conta.
// `null` sem rubrica ou sem valor orçado.
export function saldoDaRubrica(rubrica) {
  if (!rubrica || rubrica.valorOrcado == null) return null
  return Number(rubrica.valorOrcado) - Number(rubrica.valorExecutado ?? 0)
}
