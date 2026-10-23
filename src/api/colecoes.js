import { api } from './client'
import { queryClient, TEMPO_DE_VIDA_MS } from './queryClient'

// Peças comuns de qualquer coleção do backend: pedir tudo página por página, esconder inativos e montar o CRUD.

const TAMANHO_PAGINA = 100

// Lista todos os registros de uma coleção, pedindo `skip`/`limit` até a página vir incompleta.
// (Tolera também a resposta paginada do fastapi-pagination: { items, pages }.)
export async function listarTudo(base) {
  const separador = base.includes('?') ? '&' : '?'
  const itens = []
  for (let skip = 0; ; skip += TAMANHO_PAGINA) {
    const resposta = await api.get(`${base}${separador}skip=${skip}&limit=${TAMANHO_PAGINA}`)
    const lote = Array.isArray(resposta) ? resposta : (resposta?.items ?? [])
    itens.push(...lote)
    if (lote.length < TAMANHO_PAGINA) return itens
  }
}

// Lista crua (sem junções) de uma coleção SEM filtro, guardada no cache do React Query. As junções de
// listagens.js e dashboard.js (que precisam de projetos, financiadores etc. só para pôr nomes) reaproveitam o
// que acabou de ser baixado em vez de pedir tudo de novo. Usa `fetchQuery` (e não `ensureQueryData`) porque ele
// respeita a invalidação: depois de uma gravação a lista é baixada outra vez em vez de devolver a velha.
// Quem filtra pelo servidor (`?projeto_id=`) continua com `listarTudo`.
export const colecaoCrua = (base) =>
  queryClient.fetchQuery({ queryKey: ['crua', base], queryFn: () => listarTudo(base), staleTime: TEMPO_DE_VIDA_MS })

// Projetos, financiadores e produtos excluídos ficam com ativo=false no backend: somem das telas.
export const soAtivos = (lista) => lista.filter((i) => i.ativo !== false)

// CRUD de uma coleção. `adaptar` (opcional) transforma a lista inteira antes de devolvê-la.
// Gravar numa coleção descarta a lista crua dela (colecaoCrua): quem listar em seguida baixa a versão nova.
export const gravando = (pedido, ...bases) =>
  pedido.then((r) => {
    for (const base of bases) queryClient.invalidateQueries({ queryKey: ['crua', base] })
    return r
  })

export const crud = (base, adaptar) => ({
  listar: async () => (adaptar ? adaptar(await colecaoCrua(base)) : colecaoCrua(base)),
  obter: (id) => api.get(`${base}/${id}`),
  criar: (dados) => gravando(api.post(base, dados), base),
  // Os schemas *Update do backend são parciais (todos os campos opcionais): editar é PUT.
  atualizar: (id, dados) => gravando(api.put(`${base}/${id}`, dados), base),
  remover: (id) => gravando(api.del(`${base}/${id}`), base),
})

export const porId = (lista) => new Map(lista.map((i) => [i.id, i]))
export const dinheiro = (v) => (v == null ? null : Number(v))
