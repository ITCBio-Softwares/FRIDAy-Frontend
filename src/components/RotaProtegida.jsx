import { Navigate, Outlet } from 'react-router-dom'
import { sessaoAtiva } from '../auth/sessao'

export default function RotaProtegida() {
  if (!sessaoAtiva()) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}
