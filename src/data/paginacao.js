// Paginação no cliente das telas de listagem (Financiadores, Projetos, Produtos, Usuários, Consulta de
// Deduções): a lista inteira já chega da API (api/colecoes.js pagina por skip/limit nos bastidores), aqui só
// corta em páginas de 50 pra não renderizar tudo de uma vez.
export const TAMANHO_PAGINA = 50

// `pagina` é 1-based. Nunca passa do total (evita página "fantasma" depois de um filtro reduzir a lista).
export function paginar(lista, pagina, tamanho = TAMANHO_PAGINA) {
  const totalPaginas = Math.max(1, Math.ceil(lista.length / tamanho))
  const paginaValida = Math.min(Math.max(1, pagina), totalPaginas)
  const inicio = (paginaValida - 1) * tamanho
  return { pagina: paginaValida, totalPaginas, visiveis: lista.slice(inicio, inicio + tamanho) }
}
