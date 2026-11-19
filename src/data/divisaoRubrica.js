import { arredondarCentavos, dividirPorEtapas } from './financeiro'

// Divisão de uma rubrica entre as etapas financeiras do projeto (a conta do formulário de rubrica, espelhando o backend).
//  - Automática: proporcional ao valor de cada etapa (`dividirPorEtapas`).
//  - Manual: a pessoa escolhe a parte de cada etapa aberta, em porcentagem da rubrica ou em R$ (uma vira a outra). As partes
//    precisam fechar o total (100% da rubrica); a tolerância é de 1 centavo. Etapa encerrada fica travada (a parte dela só
//    muda reabrindo a etapa): entra na conta com o valor que já tem, e as abertas dividem o resto.
// O estado do formulário é `{ manual: boolean, linhas: [{ etapaFinanceiroId, percentual: '12.5' }] }`; só as etapas abertas
// têm linha. O valor em R$ de cada linha é sempre derivado do percentual e do total, então mudar o total mantém os percentuais.
const CENTAVO = 0.01
export const encerrada = (etapa) => etapa.status === 'encerrada'
const ordenadas = (etapas) => [...(etapas ?? [])].sort((a, b) => a.numero - b.numero)
const casas = (n, c) => Number(n.toFixed(c))

// Valor em R$ de uma porcentagem da rubrica.
export const valorDoPercentual = (total, percentual) => arredondarCentavos(((Number(total) || 0) * (Number(percentual) || 0)) / 100)
// Porcentagem (6 casas, como o backend aceita) de um valor em R$; 0 se a rubrica ainda não tem valor.
export const percentualDoValor = (total, valor) => ((Number(total) || 0) > 0 ? casas(((Number(valor) || 0) / Number(total)) * 100, 6) : 0)

// Linhas de apresentação e a situação da soma. `fatiasDaRubrica`: as fatias já gravadas (para travar as encerradas).
export function calcularDivisao(total, etapasDoProjeto, fatiasDaRubrica, divisao) {
  const etapas = ordenadas(etapasDoProjeto)
  const totalNum = Number(total) || 0
  const automatica = new Map(dividirPorEtapas(totalNum, etapas).map((f) => [f.etapaFinanceiroId, f.valorBase]))
  const gravada = new Map((fatiasDaRubrica ?? []).map((f) => [f.etapaFinanceiroId, f]))
  const manual = Boolean(divisao?.manual)
  const linhasManuais = new Map((divisao?.linhas ?? []).map((l) => [l.etapaFinanceiroId, l.percentual]))

  const linhas = etapas.map((etapa) => {
    const fechada = encerrada(etapa)
    const fatia = gravada.get(etapa.id)
    let valor
    let percentual
    if (fechada) {
      valor = fatia ? Number(fatia.valorBase) : (automatica.get(etapa.id) ?? 0)
      percentual = percentualDoValor(totalNum, valor)
    } else if (manual) {
      const bruto = linhasManuais.get(etapa.id) ?? ''
      percentual = bruto
      valor = valorDoPercentual(totalNum, bruto)
    } else {
      valor = automatica.get(etapa.id) ?? 0
      percentual = percentualDoValor(totalNum, valor)
    }
    return { etapa, editavel: !fechada, valor, percentual, fatia }
  })

  const travado = arredondarCentavos(linhas.filter((l) => !l.editavel).reduce((s, l) => s + l.valor, 0))
  const totalAberto = arredondarCentavos(totalNum - travado)
  const somaAberta = arredondarCentavos(linhas.filter((l) => l.editavel).reduce((s, l) => s + l.valor, 0))
  const diferenca = arredondarCentavos(totalAberto - somaAberta) // positivo: faltam R$; negativo: sobram R$
  const somaPercentual = casas(
    linhas.filter((l) => l.editavel).reduce((s, l) => s + (Number(l.percentual) || 0), 0),
    4
  )
  const alvoPercentual = totalNum > 0 ? casas((totalAberto / totalNum) * 100, 4) : 0
  return {
    linhas,
    manual,
    travado,
    totalAberto,
    somaAberta,
    diferenca,
    somaPercentual,
    alvoPercentual,
    ok: !manual || (totalAberto >= 0 && Math.abs(diferenca) <= CENTAVO + 1e-9),
    excedeTravado: totalAberto < 0,
  }
}

// Mensagem de erro da soma (null se fecha), no mesmo texto do backend.
export function erroDaDivisao(calculo, dinheiro) {
  if (!calculo.manual || calculo.ok) return null
  if (calculo.excedeTravado) return `O valor da rubrica é menor que o já alocado em etapas encerradas (${dinheiro(calculo.travado)}).`
  return `A divisão entre as etapas deve somar ${calculo.alvoPercentual.toLocaleString('pt-BR')}% da rubrica; a soma atual é ${calculo.somaPercentual.toLocaleString('pt-BR')}% (${calculo.diferenca > 0 ? 'faltam' : 'sobram'} ${dinheiro(Math.abs(calculo.diferenca))}).`
}

// O que vai no payload (`fatias`): uma entrada por etapa aberta, com o percentual da rubrica.
export const fatiasParaPayload = (divisao) =>
  (divisao?.linhas ?? []).map((l) => ({ etapaFinanceiroId: l.etapaFinanceiroId, percentual: Number(l.percentual) || 0 }))

// Estado inicial ao ligar a distribuição manual: parte da divisão que a rubrica tem agora (gravada ou automática).
export function linhasIniciais(total, etapasDoProjeto, fatiasDaRubrica) {
  const base = calcularDivisao(total, etapasDoProjeto, fatiasDaRubrica, { manual: false })
  const abertas = base.linhas.filter((l) => l.editavel)
  const gravadas = abertas.every((l) => l.fatia)
  return abertas.map((l) => ({
    etapaFinanceiroId: l.etapa.id,
    percentual: String(percentualDoValor(total, gravadas ? l.fatia.valorBase : l.valor)),
  }))
}

// Estado do formulário de uma rubrica que já tem divisão manual (alguma fatia ajustada à mão); undefined se é automática.
export function divisaoDaRubrica(rubrica, etapasDoProjeto, fatiasDaRubrica) {
  if (!(fatiasDaRubrica ?? []).some((f) => f.ajustadoManualmente)) return undefined
  return { manual: true, linhas: linhasIniciais(rubrica.valorOrcado, etapasDoProjeto, fatiasDaRubrica) }
}

// Mudou o valor total com a divisão manual ligada: mantém os percentuais. Com etapas encerradas, a parte das abertas
// (em % do total) muda de tamanho; as abertas acompanham, na mesma proporção.
export function reescalarLinhas(linhas, totalAntes, totalDepois, etapasDoProjeto, fatiasDaRubrica) {
  if (!(Number(totalAntes) > 0) || !(Number(totalDepois) > 0)) return linhas
  const travadoAntes = calcularDivisao(totalAntes, etapasDoProjeto, fatiasDaRubrica, { manual: true, linhas }).travado
  const antes = ((Number(totalAntes) - travadoAntes) / Number(totalAntes)) * 100
  const depois = ((Number(totalDepois) - travadoAntes) / Number(totalDepois)) * 100
  if (!(antes > 0) || antes === depois) return linhas
  return linhas.map((l) => ({ ...l, percentual: String(casas((Number(l.percentual) || 0) * (depois / antes), 6)) }))
}
