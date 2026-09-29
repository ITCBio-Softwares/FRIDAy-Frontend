import { api } from './client'
import { rotuloEtapa, rotuloMeta, rotuloProjeto } from '../data/dados'

// ÚNICO lugar que conhece as URLs do backend e adapta as respostas ao formato que as telas usam.
// Os objetos que entram e saem daqui já estão em camelCase, com datas em AAAA-MM-DD (o client.js converte).
//
// O que o backend já define (src/schemas, src/models, docs/diagrams/schema.dbml):
//   campos e enums de cada recurso e GET /health. (Login/token: retirado por enquanto, ver docs/TODO.md.)
// O que ainda é SUPOSIÇÃO deste front (o backend não tem routers ainda): os caminhos das coleções
// (/financiadores, /projetos, /rubricas, /deducoes, /metas, /etapas, /produtos, /usuarios, /limiares),
// PATCH para editar, /alertas, /dashboard e /usuarios/exportar. Ajuste aqui se forem outros.

const TAMANHO_PAGINA = 100

// Lista todos os registros de uma coleção. Aceita resposta em array simples ou paginada
// pelo fastapi-pagination ({ items, total, page, size, pages }) e busca as demais páginas.
async function listarTudo(base) {
  const separador = base.includes('?') ? '&' : '?'
  const pagina = (n) => api.get(`${base}${separador}page=${n}&size=${TAMANHO_PAGINA}`)
  const primeira = await pagina(1)
  if (Array.isArray(primeira)) return primeira

  const itens = [...(primeira?.items ?? [])]
  for (let n = 2; n <= (primeira?.pages ?? 1); n++) {
    itens.push(...((await pagina(n))?.items ?? []))
  }
  return itens
}

const crud = (base, adaptar) => ({
  listar: async () => (adaptar ? adaptar(await listarTudo(base)) : listarTudo(base)),
  obter: (id) => api.get(`${base}/${id}`),
  criar: (dados) => api.post(base, dados),
  // Os schemas *Update do backend são parciais (todos os campos opcionais): editar é PATCH.
  atualizar: (id, dados) => api.patch(`${base}/${id}`, dados),
  parcial: (id, dados) => api.patch(`${base}/${id}`, dados),
  remover: (id) => api.del(`${base}/${id}`),
})

const porId = (lista) => new Map(lista.map((i) => [i.id, i]))
const dinheiro = (v) => (v == null ? null : Number(v))

// --- Adaptadores: o backend devolve só ids; as telas mostram nomes ---------------------------

// Escopos (as abas do Dashboard, ex.: UFPE, INTERNO ITCBIO) são um cadastro no banco: PROPOSTA de
// recurso `/escopos`, com `escopo_id` opcional no projeto. O backend ainda não tem isso; se a rota não
// existir (404/405/501), a lista vem vazia e o front simplesmente não mostra abas.
async function listarEscopos() {
  try {
    return await listarTudo('/escopos')
  } catch (erro) {
    if ([404, 405, 501].includes(erro.status)) return []
    throw erro
  }
}

const comFinanciador = (projetos, financiadores, escopos = []) => {
  const mapa = porId(financiadores)
  const mapaEscopos = porId(escopos)
  return projetos.map((p) => ({
    ...p,
    financiador: p.financiador?.nome ?? mapa.get(p.financiadorId)?.nome ?? null,
    // nome do escopo: pelo id (lista de escopos), objeto aninhado ou texto legado
    escopo: mapaEscopos.get(p.escopoId)?.nome ?? p.escopo?.nome ?? (typeof p.escopo === 'string' ? p.escopo : null),
  }))
}

const comProjeto = (itens, projetos) => {
  const mapa = porId(projetos)
  return itens.map((i) => ({ ...i, projeto: rotuloProjeto(mapa.get(i.projetoId)) ?? null }))
}

async function listarProjetos() {
  const [projetos, financiadores, escopos] = await Promise.all([
    listarTudo('/projetos'),
    listarTudo('/financiadores'),
    listarEscopos(),
  ])
  return comFinanciador(projetos, financiadores, escopos)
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

// Produto pertence a uma Meta (models/produto.py); o projeto vem da meta.
async function listarProdutos() {
  const [produtos, metas, projetos] = await Promise.all([
    listarTudo('/produtos'),
    listarTudo('/metas'),
    listarTudo('/projetos'),
  ])
  const metaPorId = porId(metas)
  const projetoPorId = porId(projetos)
  return produtos.map((p) => {
    const meta = metaPorId.get(p.metaId)
    return {
      ...p,
      meta: rotuloMeta(meta) ?? null,
      projetoId: meta?.projetoId ?? null,
      projeto: rotuloProjeto(projetoPorId.get(meta?.projetoId)) ?? null,
    }
  })
}

async function obterProjeto(id) {
  const p = await api.get(`/projetos/${id}`)
  // ProjetoDetalhadoResponse traz `financiador` (objeto) e `limiares`.
  let financiador = p.financiador
  if (!financiador && p.financiadorId) {
    financiador = await api.get(`/financiadores/${p.financiadorId}`).catch(() => null)
  }
  const [comEscopo] = comFinanciador([p], [], p.escopoId && !p.escopo ? await listarEscopos() : [])
  return { ...p, financiador: financiador?.nome ?? null, escopo: comEscopo.escopo, limiares: p.limiares ?? [] }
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

export const servicos = {
  saude: () => api.get('/health'),

  financiadores: crud('/financiadores'),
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
  metas: { ...crud('/metas'), listar: listarMetas },
  etapas: { ...crud('/etapas'), listar: listarEtapas },
  produtos: { ...crud('/produtos'), listar: listarProdutos },
  limiares: crud('/limiares'),
  escopos: { ...crud('/escopos'), listar: listarEscopos },
  usuarios: {
    ...crud('/usuarios'),
    // O backend gera o arquivo (CSV) e devolve como anexo: GET /usuarios/exportar
    exportar: () => api.baixar('/usuarios/exportar?formato=csv', 'usuarios.csv'),
  },

  alertas: async () => adaptarAlertas(await listarTudo('/alertas')),
  // Com `escopoId`, pede os números só daquele escopo (parâmetro `escopo_id`, proposto).
  dashboard: async (escopoId) =>
    adaptarDashboard(await api.get(`/dashboard${escopoId ? `?escopo_id=${encodeURIComponent(escopoId)}` : ''}`)),
  // Tarefas do Gantt: [{ id, name, start, end, progress, dependencies, projetoId }]
  cronograma: tarefasGantt,
}
