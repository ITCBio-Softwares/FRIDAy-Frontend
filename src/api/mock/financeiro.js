import { ApiError } from '../client'
import { arredondarCentavos, somarValores } from '../../data/financeiro'
import { formatarData } from '../../data/formatadores'
import { caraterValidoParaEscopo } from '../../data/limiares'
import { achar, agora, crud, dividirRubricaPorEtapas, excluir, fatiasDaEtapa, ler, naoEncontrado, tabelas, temDeducoes } from './crud'

// Encerrar/reabrir etapa financeira: únicas rotas que não são CRUD genérico. Repassa o saldo ATUAL de cada rubrica (aprovado da etapa − pago,
// pode ser negativo — reduz a etapa seguinte, estouro de uma rubrica reduz a mesma rubrica) pra `sobraRecebida` da fatia
// correspondente na próxima etapa (mesma rubrica), pulando as marcadas `ajustadoManualmente`.
function proximaEtapa(etapaFinanceiroId) {
  const atual = achar('etapasFinanceiro', etapaFinanceiroId)
  const doProjeto = tabelas.etapasFinanceiro.filter((ef) => ef.projetoId === atual.projetoId).sort((a, b) => a.numero - b.numero)
  return doProjeto.find((ef) => ef.numero === atual.numero + 1) ?? null
}

// Só os lançamentos ativos e PAGOS: é o que o backend real desconta no saldo da etapa ao encerrar e no resumo.
const pagoDaFatia = (re) =>
  tabelas.deducoes
    .filter((d) => d.rubricaEtapaId === re.id && d.ativo !== false && d.situacaoFinanceira === 'PAGO')
    .reduce((s, d) => s + Number(d.valor ?? 0), 0)
const saldoAtualDaFatia = (re) => Number(re.valorBase ?? 0) + Number(re.sobraRecebida ?? 0) - pagoDaFatia(re)

// GET /etapas-financeiro/{id}/resumo: totais e uma linha por rubrica da etapa; `deduzido` (= `executado`) e `saldo`
// contam só o que já foi pago.
export function resumoEtapaFinanceiro(id) {
  const etapa = achar('etapasFinanceiro', id)
  if (!etapa) throw naoEncontrado()
  const rubricas = fatiasDaEtapa(id).map((re) => {
    const rubrica = achar('rubricas', re.rubricaId)
    const valorBase = Number(re.valorBase ?? 0)
    const sobraRecebida = Number(re.sobraRecebida ?? 0)
    const deduzido = arredondarCentavos(pagoDaFatia(re))
    const orcado = arredondarCentavos(valorBase + sobraRecebida)
    return {
      rubricaId: re.rubricaId,
      rubricaEtapaId: re.id,
      nome: rubrica?.nome ?? 'Rubrica',
      categoria: rubrica?.categoria ?? '',
      valorBase,
      sobraRecebida,
      orcado,
      deduzido,
      executado: deduzido,
      saldo: arredondarCentavos(orcado - deduzido),
    }
  })
  const soma = (campo) => arredondarCentavos(somarValores(rubricas, campo))
  const totais = {
    valorBase: soma('valorBase'),
    sobraRecebida: soma('sobraRecebida'),
    orcado: soma('orcado'),
    deduzido: soma('deduzido'),
    executado: soma('executado'),
    saldo: soma('saldo'),
  }
  return { etapa: ler('etapasFinanceiro', etapa), totais, rubricas }
}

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
      throw new ApiError(
        400,
        `A soma da distribuição (R$ ${soma.toFixed(2)}) não confere com o saldo disponível da etapa (R$ ${saldoTotal.toFixed(2)}).`
      )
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
  const repasse =
    etapa.repasse ??
    fatiasDaEtapa(id).map((re) => ({ rubricaId: re.rubricaId, valor: Number(etapa.sobraRepassada) ? saldoAtualDaFatia(re) : 0 }))
  if (seguinte) {
    for (const r of repasse) {
      const alvo = tabelas.rubricasEtapa.find((x) => x.etapaFinanceiroId === seguinte.id && x.rubricaId === r.rubricaId)
      if (alvo) alvo.sobraRecebida = Math.max(0, arredondarCentavos(Number(alvo.sobraRecebida ?? 0) - Number(r.valor ?? 0)))
    }
  }
  Object.assign(etapa, { status: 'aberta', sobraRepassada: 0, saldoFinal: null, repasse: [], encerradaEm: null, encerradaPor: null })
  return ler('etapasFinanceiro', etapa)
}

// POST /etapas-financeiro/sincronizar (EtapaFinanceiroSincronizador do backend): grava de uma vez o conjunto de
// etapas de um projeto. É a única rota de escrita das etapas (criar, editar e excluir uma a uma não existem mais).
// Valida o lote inteiro antes de gravar (nada é gravado se alguma regra falhar), apaga as etapas omitidas
// (409 se tiverem deduções) e cria ou atualiza as demais, casando por `id` e, na falta dele, por `numero`.
const centavos = (v) => Math.round(Number(v ?? 0) * 100)
const textoDecimal = (c) => (c / 100).toFixed(2)

