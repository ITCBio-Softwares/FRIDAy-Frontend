import { useLocation } from 'react-router-dom'

// Mostra o caminho atual (com a busca), para os testes conferirem navegação.
export default function LocalAtual() {
  const l = useLocation()
  return <div data-testid="local">{l.pathname + l.search}</div>
}
