import { ApiError } from '../client'
import { arredondarCentavos, dividirPorEtapas } from '../../data/financeiro'
import { tabelas } from './crud'

// Divisão manual da rubrica entre as etapas financeiras, como o RubricaEtapaService do backend (planejar_manual,
// planejar_reescala, aplicar_plano). `fatias` do corpo: [{ etapaFinanceiroId, percentual | valor }] somando 100% da rubrica.
const CENTAVO = 0.01
const dinheiro = (v) => `R$ ${v.toFixed(2)}`
const ordenadas = (projetoId) => tabelas.etapasFinanceiro.filter((e) => e.projetoId === projetoId).sort((a, b) => a.numero - b.numero)
const fechada = (e) => e.status === 'encerrada'
const fatiaDe = (rubricaId, etapaId) => tabelas.rubricasEtapa.find((f) => f.rubricaId === rubricaId && f.etapaFinanceiroId === etapaId)
const falha = (mensagem) => new ApiError(422, mensagem)

export const ehManual = (rubricaId) => tabelas.rubricasEtapa.some((f) => f.rubricaId === rubricaId && f.ajustadoManualmente)

function travados(rubricaId, total, etapas) {
  const automaticas = new Map(dividirPorEtapas(total, etapas).map((f) => [f.etapaFinanceiroId, f.valorBase]))
  const mapa = new Map()
  for (const e of etapas.filter(fechada)) {
    const f = rubricaId ? fatiaDe(rubricaId, e.id) : null
    mapa.set(e.id, f ? Number(f.valorBase) : (automaticas.get(e.id) ?? 0))
  }
  return mapa
}
const soma = (valores) => [...valores].reduce((s, v) => s + v, 0)

export function planejarManual(rubricaId, total, projetoId, itens) {
  const etapas = ordenadas(projetoId)
  const valorTotal = Number(total) || 0
  const ids = itens.map((i) => i.etapaFinanceiroId)
  if (new Set(ids).size !== ids.length) throw falha('Há etapas repetidas na distribuição da rubrica.')
  for (const item of itens) {
    if ((item.percentual == null) === (item.valor == null)) throw falha('Informe o percentual ou o valor da fatia, e apenas um deles.')
    const etapa = etapas.find((e) => e.id === item.etapaFinanceiroId)
    if (!etapa) throw falha(`A etapa financeira '${item.etapaFinanceiroId}' não pertence ao projeto da rubrica.`)
    if (fechada(etapa)) throw falha(`A Etapa ${etapa.numero} está encerrada: reabra-a para alterar a parte da rubrica nela.`)
  }
  const abertas = etapas.filter((e) => !fechada(e))
  const faltam = abertas.filter((e) => !ids.includes(e.id)).map((e) => `Etapa ${e.numero}`)
  if (faltam.length) throw falha(`Informe a parte de todas as etapas abertas (faltam: ${faltam.join(', ')}).`)

  const fixos = travados(rubricaId, valorTotal, etapas)
  const totalAberto = valorTotal - soma(fixos.values())
  if (totalAberto < 0)
    throw falha(
      `O valor da rubrica (${dinheiro(valorTotal)}) é menor que o já alocado em etapas encerradas (${dinheiro(soma(fixos.values()))}).`
    )

  const exatos = new Map(
    itens.map((i) => [i.etapaFinanceiroId, i.valor != null ? Number(i.valor) : (valorTotal * Number(i.percentual)) / 100])
  )
  const somaExata = soma(exatos.values())
  if (Math.abs(somaExata - totalAberto) > CENTAVO + 1e-9) {
    const pct = valorTotal > 0 ? (somaExata / valorTotal) * 100 : 0
    const alvo = valorTotal > 0 ? (totalAberto / valorTotal) * 100 : 0
    throw falha(
      `A divisão entre as etapas deve somar ${alvo.toFixed(2)}% da rubrica; a soma atual é ${pct.toFixed(2)}% (${somaExata < totalAberto ? 'faltam' : 'sobram'} ${dinheiro(Math.abs(totalAberto - somaExata))}).`
    )
  }
  const valores = new Map([...exatos].map(([id, v]) => [id, arredondarCentavos(v)]))
  const ultima = abertas.at(-1)
  if (ultima) valores.set(ultima.id, arredondarCentavos(valores.get(ultima.id) + (totalAberto - soma(valores.values()))))
  return new Map([...fixos, ...valores])
}

// null quando as etapas já não batem com as fatias (aí a divisão volta ao automático).
export function planejarReescala(rubricaId, novoTotal, projetoId) {
  const etapas = ordenadas(projetoId)
  const valorTotal = Number(novoTotal) || 0
  if (etapas.some((e) => !fatiaDe(rubricaId, e.id))) return null
  const fixos = new Map(etapas.filter(fechada).map((e) => [e.id, Number(fatiaDe(rubricaId, e.id).valorBase)]))
  const abertas = etapas.filter((e) => !fechada(e))
  const totalAberto = valorTotal - soma(fixos.values())
  if (totalAberto < 0)
    throw falha(
      `O novo valor da rubrica (${dinheiro(valorTotal)}) é menor que o já alocado em etapas encerradas (${dinheiro(soma(fixos.values()))}).`
    )
  if (abertas.length === 0) return fixos
  const antigo = soma(abertas.map((e) => Number(fatiaDe(rubricaId, e.id).valorBase)))
  const valores = new Map(
    abertas.map((e) => [
      e.id,
      arredondarCentavos(totalAberto * (antigo > 0 ? Number(fatiaDe(rubricaId, e.id).valorBase) / antigo : 1 / abertas.length)),
    ])
  )
  valores.set(abertas.at(-1).id, arredondarCentavos(valores.get(abertas.at(-1).id) + (totalAberto - soma(valores.values()))))
  return new Map([...fixos, ...valores])
}

// Grava o plano: abertas ficam marcadas como ajustadas à mão (`manual`); as encerradas não mudam.
export function aplicarPlano(rubrica, plano, manual, novoId, agora) {
  for (const etapa of ordenadas(rubrica.projetoId)) {
    const existente = fatiaDe(rubrica.id, etapa.id)
    if (existente) {
      if (!fechada(etapa)) Object.assign(existente, { valorBase: plano.get(etapa.id), ajustadoManualmente: manual, atualizadoEm: agora() })
    } else {
      tabelas.rubricasEtapa.push({
        id: novoId(),
        rubricaId: rubrica.id,
        etapaFinanceiroId: etapa.id,
        valorBase: plano.get(etapa.id),
        sobraRecebida: 0,
        ajustadoManualmente: manual && !fechada(etapa),
        criadoEm: agora(),
        atualizadoEm: agora(),
      })
    }
  }
}