function validarLoteDeEtapas(projeto, etapas) {
  if (etapas.length > 0) {
    const soma = etapas.reduce((s, e) => s + centavos(e.valorDistribuido), 0)
    if (soma !== centavos(projeto.valorOrcado)) {
      throw new ApiError(
        400,
        `A soma das etapas (${textoDecimal(soma)}) precisa ser igual ao valor aprovado do projeto (${textoDecimal(centavos(projeto.valorOrcado))}).`
      )
    }
  }
  const numeros = etapas.map((e) => e.numero)
  if (new Set(numeros).size !== numeros.length) {
    throw new ApiError(400, 'Existem etapas com números duplicados. Cada etapa deve ter um número único.')
  }
  etapas.forEach((e, i) => {
    const { numero: n, dataInicio: inicio, dataFim: fim } = e
    if (inicio && fim && fim < inicio) throw new ApiError(400, `O término da etapa ${n} não pode ser antes do início dela.`)
    if (inicio && projeto.dataInicio && inicio < projeto.dataInicio) {
      throw new ApiError(
        400,
        `O início da etapa ${n} (${formatarData(inicio)}) não pode ser anterior ao início da vigência do projeto (${formatarData(projeto.dataInicio)}).`
      )
    }
    if (fim && projeto.dataFim && fim > projeto.dataFim) {
      throw new ApiError(
        400,
        `O término da etapa ${n} (${formatarData(fim)}) não pode ser posterior ao término da vigência do projeto (${formatarData(projeto.dataFim)}).`
      )
    }
    const anterior = etapas[i - 1]
    if (anterior?.dataFim && inicio && inicio < anterior.dataFim) {
      throw new ApiError(
        400,
        `O início da etapa ${n} (${formatarData(inicio)}) não pode ser anterior ao término da etapa anterior ${anterior.numero} (${formatarData(anterior.dataFim)}).`
      )
    }
  })
}

export function sincronizarEtapasFinanceiro(corpo = {}) {
  const projeto = achar('projetos', corpo.projetoId)
  if (!projeto) throw new ApiError(404, `Projeto com ID '${corpo.projetoId}' não encontrado.`)

  const campos = {}
  ;(corpo.etapas ?? []).forEach((e, i) => {
    if (e.valorDistribuido == null) campos[`etapas.${i}.valorDistribuido`] = 'Field required'
    else if (Number(e.valorDistribuido) < 0) campos[`etapas.${i}.valorDistribuido`] = 'Input should be greater than or equal to 0'
    if (e.numero != null && !(Number(e.numero) >= 1)) campos[`etapas.${i}.numero`] = 'Input should be greater than or equal to 1'
    if (e.dataInicio && e.dataFim && e.dataFim < e.dataInicio)
      campos[`etapas.${i}.dataFim`] = 'O término de uma etapa não pode ser antes do início dela.'
  })
  if (Object.keys(campos).length > 0) throw new ApiError(422, 'Alguns campos estão inválidos.', campos)

  const lote = (corpo.etapas ?? []).map((e, i) => ({ ...e, numero: e.numero ?? i + 1 })).sort((a, b) => a.numero - b.numero)
  validarLoteDeEtapas(projeto, lote)

  const existentes = tabelas.etapasFinanceiro.filter((e) => e.projetoId === projeto.id)
  // Estrutura das etapas antes do lote (quais e quanto cada uma recebe): se mudar, a divisão manual das rubricas volta ao automático.
  const estrutura = (lista) =>
    lista
      .map((e) => `${e.id}:${Number(e.valorDistribuido ?? 0)}`)
      .sort()
      .join('|')
  const estruturaAntes = estrutura(existentes)
  const idsDoLote = new Set(lote.map((e) => e.id).filter(Boolean))
  const numerosDoLote = new Set(lote.map((e) => e.numero))
  for (const etapa of existentes) {
    if (idsDoLote.has(etapa.id) || numerosDoLote.has(etapa.numero)) continue
    if (temDeducoes(etapa.id)) {
      throw new ApiError(409, `Não é possível remover a etapa ${etapa.numero} pois ela já possui lançamentos ou deduções vinculadas.`)
    }
    excluir('etapasFinanceiro', etapa)
  }

  const salvas = lote.map((e) => {
    const dados = { numero: e.numero, dataInicio: e.dataInicio ?? null, dataFim: e.dataFim ?? null, valorDistribuido: e.valorDistribuido }
    const atual = existentes.find((x) => x.id === e.id) ?? existentes.find((x) => x.numero === e.numero)
    return atual
      ? crud('PUT', 'etapasFinanceiro', atual.id, dados)
      : crud('POST', 'etapasFinanceiro', undefined, { projetoId: projeto.id, ...dados })
  })
  // Como o EtapaFinanceiroSincronizador: depois de gravar o lote, recalcula as fatias de todas as rubricas ativas do projeto.
  // A divisão manual só é descartada quando as etapas mudaram; salvar o projeto sem mexer nelas a preserva.
  const preservarManual = estruturaAntes === estrutura(tabelas.etapasFinanceiro.filter((e) => e.projetoId === projeto.id))
  for (const rubrica of tabelas.rubricas.filter((r) => r.projetoId === projeto.id && r.ativo !== false))
    dividirRubricaPorEtapas(rubrica, { preservarManual })
  return salvas
}

