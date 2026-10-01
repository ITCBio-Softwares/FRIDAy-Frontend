import { api } from './client'
import { rotuloEtapa, rotuloMeta, rotuloProjeto } from '../data/dados'

// ÚNICO lugar que conhece as URLs do backend e adapta as respostas ao formato que as telas usam.
// Os objetos que entram e saem daqui já estão em camelCase, com datas em AAAA-MM-DD (o client.js converte).
//
// O que o backend define (src/routers, src/services, src/schemas, docs/diagrams/schema.dbml):
//   routers de usuários, financiadores, projetos, rubricas, deduções, metas, etapas, produtos, alertas e logs.
//   Editar é PUT (o corpo é parcial: os schemas *Update têm todos os campos opcionais), as listas são arrays
//   paginados por `skip`/`limit` (máx. 500), e excluir é `inativar` (ativo=false) em projetos, financiadores,
//   rubricas, deduções e produtos; em metas, etapas e alertas é exclusão física.
// O que ainda NÃO existe no backend (ver docs/VALIDACAO_BACKEND.md): /limiares (CRUD), /dashboard e
// /usuarios/exportar. O dashboard e o CSV têm reserva no próprio front.

const TAMANHO_PAGINA = 100

// Lista todos os registros de uma coleção, pedindo `skip`/`limit` até a página vir incompleta.
// (Tolera também a resposta paginada do fastapi-pagination: { items, pages }.)
async function listarTudo(base) {
  const separador = base.includes('?') ? '&' : '?'
  const itens = []
  for (let skip = 0; ; skip += TAMANHO_PAGINA) {
    const resposta = await api.get(`${base}${separador}skip=${skip}&limit=${TAMANHO_PAGINA}`)
    const lote = Array.isArray(resposta) ? resposta : (resposta?.items ?? [])
    itens.push(...lote)
    if (lote.length < TAMANHO_PAGINA) return itens
  }
}

// Projetos, financiadores e produtos excluídos ficam com ativo=false no backend: somem das telas.
const soAtivos = (lista) => lista.filter((i) => i.ativo !== false)

const crud = (base, adaptar) => ({
  listar: async () => (adaptar ? adaptar(await listarTudo(base)) : listarTudo(base)),
  obter: (id) => api.get(`${base}/${id}`),
  criar: (dados) => api.post(base, dados),
  // Os schemas *Update do backend são parciais (todos os campos opcionais): editar é PUT.
  atualizar: (id, dados) => api.put(`${base}/${id}`, dados),
  parcial: (id, dados) => api.put(`${base}/${id}`, dados),
  remover: (id) => api.del(`${base}/${id}`),
})

const porId = (lista) => new Map(lista.map((i) => [i.id, i]))
const dinheiro = (v) => (v == null ? null : Number(v))

// --- Adaptadores: o backend devolve só ids; as telas mostram nomes ---------------------------

const comFinanciador = (projetos, financiadores) => {
  const mapa = porId(financiadores)
  return projetos.map((p) => ({
    ...p,
    financiador: p.financiador?.nome ?? mapa.get(p.financiadorId)?.nome ?? null,
  }))
}

const comProjeto = (itens, projetos) => {
  const mapa = porId(projetos)
  return itens.map((i) => ({ ...i, projeto: rotuloProjeto(mapa.get(i.projetoId)) ?? null }))
}

async function listarProjetos() {
  const [projetos, financiadores] = await Promise.all([listarTudo('/projetos'), listarTudo('/financiadores')])
  return comFinanciador(soAtivos(projetos), financiadores)
}

async function listarFinanciadores() {
  return soAtivos(await listarTudo('/financiadores'))
}

async function listarComProjeto(base) {
  const [itens, projetos] = await Promise.all([listarTudo(base), listarTudo('/projetos')])
  return comProjeto(itens, projetos)
}

async function listarMetas() {
  const metas = await listarComProjeto('/metas')
  return metas.map((m) => ({ ...m, rotulo: rotuloMeta(m) }))
}

async function listarEtapas() {
  const [etapas, metas] = await Promise.all([listarTudo('/etapas'), listarTudo('/metas')])
  const mapa = porId(metas)
  return etapas.map((e) => ({ ...e, meta: rotuloMeta(mapa.get(e.metaId)) ?? null, rotulo: rotuloEtapa(e) }))
}

