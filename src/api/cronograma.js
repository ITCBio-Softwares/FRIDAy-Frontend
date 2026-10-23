import { rotuloEtapa, rotuloMeta } from '../data/formatadores'
import { colecaoCrua, listarTudo, soAtivos } from './colecoes'

// Cronograma: montado a partir das coleções de metas e etapas (o backend não tem rota própria).

const PROGRESSO = { A_INICIAR: 0, EM_ANDAMENTO: 50, CONCLUIDA: 100, PENDENTE: 0 }
const menor = (datas) => datas.filter(Boolean).sort()[0]
const maior = (datas) => datas.filter(Boolean).sort().at(-1)

// Meta e etapa agora são excluídas por inativação (ativo=false), não mais apagadas de verdade — mesma
// convenção de projeto/financiador/produto (soAtivos): o backend devolve as inativas também, o front esconde.
async function metasEEtapas() {
  const [metas, etapas] = await Promise.all([colecaoCrua('/metas'), colecaoCrua('/etapas')])
  return { metas: soAtivos(metas).sort((a, b) => a.numero - b.numero), etapas: soAtivos(etapas).sort((a, b) => a.numero - b.numero) }
}

// Árvore Meta -> Etapa de um projeto, para a aba "Cronograma" do detalhe do projeto. O servidor filtra: as metas
// do projeto (`/metas?projeto_id=`) e, em paralelo, as etapas de cada meta ativa (`/etapas?meta_id=`) — o backend
// não aceita `projeto_id` em /etapas.
export async function cronogramaDoProjeto(projetoId) {
  const metas = soAtivos(await listarTudo(`/metas?projeto_id=${projetoId}`)).sort((a, b) => a.numero - b.numero)
  const etapasPorMeta = await Promise.all(metas.map((m) => listarTudo(`/etapas?meta_id=${m.id}`)))
  const nos = []
  metas.forEach((meta, i) => {
    nos.push({ id: meta.id, nivel: 0, tipo: 'meta', rotulo: rotuloMeta(meta), status: meta.status })
    for (const etapa of soAtivos(etapasPorMeta[i]).sort((a, b) => a.numero - b.numero)) {
      nos.push({ id: etapa.id, nivel: 1, tipo: 'etapa', rotulo: rotuloEtapa(etapa), status: etapa.status })
    }
  })
  return nos
}

// Tarefas do Gantt. Meta não tem datas no backend: o período dela é o das suas etapas.
export async function tarefasGantt() {
  const { metas, etapas } = await metasEEtapas()
  const tarefas = []
  for (const meta of metas) {
    const daMeta = etapas.filter((e) => e.metaId === meta.id)
    const inicio = menor(daMeta.map((e) => e.dataInicioPrevista))
    const fim = maior(daMeta.map((e) => e.dataFimPrevista))
    if (inicio && fim) {
      tarefas.push({
        id: `meta-${meta.id}`,
        name: rotuloMeta(meta),
        start: inicio,
        end: fim,
        progress: PROGRESSO[meta.status] ?? 0,
        dependencies: '',
        projetoId: meta.projetoId,
      })
    }
    for (const etapa of daMeta) {
      if (etapa.dataInicioPrevista && etapa.dataFimPrevista) {
        tarefas.push({
          id: `etapa-${etapa.id}`,
          name: rotuloEtapa(etapa),
          start: etapa.dataInicioPrevista,
          end: etapa.dataFimPrevista,
          progress: PROGRESSO[etapa.status] ?? 0,
          dependencies: '',
          projetoId: meta.projetoId,
        })
      }
    }
  }
  return tarefas
}
