import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { UiProvider } from './context/UiContext'
import AppLayout from './layouts/AppLayout'
import AuthLayout from './layouts/AuthLayout'
import RotaProtegida from './components/RotaProtegida'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Dashboard from './pages/Dashboard'
import Projetos from './pages/Projetos'
import ProjetoDetalhe from './pages/ProjetoDetalhe'
import Financiadores from './pages/Financiadores'
import Produtos from './pages/Produtos'
import Cronograma from './pages/Cronograma'
import NovoElemento from './pages/NovoElemento'
import Usuarios from './pages/Usuarios'

export default function App() {
  return (
    <BrowserRouter>
      <UiProvider>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
          </Route>

          <Route element={<RotaProtegida />}>
            <Route path="/inicio" element={<Inicio />} />

            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/usuarios" element={<Usuarios />} />
              <Route path="/financiadores" element={<Financiadores />} />
              <Route path="/projetos" element={<Projetos />} />
              <Route path="/projetos/:id" element={<ProjetoDetalhe />} />
              <Route path="/produtos" element={<Produtos />} />
              <Route path="/cronograma" element={<Cronograma />} />
              <Route path="/novo" element={<NovoElemento />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </UiProvider>
    </BrowserRouter>
  )
}
