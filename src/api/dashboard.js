import { api } from './client'
import { dinheiro, listarTudo, porId, soAtivos } from './colecoes'
import { categoriaRubricaOpcoes, rotuloProjeto } from '../data/dados'

// Números do Dashboard. O backend ainda não tem GET /dashboard: enquanto a rota não existir (404/405/501),
// os números são calculados aqui a partir das listas. Quando existir, a resposta dele é usada.

// docs/files/PADROES_DE_PROJETO.md (Factory do dashboard) propõe: KPIs { totalOrcado, totalExecutado,
// saldoGlobal, taxaExecucao }, distribuição por financiador [{ financiador, valor, percentual }] e
// curva S [{ competencia, previstoAcum, realAcum }]. O schema ainda não existe; aceitamos esses
// nomes e os que as telas usavam antes.
function adaptarDashboard(r = {}) {
  const kpis = r.kpis ?? r
  return {
    saldoGlobal: dinheiro(kpis.saldoGlobal),
    totalExecutado: dinheiro(kpis.totalExecutado),
    totalOrcado: dinheiro(kpis.totalOrcado),
    distribuicaoFinanciadores: (r.distribuicaoFinanciadores ?? r.distribuicao ?? []).map((f) => ({
      nome: f.nome ?? f.financiador,
      valor: Number(f.valor),
    })),
    // Orçado x executado por projeto [{ projetoId, projeto, orcado, executado }].
    execucaoPorProjeto: (r.execucaoPorProjeto ?? []).map((t) => ({
      projetoId: t.projetoId,
      projeto: t.projeto,
      orcado: Number(t.orcado),
      executado: Number(t.executado),
    })),
    // Deduções por mês e por categoria da rubrica (gráfico Deduções ocorridas por mês): visão geral do
    // recorte e uma por projeto, para o toggle da tela.
    deducoesPorMes: {
      dados: r.deducoesPorMes?.dados ?? [],
      categorias: r.deducoesPorMes?.categorias ?? [],
      porProjeto: r.deducoesPorMes?.porProjeto ?? {},
    },
    // Valor orçado de cada rubrica, por projeto e por natureza da despesa (gráfico de barras empilhadas).
    rubricasPorNatureza: {
      dados: r.rubricasPorNatureza?.dados ?? [],
      naturezas: r.rubricasPorNatureza?.naturezas ?? [],
    },
    // Saldo (previsto − gasto anterior − deduções) por projeto e natureza, agrupado por categoria — pro
    // toggle do gráfico Saldo Restante por Projeto.
    saldoPorCategoria: r.saldoPorCategoria ?? {},
  }
}

