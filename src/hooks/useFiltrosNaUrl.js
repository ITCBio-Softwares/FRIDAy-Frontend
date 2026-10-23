import { useSearchParams } from 'react-router-dom'

// Busca, filtros e página das telas de lista ficam na URL (?q=...&pagina=2): sobrevivem ao F5 e podem ser
// compartilhados. Cada mudança substitui a entrada do histórico (replace) em vez de empilhar uma nova.
export function useFiltrosNaUrl() {
  const [params, setParams] = useSearchParams()

  // Valor vazio remove a chave. Mudou um filtro, a lista volta para a primeira página.
  const definir = (chave, valor) => {
    const proximo = new URLSearchParams(params)
    if (valor) proximo.set(chave, valor)
    else proximo.delete(chave)
    proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  const definirPagina = (pagina) => {
    const proximo = new URLSearchParams(params)
    if (pagina > 1) proximo.set('pagina', String(pagina))
    else proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  // Troca todos os parâmetros de uma vez (ex.: "Limpar filtros" mantém só a ordenação).
  const redefinir = (novos = {}) => setParams(novos, { replace: true })

  return { params, definir, definirPagina, redefinir }
}
