import { Outlet } from 'react-router-dom'
import { UiProvider } from '../../context/UiContext'
import { PreferenciasProvider } from '../../context/PreferenciasContext'
import LocalAtual from './LocalAtual'

// UiProvider usa useNavigate/useLocation: precisa estar dentro do roteador, não em volta dele.
export default function Raiz() {
  return (
    <PreferenciasProvider>
      <UiProvider>
        <LocalAtual />
        <Outlet />
      </UiProvider>
    </PreferenciasProvider>
  )
}
