// Cálculos compartilhados do modelo financeiro novo (conta, etapas financeiras, rubrica-etapa) — ver
// "Adaptação do Financeiro.md" e docs/PROPOSTA_ROTAS_FINANCEIRO.md.

// Divide `valorTotal` (de uma rubrica geral) proporcionalmente entre as etapas financeiras do projeto, pela
// fatia que cada etapa tem na soma de todas (`valorDistribuido`), arredondado pra 2 casas — a diferença de
// centavos cai na última etapa, pra soma sempre fechar com o total exato (seção "Arredondamento"). Usada
// tanto no preview do formulário de rubrica (DivisaoPorEtapa.jsx) quanto de verdade ao salvar
// (PaginaFormulario.jsx, criarOuAtualizarRubricasEtapa).
export function dividirPorEtapas(valorTotal, etapasFinanceiro) {
  const etapas = [...(etapasFinanceiro ?? [])].sort((a, b) => a.numero - b.numero)
  const somaDistribuida = etapas.reduce((s, e) => s + Number(e.valorDistribuido ?? 0), 0)
  if (etapas.length === 0 || somaDistribuida <= 0) return []

  const fatias = etapas.map((e) => {
    const proporcao = Number(e.valorDistribuido ?? 0) / somaDistribuida
    return { etapaFinanceiroId: e.id, valorBase: Math.round(valorTotal * proporcao * 100) / 100 }
  })
  const somaFatias = fatias.reduce((s, f) => s + f.valorBase, 0)
  const diferenca = Math.round((valorTotal - somaFatias) * 100) / 100
  if (diferenca !== 0 && fatias.length > 0) fatias[fatias.length - 1].valorBase += diferenca
  return fatias
}

// Saldo atual de uma fatia (rubrica numa etapa): orçado (valor-base + sobra recebida) menos o que já foi
// deduzido nela. Pode ficar negativo — é o que o cartão da etapa mostra em vermelho.
export function saldoDaRubricaEtapa(rubricaEtapa) {
  const orcado = Number(rubricaEtapa.valorBase ?? 0) + Number(rubricaEtapa.sobraRecebida ?? 0)
  const deduzido = Number(rubricaEtapa.deduzido ?? 0)
  return orcado - deduzido
}
