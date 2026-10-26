import { Outlet } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import { UiProvider } from '../../context/UiContext'
import { PreferenciasProvider } from '../../context/PreferenciasContext'
import LocalAtual from './LocalAtual'

// UiProvider usa useNavigate/useLocation: precisa estar dentro do roteador, não em volta dele.
export default function Raiz() {
  return (
    <AuthProvider>
      <PreferenciasProvider>
        <UiProvider>
          <LocalAtual />
          <Outlet />
        </UiProvider>
      </PreferenciasProvider>
    </AuthProvider>
  )
}