// Orçado, executado e saldo (executado = gasto anterior + deduções), a distribuição do orçamento por
// financiador, a evolução do executado por competência e o orçado x executado de cada projeto (o backend
// não guarda orçamento por trimestre, então o gráfico é por projeto).
async function dashboardLocal(instituicao) {
  const [todosProjetos, financiadores, rubricas, deducoes, rubricasEtapa] = await Promise.all([
    listarTudo('/projetos'),
    listarTudo('/financiadores'),
    listarTudo('/rubricas'),
    listarTudo('/deducoes'),
    listarTudo('/rubricas-etapa'),
  ])
  const projetos = soAtivos(todosProjetos).filter((p) => !instituicao || p.instituicao === instituicao)
  const idsProjetos = new Set(projetos.map((p) => p.id))
  const rubricasDoRecorte = rubricas.filter((r) => idsProjetos.has(r.projetoId))
  const idsRubricas = new Set(rubricasDoRecorte.map((r) => r.id))
  // Uma dedução se liga à fatia da rubrica numa etapa financeira (rubricaEtapaId), não à rubrica geral
  // direto — ver docs/PROPOSTA_ROTAS_FINANCEIRO.md. Resolve pra rubrica geral antes de agrupar por mês/categoria.
  const rubricaIdPorEtapa = new Map(rubricasEtapa.map((re) => [re.id, re.rubricaId]))
  const rubricaIdDaDeducao = (d) => rubricaIdPorEtapa.get(d.rubricaEtapaId)
  const deducoesDoRecorte = deducoes.filter((d) => idsRubricas.has(rubricaIdDaDeducao(d)))

  // `gastoAnterior` e `valorExecutado` já vêm calculados pelo backend em cada rubrica (RubricaService): não
  // precisa mais somar as deduções no front pra saber o executado — só as "Deduções ocorridas por mês" (com
  // quebra por mês e natureza) ainda precisam da lista crua.
  const totalExecutado = rubricasDoRecorte.reduce((s, r) => s + Number(r.gastoAnterior ?? 0) + Number(r.valorExecutado ?? 0), 0)
  const totalOrcado = projetos.reduce((s, p) => s + Number(p.valorOrcado ?? 0), 0)

  const porFinanciador = new Map()
  const nomeDoFinanciador = porId(financiadores)
  for (const p of projetos) {
    const f = nomeDoFinanciador.get(p.financiadorId)
    const nome = f?.sigla || f?.nome || 'Sem financiador'
    porFinanciador.set(nome, (porFinanciador.get(nome) ?? 0) + Number(p.valorOrcado ?? 0))
  }

  // Deduções por mês (competência) e por categoria da rubrica a que pertencem, para o gráfico Evolução
  // Financeira (uma linha por categoria; o hover mostra a quebra por natureza daquele mês/categoria; ao
  // clicar num ponto, abre a Consulta de Deduções filtrada no mês). Uma visão geral do recorte e uma por
  // projeto (toggle da tela), com a mesma função.
  const rubricaPorId = porId(rubricasDoRecorte)
  const ORDEM_CATEGORIAS = categoriaRubricaOpcoes.map((c) => c.valor)
  function deducoesPorMesECategoria(deducoesDoProjeto) {
    const categoriasComMovimento = new Set()
    const porMes = new Map() // competencia -> Map(categoria -> soma do valor)
    const porMesENatureza = new Map() // competencia -> Map(categoria -> Map(natureza -> soma do valor))
    for (const d of deducoesDoProjeto) {
      const competencia = d.competencia ?? String(d.dataLancamento ?? '').slice(0, 7)
      const rubrica = rubricaPorId.get(rubricaIdDaDeducao(d))
      const categoria = rubrica?.categoria
      if (!competencia || !categoria) continue
      categoriasComMovimento.add(categoria)
      const doMes = porMes.get(competencia) ?? new Map()
      doMes.set(categoria, (doMes.get(categoria) ?? 0) + Number(d.valor ?? 0))
      porMes.set(competencia, doMes)

      if (rubrica.naturezaDespesa) {
        const naturezasDoMes = porMesENatureza.get(competencia) ?? new Map()
        const naturezasDaCategoria = naturezasDoMes.get(categoria) ?? new Map()
        naturezasDaCategoria.set(rubrica.naturezaDespesa, (naturezasDaCategoria.get(rubrica.naturezaDespesa) ?? 0) + Number(d.valor ?? 0))
        naturezasDoMes.set(categoria, naturezasDaCategoria)
        porMesENatureza.set(competencia, naturezasDoMes)
      }
    }
    // Ordem fixa (categoriaRubricaOpcoes), só as categorias com ao menos uma dedução no recorte.
    const categorias = ORDEM_CATEGORIAS.filter((c) => categoriasComMovimento.has(c))
    return {
      categorias,
      dados: [...porMes.keys()]
        .sort()
        .map((competencia) => ({
          competencia,
          ...Object.fromEntries(categorias.map((c) => [c, porMes.get(competencia).get(c) ?? 0])),
          // Quebra por natureza dentro de cada categoria, só pro tooltip (não é dataKey de nenhuma Line).
          porNatureza: Object.fromEntries(
            categorias.map((c) => [c, [...(porMesENatureza.get(competencia)?.get(c) ?? [])].map(([natureza, valor]) => ({ natureza, valor }))]),
          ),
        })),
    }
  }
  const deducoesPorMes = {
    ...deducoesPorMesECategoria(deducoesDoRecorte),
    porProjeto: Object.fromEntries(
      projetos.map((p) => [
        p.id,
        deducoesPorMesECategoria(deducoesDoRecorte.filter((d) => rubricaPorId.get(rubricaIdDaDeducao(d))?.projetoId === p.id)),
      ]),
    ),
  }

  // Valor orçado por projeto e por natureza da despesa, para o gráfico de barras empilhadas.
  const naturezas = [] // ordem de primeira aparição, sem repetir
  const porProjeto = new Map() // projetoId -> Map(natureza -> soma do valorOrcado)
  for (const r of rubricasDoRecorte) {
    if (!r.naturezaDespesa) continue
    if (!naturezas.includes(r.naturezaDespesa)) naturezas.push(r.naturezaDespesa)
    const doProjeto = porProjeto.get(r.projetoId) ?? new Map()
    doProjeto.set(r.naturezaDespesa, (doProjeto.get(r.naturezaDespesa) ?? 0) + Number(r.valorOrcado ?? 0))
    porProjeto.set(r.projetoId, doProjeto)
  }
  const rubricasPorNatureza = {
    naturezas,
    dados: projetos
      .filter((p) => porProjeto.has(p.id))
      .map((p) => ({
        projeto: rotuloProjeto(p),
        ...Object.fromEntries(naturezas.map((n) => [n, porProjeto.get(p.id).get(n) ?? 0])),
      })),
  }

  const executadoPorProjeto = new Map()
  for (const r of rubricasDoRecorte) {
    const gasto = Number(r.gastoAnterior ?? 0) + Number(r.valorExecutado ?? 0)
    executadoPorProjeto.set(r.projetoId, (executadoPorProjeto.get(r.projetoId) ?? 0) + gasto)
  }
  const execucaoPorProjeto = projetos.map((p) => ({
    projetoId: p.id,
    projeto: rotuloProjeto(p),
    orcado: Number(p.valorOrcado ?? 0),
    executado: executadoPorProjeto.get(p.id) ?? 0,
  }))

  // Saldo (orçado − gasto anterior − deduções) de cada rubrica, por projeto e por natureza, agrupado por
  // categoria: o toggle do gráfico Saldo Restante por Projeto filtra pra uma categoria e empilha as barras
  // de cada projeto pelas naturezas dela.
  const saldoPorCategoria = {}
  for (const { valor: categoria } of categoriaRubricaOpcoes) {
    const rubricasDaCategoria = rubricasDoRecorte.filter((r) => r.categoria === categoria)
    if (rubricasDaCategoria.length === 0) continue
    const naturezasDaCategoria = []
    const porProjetoCategoria = new Map() // projetoId -> Map(natureza -> saldo)
    for (const r of rubricasDaCategoria) {
      if (!r.naturezaDespesa) continue
      if (!naturezasDaCategoria.includes(r.naturezaDespesa)) naturezasDaCategoria.push(r.naturezaDespesa)
      const saldoRubrica = Number(r.valorOrcado ?? 0) - Number(r.gastoAnterior ?? 0) - Number(r.valorExecutado ?? 0)
      const doProjeto = porProjetoCategoria.get(r.projetoId) ?? new Map()
      doProjeto.set(r.naturezaDespesa, (doProjeto.get(r.naturezaDespesa) ?? 0) + saldoRubrica)
      porProjetoCategoria.set(r.projetoId, doProjeto)
    }
    // Todos os projetos do recorte entram, mesmo sem rubrica nessa categoria (saldo 0): a barra não some,
    // só fica vazia — senão o projeto também sumiria do eixo X ao trocar de categoria no toggle.
    saldoPorCategoria[categoria] = {
      naturezas: naturezasDaCategoria,
      dados: projetos.map((p) => ({
        projetoId: p.id,
        projeto: rotuloProjeto(p),
        ...Object.fromEntries(naturezasDaCategoria.map((n) => [n, porProjetoCategoria.get(p.id)?.get(n) ?? 0])),
      })),
    }
  }

  return {
    saldoGlobal: totalOrcado - totalExecutado,
    totalExecutado,
    totalOrcado,
    distribuicaoFinanciadores: [...porFinanciador].map(([nome, valor]) => ({ nome, valor })),
    execucaoPorProjeto,
    deducoesPorMes,
    rubricasPorNatureza,
    saldoPorCategoria,
  }
}

// Com `instituicao` (ITCBIO ou UFPE), só os projetos dela.
export async function buscarDashboard(instituicao) {
  try {
    return adaptarDashboard(await api.get(`/dashboard${instituicao ? `?instituicao=${encodeURIComponent(instituicao)}` : ''}`))
  } catch (erro) {
    if (![404, 405, 501].includes(erro.status)) throw erro
    return dashboardLocal(instituicao)
  }
}