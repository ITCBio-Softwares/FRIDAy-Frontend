import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Guarda de rota: só mostra os filhos para quem tem sessão. Sem ela, manda para /login e guarda em
// `state.de` a tela pedida, para o login levar a pessoa de volta para lá depois de entrar. Os filhos nem chegam
// a ser montados sem sessão, então nenhuma tela do sistema dispara consulta antes do login.
//
// ATENÇÃO: isto só controla o que o front mostra. Enquanto o Backend não exigir token nas rotas, a API continua
// aberta a quem a chamar direto (ver docs/PROPOSTA_ROTAS_AUTH.md).
export default function ExigeLogin({ children }) {
  const { autenticado } = useAuth()
  const location = useLocation()
  if (!autenticado) return <Navigate to="/login" replace state={{ de: location.pathname + location.search }} />
  return children
}
