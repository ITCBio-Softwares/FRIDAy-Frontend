import { Outlet } from 'react-router-dom'
import { UiProvider } from '../../context/UiContext'
import LocalAtual from './LocalAtual'

// UiProvider usa useNavigate/useLocation: precisa estar dentro do roteador, não em volta dele.
export default function Raiz() {
  return (
    <UiProvider>
      <LocalAtual />
      <Outlet />
    </UiProvider>
  )
}
