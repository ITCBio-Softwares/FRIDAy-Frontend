import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { alertas } from '../data/dados'

const titulos = {
  '/dashboard': ['SIGPRO - Dashboard Executivo', 'sigpro.itcbio.org/dashboard/'],
  '/usuarios': ['Usuários e Auditoria', 'sigpro.itcbio.org/usuarios/'],
  '/financiadores': ['Financiadores', 'sigpro.itcbio.org/financiadores/'],
  '/projetos': ['SIGPRO - Listagem de Projetos', 'sigpro.itcbio.org/projetos/'],
  '/produtos': ['SIGPRO - Acompanhamento de Produtos', 'sigpro.itcbio.org/produtos/'],
  '/cronograma': ['Cronograma', 'sigpro.itcbio.org/cronograma/'],
  '/novo': ['SIGPRO - Novo elemento', 'sigpro.itcbio.org/novo/'],
  '/alertas': ['SIGPRO - Alertas', 'sigpro.itcbio.org/alertas/'],
}

export default function Topbar() {
  const [userMenu, setUserMenu] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const base = location.pathname.startsWith('/projetos/') && location.pathname !== '/projetos'
    ? ['Detalhe do Projeto', `sigpro.itcbio.org${location.pathname}/`]
    : titulos[location.pathname] || ['SIGPRO', '']

  return (
    <header className="flex h-[62px] shrink-0 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-white px-6">
      <div className="flex min-w-0 items-baseline gap-2.5">
        <span className="truncate font-semibold">{base[0]}</span>
        <span className="truncate font-mono text-xs text-[var(--color-muted-4)]">{base[1]}</span>
      </div>

      <div className="relative flex items-center gap-2.5">
        <button
          onClick={() => navigate('/inicio')}
          title="Menu inicial"
          className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="home" size={18} />
        </button>
        <button
          onClick={() => navigate('/alertas')}
          title="Alertas"
          className="relative flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="sino" size={18} />
          {alertas.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-critical)] px-1 text-[10px] font-bold text-white">
              {alertas.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setUserMenu((v) => !v)}
          title="Menu do Usuário"
          className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="usuario" size={18} />
        </button>

        {userMenu && (
          <div className="absolute right-0 top-11 z-40 w-52 overflow-hidden rounded-[10px] border border-[var(--color-border)] bg-white shadow-lg">
            <div className="border-b border-[var(--color-border-soft)] bg-[var(--color-app-bg)] px-3 py-2.5 text-xs text-[var(--color-muted-3)]">
              Menu do Usuário
            </div>
            <div className="border-b border-[var(--color-border-faint)] px-3 py-2.5">
              <div className="font-semibold">—</div>
              <div className="text-xs text-[var(--color-muted-4)]">—</div>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="block w-full px-3 py-2.5 text-left font-medium text-[var(--color-critical)] hover:bg-red-50"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
