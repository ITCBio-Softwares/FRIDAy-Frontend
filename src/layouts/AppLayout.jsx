import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import { Carregando } from '../components/Estados'
import NotificacoesAoEntrar from '../components/NotificacoesAoEntrar'

export default function AppLayout() {
  return (
    <div className="flex h-screen bg-[var(--color-app-bg)]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-6 [scrollbar-gutter:stable]">
          <Suspense fallback={<Carregando />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <NotificacoesAoEntrar />
    </div>
  )
}
