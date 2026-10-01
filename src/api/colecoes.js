import { api } from './client'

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

// Projetos, financiadores e produtos excluídos ficam com ativo=false no backend: somem das telas.
export const soAtivos = (lista) => lista.filter((i) => i.ativo !== false)

// CRUD de uma coleção. `adaptar` (opcional) transforma a lista inteira antes de devolvê-la.
export const crud = (base, adaptar) => ({
  listar: async () => (adaptar ? adaptar(await listarTudo(base)) : listarTudo(base)),
  obter: (id) => api.get(`${base}/${id}`),
  criar: (dados) => api.post(base, dados),
  // Os schemas *Update do backend são parciais (todos os campos opcionais): editar é PUT.
  atualizar: (id, dados) => api.put(`${base}/${id}`, dados),
  parcial: (id, dados) => api.put(`${base}/${id}`, dados),
  remover: (id) => api.del(`${base}/${id}`),
})

export const porId = (lista) => new Map(lista.map((i) => [i.id, i]))
export const dinheiro = (v) => (v == null ? null : Number(v))