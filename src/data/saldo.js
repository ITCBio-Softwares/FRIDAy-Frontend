// Saldo restante de uma rubrica: valor previsto − gasto anterior ao sistema − deduções ativas já lançadas
// (mesma conta do saldo por categoria do Dashboard, em api/dashboard.js). `null` sem rubrica ou sem valor previsto.
export function saldoDaRubrica(rubrica, deducoes) {
  if (!rubrica || rubrica.valorPrevisto == null) return null
  const lancado = deducoes.filter((d) => d.rubricaId === rubrica.id && d.ativo !== false).reduce((s, d) => s + Number(d.valor ?? 0), 0)
  return Number(rubrica.valorPrevisto) - Number(rubrica.gastoAnterior ?? 0) - lancado
}
