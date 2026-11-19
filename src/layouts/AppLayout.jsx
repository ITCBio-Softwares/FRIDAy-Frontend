import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import { Carregando } from '../components/Estados'
import NotificacoesAoEntrar from '../components/NotificacoesAoEntrar'
import ExigeLogin from '../components/ExigeLogin'
import IntervaloPorLink from '../components/IntervaloPorLink'

// Moldura de todas as telas do sistema (menu, barra superior, alertas). Exige sessão: sem login, vai para /login.
export default function AppLayout() {
  return (
    <ExigeLogin>
      <div className="flex h-screen bg-app-bg">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Topbar />
          <main className="flex-1 overflow-y-auto p-6 [scrollbar-gutter:stable]">
            <Suspense fallback={<Carregando forma="cartoes" />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
        <NotificacoesAoEntrar />
        <IntervaloPorLink />
      </div>
    </ExigeLogin>
  )
}