// PUT /limiares/projeto/{id}/sincronizar (LimiarProjetoService do backend): único jeito de gravar limiares, de qualquer
// escopo (PROJETO, RUBRICA, META, ETAPA, PRODUTO ou DEDUCAO). Itens com `id` atualizam; sem `id` criam. O que ficar de
// fora da lista não muda (para inativar, mande o item com `ativo: false`). Valida o lote antes de gravar: 404 se o
// projeto não existe; 422 para id repetido, que não é deste projeto ou com escopo/alvo diferente do gravado; 400 para
// `escopoId` ausente, alvo de outro projeto ou combinação escopo x caráter que nenhum monitor avalia.
export function sincronizarLimiaresDoProjeto(projetoId, corpo = {}) {
  if (!achar('projetos', projetoId)) throw new ApiError(404, `Projeto com ID '${projetoId}' não encontrado.`)
  const itens = corpo.limiares ?? []
  const doProjeto = tabelas.limiares.filter((l) => l.projetoId === projetoId)
  const vistos = new Set()
  for (const item of itens) {
    const escopo = item.escopo ?? 'PROJETO'
    if (escopo === 'PROJETO' && item.escopoId)
      throw new ApiError(422, "O campo 'escopo_id' não deve ser informado quando o escopo é PROJETO.")
    if (!item.id) continue
    if (vistos.has(item.id)) throw new ApiError(422, `ID de limiar duplicado no payload: '${item.id}'.`)
    vistos.add(item.id)
    if (!doProjeto.some((l) => l.id === item.id)) {
      throw new ApiError(422, `Limiar com ID '${item.id}' não pertence a este projeto ou não existe.`)
    }
  }
  for (const item of itens) {
    const escopo = item.escopo ?? 'PROJETO'
    const existente = item.id ? doProjeto.find((l) => l.id === item.id) : null
    if (existente) {
      if (escopo !== existente.escopo || (item.escopoId ?? null) !== (existente.escopoId ?? null)) {
        throw new ApiError(422, `O escopo e o alvo do limiar '${item.id}' não podem ser alterados.`)
      }
    }
    if (item.carater && !caraterValidoParaEscopo(escopo, item.carater)) {
      throw new ApiError(400, `O caráter ${item.carater} não é suportado para limiares de escopo ${escopo}.`)
    }
    if (!existente && escopo !== 'PROJETO') conferirAlvoDoLimiar(projetoId, escopo, item.escopoId)
  }
  return itens.map((item) => {
    const dados = { nome: item.nome, valor: item.valor, carater: item.carater, cor: item.cor, ativo: item.ativo ?? true }
    return item.id
      ? crud('PUT', 'limiares', item.id, dados)
      : crud('POST', 'limiares', undefined, { ...dados, projetoId, escopo: item.escopo ?? 'PROJETO', escopoId: item.escopoId ?? null })
  })
}

// validar_escopo_projeto do backend: o alvo precisa existir e ser deste projeto.
function conferirAlvoDoLimiar(projetoId, escopo, escopoId) {
  if (!escopoId) throw new ApiError(400, `O campo 'escopo_id' é obrigatório quando o escopo é ${escopo}.`)
  const projetoDo = {
    RUBRICA: (r) => r.projetoId,
    META: (m) => m.projetoId,
    PRODUTO: (p) => p.projetoId,
    ETAPA: (e) => achar('metas', e.metaId)?.projetoId,
    DEDUCAO: (d) => achar('rubricas', achar('rubricasEtapa', d.rubricaEtapaId)?.rubricaId ?? d.rubricaId)?.projetoId,
  }[escopo]
  const tabela = { RUBRICA: 'rubricas', META: 'metas', PRODUTO: 'produtos', ETAPA: 'etapas', DEDUCAO: 'deducoes' }[escopo]
  const alvo = achar(tabela, escopoId)
  if (!alvo) throw new ApiError(404, `Alvo '${escopoId}' do escopo ${escopo} não encontrado.`)
  if (projetoDo(alvo) !== projetoId) throw new ApiError(400, `O alvo '${escopoId}' não pertence a este projeto.`)
}
