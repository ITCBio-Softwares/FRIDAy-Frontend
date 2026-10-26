import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Guarda de rota: só mostra os filhos para quem tem sessão. Sem ela, manda para /login e guarda em
// `state.de` a tela pedida, para o login levar a pessoa de volta para lá depois de entrar. Os filhos nem chegam
// a ser montados sem sessão, então nenhuma tela do sistema dispara consulta antes do login.
//
// Quem ainda não fez o primeiro acesso (sem `ultimoLoginEm`) vai para /primeiro-acesso definir a própria senha.
// O backend também recusa (401) chamadas sem token válido; aqui só se decide o que o front mostra.
export default function ExigeLogin({ children }) {
  const { autenticado, usuario } = useAuth()
  const location = useLocation()
  const de = location.pathname + location.search
  if (!autenticado) return <Navigate to="/login" replace state={{ de }} />
  if (!usuario.ultimoLoginEm) return <Navigate to="/primeiro-acesso" replace state={{ de }} />
  return children
}