// Produto pertence a um projeto (projeto_id obrigatório) e, opcionalmente, a uma meta e a uma etapa.
async function listarProdutos() {
  const [produtos, metas, projetos] = await Promise.all([
    listarTudo('/produtos'),
    listarTudo('/metas'),
    listarTudo('/projetos'),
  ])
  const metaPorId = porId(metas)
  const projetoPorId = porId(projetos)
  return soAtivos(produtos).map((p) => ({
    ...p,
    meta: rotuloMeta(metaPorId.get(p.metaId)) ?? null,
    projeto: rotuloProjeto(projetoPorId.get(p.projetoId)) ?? null,
  }))
}

async function obterProjeto(id) {
  const p = await api.get(`/projetos/${id}`)
  // ProjetoDetalhadoResponse traz `financiador` (objeto) e `limiares`.
  let financiador = p.financiador
  if (!financiador && p.financiadorId) {
    financiador = await api.get(`/financiadores/${p.financiadorId}`).catch(() => null)
  }
  return { ...p, financiador: financiador?.nome ?? null, limiares: p.limiares ?? [] }
}

// --- Cronograma: montado a partir das coleções de metas e etapas -----------------------------

const PROGRESSO = { A_INICIAR: 0, EM_ANDAMENTO: 50, CONCLUIDA: 100 }
const menor = (datas) => datas.filter(Boolean).sort()[0]
const maior = (datas) => datas.filter(Boolean).sort().at(-1)

async function metasEEtapas() {
  const [metas, etapas] = await Promise.all([listarTudo('/metas'), listarTudo('/etapas')])
  return { metas: [...metas].sort((a, b) => a.numero - b.numero), etapas: [...etapas].sort((a, b) => a.numero - b.numero) }
}

// Árvore Meta -> Etapa de um projeto, para a aba "Planejamento Físico".
async function cronogramaDoProjeto(projetoId) {
  const { metas, etapas } = await metasEEtapas()
  const nos = []
  for (const meta of metas.filter((m) => m.projetoId === projetoId)) {
    nos.push({ id: meta.id, nivel: 0, tipo: 'meta', rotulo: rotuloMeta(meta), status: meta.status })
    for (const etapa of etapas.filter((e) => e.metaId === meta.id)) {
      nos.push({ id: etapa.id, nivel: 1, tipo: 'etapa', rotulo: rotuloEtapa(etapa), status: etapa.status })
    }
  }
  return nos
}

// Tarefas do Gantt. Meta não tem datas no backend: o período dela é o das suas etapas.
async function tarefasGantt() {
  const { metas, etapas } = await metasEEtapas()
  const tarefas = []
  for (const meta of metas) {
    const daMeta = etapas.filter((e) => e.metaId === meta.id)
    const inicio = menor(daMeta.map((e) => e.dataInicioPrevista))
    const fim = maior(daMeta.map((e) => e.dataFimPrevista))
    if (inicio && fim) {
      tarefas.push({ id: `meta-${meta.id}`, name: rotuloMeta(meta), start: inicio, end: fim, progress: PROGRESSO[meta.status] ?? 0, dependencies: '', projetoId: meta.projetoId })
    }
    for (const etapa of daMeta) {
      if (etapa.dataInicioPrevista && etapa.dataFimPrevista) {
        tarefas.push({ id: `etapa-${etapa.id}`, name: rotuloEtapa(etapa), start: etapa.dataInicioPrevista, end: etapa.dataFimPrevista, progress: PROGRESSO[etapa.status] ?? 0, dependencies: '', projetoId: meta.projetoId })
      }
    }
  }
  return tarefas
}

// --- Alertas e dashboard (formatos ainda não fechados no backend) -----------------------------

// AlertaResponse: { id, projetoId, tipo, nivel, titulo, mensagem, criadoEm }.
// A tela agrupa em Cronograma x Orçamento a partir do `tipo`.
const GRUPO_DO_ALERTA = {
  ORCAMENTO_ATENCAO: 'orcamento',
  ORCAMENTO_CRITICO: 'orcamento',
  CONCILIACAO_PENDENTE: 'orcamento',
  VIGENCIA_VENCENDO: 'cronograma',
  VIGENCIA_EXPIRADA: 'cronograma',
  PRODUTO_ATRASADO: 'cronograma',
}

