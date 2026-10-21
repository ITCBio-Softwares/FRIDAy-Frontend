// Cálculos compartilhados do modelo financeiro novo (conta, etapas financeiras, rubrica-etapa) — ver
// docs/ADAPTACAO_FINANCEIRO.md e docs/propostas/PROPOSTA_ROTAS_FINANCEIRO.md.
import { hojeLocal } from './dados'

// Dinheiro sempre com 2 casas: evita o resíduo de ponto flutuante (0,1 + 0,2) nas somas e divisões.
export const arredondarCentavos = (v) => Math.round(v * 100) / 100

// Soma `campo` de cada item da lista (ausente ou nulo conta como 0).
export const somarValores = (lista, campo) => lista.reduce((soma, item) => soma + Number(item[campo] ?? 0), 0)

// Divide `valorTotal` (de uma rubrica geral) proporcionalmente entre as etapas financeiras do projeto, pela
// fatia que cada etapa tem na soma de todas (`valorDistribuido`), arredondado pra 2 casas — a diferença de
// centavos cai na última etapa, pra soma sempre fechar com o total exato (seção "Arredondamento"). Usada
// tanto no preview do formulário de rubrica (DivisaoPorEtapa, em PreviasDoFormulario.jsx) quanto de verdade ao salvar
// (PaginaFormulario.jsx, criarOuAtualizarRubricasEtapa).
export function dividirPorEtapas(valorTotal, etapasFinanceiro) {
  const etapas = [...(etapasFinanceiro ?? [])].sort((a, b) => a.numero - b.numero)
  const somaDistribuida = somarValores(etapas, 'valorDistribuido')
  if (etapas.length === 0 || somaDistribuida <= 0) return []

  const fatias = etapas.map((e) => {
    const proporcao = Number(e.valorDistribuido ?? 0) / somaDistribuida
    return { etapaFinanceiroId: e.id, valorBase: arredondarCentavos(valorTotal * proporcao) }
  })
  const somaFatias = fatias.reduce((s, f) => s + f.valorBase, 0)
  const diferenca = arredondarCentavos(valorTotal - somaFatias)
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

// Status de uma etapa financeira como a pessoa lê: "aberta" até a data de fim da vigência, "encerrada" depois
// dela — ou antes, se alguém a encerrou manualmente (botão "Encerrar etapa"). `pendenteRepasse` marca a etapa
// que já passou da data mas ainda não foi formalmente encerrada (é o encerramento que repassa o saldo).
// `hoje` em AAAA-MM-DD. Etapa sem data de fim só encerra manualmente.
export function statusDaEtapa(etapa, hoje = hojeLocal()) {
  if (etapa.status === 'encerrada') return { valor: 'encerrada', manual: true, pendenteRepasse: false }
  const venceu = Boolean(etapa.dataFim) && etapa.dataFim < hoje
  return { valor: venceu ? 'encerrada' : 'aberta', manual: false, pendenteRepasse: venceu }
}

// Situação para exibição: `encerrada` (encerrada manualmente ou com a vigência vencida), `atual` (hoje está dentro da
// vigência) ou `aberta` (ainda não começou). Sem datas, a etapa não encerrada conta como `atual`.
export function situacaoDaEtapa(etapa, hoje = hojeLocal()) {
  if (statusDaEtapa(etapa, hoje).valor === 'encerrada') return 'encerrada'
  return etapa.dataInicio && etapa.dataInicio > hoje ? 'aberta' : 'atual'
}

// Divide `total` em `n` partes iguais, em centavos; a diferença de arredondamento cai na última parte para a
// soma fechar exata (mesma convenção de dividirPorEtapas). Aceita total negativo.
export function distribuirIgualmente(total, n) {
  if (!(n > 0)) return []
  const centavos = Math.round(total * 100)
  const base = Math.trunc(centavos / n)
  const partes = Array(n).fill(base)
  partes[n - 1] += centavos - base * n
  return partes.map((c) => c / 100)
}

// A etapa em que "estamos": a que contém a data de hoje na vigência; senão a primeira ainda aberta (por número);
// senão a última. `null` sem etapas. É a sugestão ao lançar uma dedução a partir de uma rubrica geral.
export function etapaAtual(etapas, hoje = hojeLocal()) {
  const ordenadas = [...(etapas ?? [])].sort((a, b) => a.numero - b.numero)
  return (
    ordenadas.find((e) => e.status !== 'encerrada' && (!e.dataInicio || hoje >= e.dataInicio) && (!e.dataFim || hoje <= e.dataFim)) ??
    ordenadas.find((e) => e.status !== 'encerrada') ??
    ordenadas.at(-1) ??
    null
  )
}

// As "fatias" que o formulário de dedução oferece: uma opção por rubrica-etapa, "Equipamentos — Etapa 2 (PROJ-01)".
// Projeto com uma etapa só (a Etapa Única) mostra só a rubrica, sem o nome da etapa. Cada fatia traz o `saldo`.
export function montarFatias({ rubricas = [], etapasFinanceiro = [], rubricasEtapa = [] }) {
  const rubricaPorId = new Map(rubricas.map((r) => [r.id, r]))
  const etapaPorId = new Map(etapasFinanceiro.map((e) => [e.id, e]))
  const etapasPorProjeto = new Map()
  for (const e of etapasFinanceiro) etapasPorProjeto.set(e.projetoId, (etapasPorProjeto.get(e.projetoId) ?? 0) + 1)

  return rubricasEtapa
    .map((re) => {
      const rubrica = rubricaPorId.get(re.rubricaId)
      const etapa = etapaPorId.get(re.etapaFinanceiroId)
      if (!rubrica || !etapa) return null
      const comEtapa = (etapasPorProjeto.get(etapa.projetoId) ?? 0) > 1
      const nome = `${rubrica.nome}${comEtapa ? ` — Etapa ${etapa.numero}` : ''}`
      return {
        id: re.id,
        rubricaId: rubrica.id,
        projetoId: etapa.projetoId,
        etapaFinanceiroId: etapa.id,
        numeroEtapa: etapa.numero,
        rotulo: rubrica.projeto ? `${nome} (${rubrica.projeto})` : nome,
        saldo: saldoDaRubricaEtapa(re),
        nomeRubrica: rubrica.nome,
        // Etapa encerrada (ação manual "Encerrar etapa", não só vencida): não dá pra lançar dedução nela —
        // ver o filtro em PaginaFormulario.jsx e a trava equivalente no mock (handler.js).
        etapaEncerrada: etapa.status === 'encerrada',
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.nomeRubrica.localeCompare(b.nomeRubrica, 'pt-BR') || a.numeroEtapa - b.numeroEtapa)
}
