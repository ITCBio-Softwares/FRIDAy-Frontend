import { ApiError } from '../client'
import { arredondarCentavos, somarValores } from '../../data/financeiro'
import { achar, agora, deduzidoDaRubricaEtapa, fatiasDaEtapa, ler, naoEncontrado, tabelas } from './crud'

// Encerrar/reabrir etapa financeira: únicas rotas que não são CRUD genérico (ver proposta em
// docs/propostas/PROPOSTA_ROTAS_FINANCEIRO.md). Repassa o saldo ATUAL de cada rubrica (orçado da etapa − deduzido,
// pode ser negativo — reduz a etapa seguinte, mesma convenção do documento) pra `sobraRecebida` da fatia
// correspondente na próxima etapa (mesma rubrica), pulando as marcadas `ajustadoManualmente`.
function proximaEtapa(etapaFinanceiroId) {
  const atual = achar('etapasFinanceiro', etapaFinanceiroId)
  const doProjeto = tabelas.etapasFinanceiro.filter((ef) => ef.projetoId === atual.projetoId).sort((a, b) => a.numero - b.numero)
  return doProjeto.find((ef) => ef.numero === atual.numero + 1) ?? null
}

const saldoAtualDaFatia = (re) => Number(re.valorBase ?? 0) + Number(re.sobraRecebida ?? 0) - deduzidoDaRubricaEtapa(re.id)

// Encerra a etapa: registra o saldo final (soma do saldo de cada rubrica nela) e, se houver próxima etapa e a
// pessoa pediu (`repassar`), soma `distribuicao` ([{ rubricaId, valor }]) às fatias da próxima — a soma dos
// valores tem que fechar com o saldo (pode ser igual entre as rubricas ou editada à mão, decisão da tela).
// Sem corpo, repassa o saldo de cada rubrica para a mesma rubrica na etapa seguinte. Última etapa: nada a
// repassar; o saldo fica registrado como saldo final do projeto (`saldoFinal`).
export function encerrarEtapaFinanceiro(id, corpo = {}) {
  const etapa = achar('etapasFinanceiro', id)
  if (!etapa) throw naoEncontrado()
  if (etapa.status === 'encerrada') throw new ApiError(400, 'Esta etapa já está encerrada.')
  const seguinte = proximaEtapa(id)
  const fatias = fatiasDaEtapa(id)
  const saldoTotal = arredondarCentavos(fatias.reduce((s, re) => s + saldoAtualDaFatia(re), 0))

  const repassar = seguinte ? corpo.repassar !== false : false
  let repasse = []
  if (repassar) {
    repasse = corpo.distribuicao ?? fatias.map((re) => ({ rubricaId: re.rubricaId, valor: arredondarCentavos(saldoAtualDaFatia(re)) }))
    const soma = arredondarCentavos(somarValores(repasse, 'valor'))
    if (Math.abs(soma - saldoTotal) > 0.01) {
      throw new ApiError(400, `A distribuição do saldo precisa somar ${saldoTotal.toFixed(2)} (soma recebida: ${soma.toFixed(2)}).`)
    }
    for (const r of repasse) {
      const alvo = tabelas.rubricasEtapa.find((x) => x.etapaFinanceiroId === seguinte.id && x.rubricaId === r.rubricaId)
      if (!alvo) throw new ApiError(400, 'Uma das rubricas não tem fatia na etapa seguinte.')
      alvo.sobraRecebida = arredondarCentavos(Number(alvo.sobraRecebida ?? 0) + Number(r.valor ?? 0))
    }
  }

  Object.assign(etapa, {
    status: 'encerrada',
    sobraRepassada: repassar ? saldoTotal : 0,
    saldoFinal: saldoTotal,
    repasse,
    encerradaEm: agora(),
    encerradaPor: 'Usuário Financeiro (mock)',
  })
  return ler('etapasFinanceiro', etapa)
}

// Reabre a etapa e desfaz o repasse que ela fez. Sem escolha de cascata (o backend real não aceita corpo
// nem pergunta): se a seguinte também estiver encerrada, reabre ela primeiro, sempre — mesmo que já tenha
// deduções lançadas em cima do repasse (o backend real também não bloqueia esse caso).
export function reabrirEtapaFinanceiro(id) {
  const etapa = achar('etapasFinanceiro', id)
  if (!etapa) throw naoEncontrado()
  if (etapa.status !== 'encerrada') throw new ApiError(400, 'Esta etapa não está encerrada.')
  const seguinte = proximaEtapa(id)
  if (seguinte?.status === 'encerrada') reabrirEtapaFinanceiro(seguinte.id)
  // Desfaz o repasse: tira de volta, das fatias da etapa seguinte, o que ESTA etapa tinha somado — sem deixar
  // negativo (se a seguinte já tiver sido reduzida por outro ajuste, o desfazimento só zera, não inverte).
  const repasse = etapa.repasse ?? fatiasDaEtapa(id).map((re) => ({ rubricaId: re.rubricaId, valor: Number(etapa.sobraRepassada) ? saldoAtualDaFatia(re) : 0 }))
  if (seguinte) {
    for (const r of repasse) {
      const alvo = tabelas.rubricasEtapa.find((x) => x.etapaFinanceiroId === seguinte.id && x.rubricaId === r.rubricaId)
      if (alvo) alvo.sobraRecebida = Math.max(0, arredondarCentavos(Number(alvo.sobraRecebida ?? 0) - Number(r.valor ?? 0)))
    }
  }
  Object.assign(etapa, { status: 'aberta', sobraRepassada: 0, saldoFinal: null, repasse: [], encerradaEm: null, encerradaPor: null })
  return ler('etapasFinanceiro', etapa)
}

// Devolve à etapa anterior (a que encerrou e repassou) o saldo negativo que uma fatia recebeu dela — pra quando
// a pessoa decide que o estouro de orçamento fica registrado na etapa que o causou, em vez de reduzir a etapa
// seguinte. Só vale para `sobraRecebida` negativa (devolver uma sobra positiva poderia deixar a fatia sem
// orçamento pro que já foi deduzido nela, então essa ação não existe). Zera a `sobraRecebida` aqui e também o
// valor correspondente no `repasse` guardado na etapa anterior, pra reabri-la depois não descontar de novo.
export function devolverSaldoNegativo(rubricaEtapaId) {
  const fatia = achar('rubricasEtapa', rubricaEtapaId)
  if (!fatia) throw naoEncontrado()
  if (Number(fatia.sobraRecebida ?? 0) >= 0) {
    throw new ApiError(400, 'Esta fatia não tem saldo negativo herdado de outra etapa para devolver.')
  }
  const etapa = achar('etapasFinanceiro', fatia.etapaFinanceiroId)
  if (etapa.status === 'encerrada') {
    throw new ApiError(409, `A Etapa ${etapa.numero} já foi encerrada — reabra-a antes de devolver o saldo recebido.`)
  }
  const anterior = tabelas.etapasFinanceiro.find((ef) => ef.projetoId === etapa.projetoId && ef.numero === etapa.numero - 1)
  if (anterior?.repasse) anterior.repasse = anterior.repasse.map((r) => (r.rubricaId === fatia.rubricaId ? { ...r, valor: 0 } : r))
  fatia.sobraRecebida = 0
  return ler('rubricasEtapa', fatia)
}
