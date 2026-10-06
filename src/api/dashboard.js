import { api } from './client'
import { dinheiro, listarTudo, porId, soAtivos } from './colecoes'
import { rotuloProjeto } from '../data/dados'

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
    // Orçado x executado por projeto [{ projeto, orcado, executado }].
    execucaoPorProjeto: (r.execucaoPorProjeto ?? []).map((t) => ({
      projeto: t.projeto,
      orcado: Number(t.orcado),
      executado: Number(t.executado),
    })),
    // Deduções por mês (competência) e por natureza da despesa da rubrica (gráfico Evolução Financeira).
    deducoesPorMes: {
      dados: r.deducoesPorMes?.dados ?? [],
      naturezas: r.deducoesPorMes?.naturezas ?? [],
    },
    // Valor previsto de cada rubrica, por projeto e por natureza da despesa (gráfico de barras empilhadas).
    rubricasPorNatureza: {
      dados: r.rubricasPorNatureza?.dados ?? [],
      naturezas: r.rubricasPorNatureza?.naturezas ?? [],
    },
  }
}

// Orçado, executado e saldo (executado = gasto anterior + deduções), a distribuição do orçamento por
// financiador, a evolução do executado por competência e o orçado x executado de cada projeto (o backend
// não guarda orçamento por trimestre, então o gráfico é por projeto).
async function dashboardLocal(instituicao) {
  const [todosProjetos, financiadores, rubricas, deducoes] = await Promise.all([
    listarTudo('/projetos'),
    listarTudo('/financiadores'),
    listarTudo('/rubricas'),
    listarTudo('/deducoes'),
  ])
  const projetos = soAtivos(todosProjetos).filter((p) => !instituicao || p.instituicao === instituicao)
  const idsProjetos = new Set(projetos.map((p) => p.id))
  const rubricasDoRecorte = rubricas.filter((r) => idsProjetos.has(r.projetoId))
  const idsRubricas = new Set(rubricasDoRecorte.map((r) => r.id))
  const deducoesDoRecorte = deducoes.filter((d) => idsRubricas.has(d.rubricaId))

  const gastoAnterior = rubricasDoRecorte.reduce((s, r) => s + Number(r.gastoAnterior ?? 0), 0)
  const totalExecutado = gastoAnterior + deducoesDoRecorte.reduce((s, d) => s + Number(d.valor ?? 0), 0)
  const totalOrcado = projetos.reduce((s, p) => s + Number(p.valorOrcado ?? 0), 0)

  const porFinanciador = new Map()
  const nomeDoFinanciador = porId(financiadores)
  for (const p of projetos) {
    const f = nomeDoFinanciador.get(p.financiadorId)
    const nome = f?.sigla || f?.nome || 'Sem financiador'
    porFinanciador.set(nome, (porFinanciador.get(nome) ?? 0) + Number(p.valorOrcado ?? 0))
  }

  // Deduções por mês (competência) e por natureza da despesa da rubrica a que pertencem, para o
  // gráfico Evolução Financeira (barras empilhadas: ao clicar num mês, abre a Consulta de Deduções filtrada nele).
  const rubricaPorId = porId(rubricasDoRecorte)
  const naturezasMes = [] // ordem de primeira aparição, sem repetir
  const porMes = new Map() // competencia -> Map(natureza -> soma do valor)
  for (const d of deducoesDoRecorte) {
    const competencia = d.competencia ?? String(d.dataLancamento ?? '').slice(0, 7)
    const natureza = rubricaPorId.get(d.rubricaId)?.naturezaDespesa
    if (!competencia || !natureza) continue
    if (!naturezasMes.includes(natureza)) naturezasMes.push(natureza)
    const doMes = porMes.get(competencia) ?? new Map()
    doMes.set(natureza, (doMes.get(natureza) ?? 0) + Number(d.valor ?? 0))
    porMes.set(competencia, doMes)
  }
  const deducoesPorMes = {
    naturezas: naturezasMes,
    dados: [...porMes.keys()]
      .sort()
      .map((competencia) => ({
        competencia,
        ...Object.fromEntries(naturezasMes.map((n) => [n, porMes.get(competencia).get(n) ?? 0])),
      })),
  }

  // Valor previsto por projeto e por natureza da despesa, para o gráfico de barras empilhadas.
  const naturezas = [] // ordem de primeira aparição, sem repetir
  const porProjeto = new Map() // projetoId -> Map(natureza -> soma do valorPrevisto)
  for (const r of rubricasDoRecorte) {
    if (!r.naturezaDespesa) continue
    if (!naturezas.includes(r.naturezaDespesa)) naturezas.push(r.naturezaDespesa)
    const doProjeto = porProjeto.get(r.projetoId) ?? new Map()
    doProjeto.set(r.naturezaDespesa, (doProjeto.get(r.naturezaDespesa) ?? 0) + Number(r.valorPrevisto ?? 0))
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

  const deducaoPorRubrica = new Map()
  for (const d of deducoesDoRecorte) deducaoPorRubrica.set(d.rubricaId, (deducaoPorRubrica.get(d.rubricaId) ?? 0) + Number(d.valor ?? 0))
  const executadoPorProjeto = new Map()
  for (const r of rubricasDoRecorte) {
    const gasto = Number(r.gastoAnterior ?? 0) + (deducaoPorRubrica.get(r.id) ?? 0)
    executadoPorProjeto.set(r.projetoId, (executadoPorProjeto.get(r.projetoId) ?? 0) + gasto)
  }
  const execucaoPorProjeto = projetos.map((p) => ({
    projeto: rotuloProjeto(p),
    orcado: Number(p.valorOrcado ?? 0),
    executado: executadoPorProjeto.get(p.id) ?? 0,
  }))

  return {
    saldoGlobal: totalOrcado - totalExecutado,
    totalExecutado,
    totalOrcado,
    distribuicaoFinanciadores: [...porFinanciador].map(([nome, valor]) => ({ nome, valor })),
    execucaoPorProjeto,
    deducoesPorMes,
    rubricasPorNatureza,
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