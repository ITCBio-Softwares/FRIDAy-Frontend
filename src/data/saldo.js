// Saldo restante de uma rubrica: valor orçado − gasto anterior ao sistema − deduções ativas já lançadas
// (mesma conta do saldo por categoria do Dashboard, em api/dashboard.js). `null` sem rubrica ou sem valor orçado.
export function saldoDaRubrica(rubrica, deducoes) {
  if (!rubrica || rubrica.valorOrcado == null) return null
  const lancado = deducoes.filter((d) => d.rubricaId === rubrica.id && d.ativo !== false).reduce((s, d) => s + Number(d.valor ?? 0), 0)
  return Number(rubrica.valorOrcado) - Number(rubrica.gastoAnterior ?? 0) - lancado
}
