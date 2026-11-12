import { rotuloEtapa, rotuloMeta } from '../data/formatadores'
import { listarTudo, soAtivos } from './colecoes'

// Cronograma: montado a partir das coleções de metas e etapas (o backend não tem rota própria).

// Meta e etapa agora são excluídas por inativação (ativo=false), não mais apagadas de verdade — mesma
// convenção de projeto/financiador/produto (soAtivos): o backend devolve as inativas também, o front esconde.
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
