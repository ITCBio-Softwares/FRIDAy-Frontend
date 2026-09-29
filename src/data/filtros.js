// Valor especial do filtro de financiador para projetos sem financiador (financiador_id é opcional no backend).
export const FILTRO_SEM_FINANCIADOR = '__sem_financiador__'

// Minúsculas e sem acentos, para buscar "bioprospeccao" e achar "Bioprospecção".
export const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

// Filtra projetos por texto (nome ou apelido) e por financiador.
export function filtrarProjetos(projetos, { busca = '', financiadorId = '' } = {}) {
  const termo = normalizar(busca.trim())
  return projetos.filter((p) => {
    if (termo && !normalizar(`${p.apelido ?? ''} ${p.nome ?? ''}`).includes(termo)) return false
    if (!financiadorId) return true
    if (financiadorId === FILTRO_SEM_FINANCIADOR) return !p.financiadorId
    return p.financiadorId === financiadorId
  })
}

// Busca de financiadores por nome, sigla, site ou descrição. Cada palavra digitada precisa aparecer
// em algum desses campos ("banco nordeste" acha "Banco do Nordeste do Brasil").
export function filtrarFinanciadores(financiadores, busca = '') {
  const palavras = normalizar(busca.trim()).split(/\s+/).filter(Boolean)
  if (palavras.length === 0) return financiadores
  return financiadores.filter((f) => {
    const texto = normalizar(`${f.nome ?? ''} ${f.sigla ?? ''} ${f.site ?? ''} ${f.descricao ?? ''}`)
    return palavras.every((p) => texto.includes(p))
  })
}