const adaptarAlertas = (lista) =>
  lista.map((a) => ({ ...a, grupo: GRUPO_DO_ALERTA[a.tipo] ?? 'orcamento', contexto: a.mensagem }))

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
    execucaoTrimestral: (r.execucaoTrimestral ?? []).map((t) => ({
      trimestre: t.trimestre,
      orcado: Number(t.orcado),
      executado: Number(t.executado),
    })),
    evolucaoFinanceira: (r.curvaS ?? r.evolucaoFinanceira ?? []).map((p) => ({
      competencia: p.competencia,
      orcado: Number(p.orcado ?? p.previstoAcum),
      executado: Number(p.executado ?? p.realAcum),
    })),
  }
}

// Próximo número sequencial de metas (por projeto) ou etapas (por meta): maior número existente + 1.
async function proximoNumero(consulta) {
  const irmaos = await listarTudo(consulta)
  return Math.max(0, ...irmaos.map((i) => Number(i.numero) || 0)) + 1
}

// Reserva do GET /dashboard: orçado, executado e saldo (executado = gasto anterior + deduções), a distribuição
// do orçamento por financiador e a evolução do executado por competência. A execução trimestral fica vazia
// (precisaria do orçamento previsto por trimestre, que o backend não guarda).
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

  const porCompetencia = new Map()
  for (const d of deducoesDoRecorte) {
    const competencia = d.competencia ?? String(d.dataLancamento ?? '').slice(0, 7)
    if (competencia) porCompetencia.set(competencia, (porCompetencia.get(competencia) ?? 0) + Number(d.valor ?? 0))
  }
  let acumulado = gastoAnterior
  const evolucaoFinanceira = [...porCompetencia]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([competencia, valor]) => ({ competencia, orcado: totalOrcado, executado: (acumulado += valor) }))

  return {
    saldoGlobal: totalOrcado - totalExecutado,
    totalExecutado,
    totalOrcado,
    distribuicaoFinanciadores: [...porFinanciador].map(([nome, valor]) => ({ nome, valor })),
    execucaoTrimestral: [],
    evolucaoFinanceira,
  }
}

export const servicos = {
  saude: () => api.get('/health'),

  financiadores: { ...crud('/financiadores'), listar: listarFinanciadores },
  projetos: {
    ...crud('/projetos'),
    listar: listarProjetos,
    obter: obterProjeto,
    // Não há rota aninhada no backend (ainda): filtra as coleções no cliente.
    rubricas: async (projetoId) => (await listarComProjeto('/rubricas')).filter((r) => r.projetoId === projetoId),
    cronograma: cronogramaDoProjeto,
  },
  rubricas: { ...crud('/rubricas'), listar: () => listarComProjeto('/rubricas') },
  deducoes: crud('/deducoes'),
  metas: {
    ...crud('/metas'),
    listar: listarMetas,
    // O schema MetaCreate ainda exige `numero` (o serviço não numera sozinho): sem número, usa o próximo do projeto.
    criar: async (dados) =>
      api.post('/metas', { ...dados, numero: dados.numero ?? (await proximoNumero(`/metas?projeto_id=${dados.projetoId}`)) }),
  },
  etapas: {
    ...crud('/etapas'),
    listar: listarEtapas,
    criar: async (dados) =>
      api.post('/etapas', { ...dados, numero: dados.numero ?? (await proximoNumero(`/etapas?meta_id=${dados.metaId}`)) }),
  },
  produtos: { ...crud('/produtos'), listar: listarProdutos },
  // O backend ainda não tem o router de limiares (os 4 padrão são criados junto com o projeto); a tela fica
  // escondida por RECURSOS.limiares (src/config/recursos.js).
  limiares: crud('/limiares'),
  usuarios: {
    ...crud('/usuarios'),
    // O backend gera o arquivo (CSV) e devolve como anexo: GET /usuarios/exportar
    exportar: () => api.baixar('/usuarios/exportar?formato=csv', 'usuarios.csv'),
  },

  alertas: async () => adaptarAlertas(await listarTudo('/alertas')),
  // Com `instituicao` (ITCBIO ou UFRPE), só os projetos dela. GET /dashboard ainda não existe no backend:
  // se a rota responder 404/405/501, os números são calculados aqui a partir das listas.
  dashboard: async (instituicao) => {
    try {
      return adaptarDashboard(await api.get(`/dashboard${instituicao ? `?instituicao=${encodeURIComponent(instituicao)}` : ''}`))
    } catch (erro) {
      if (![404, 405, 501].includes(erro.status)) throw erro
      return dashboardLocal(instituicao)
    }
  },
  // Tarefas do Gantt: [{ id, name, start, end, progress, dependencies, projetoId }]
  cronograma: tarefasGantt,
}
