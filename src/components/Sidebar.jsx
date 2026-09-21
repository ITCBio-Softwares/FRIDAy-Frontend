import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import Icon from './Icon'

const links = [
  { to: '/dashboard', label: 'Dashboard Executivo', icon: 'dashboard' },
  { to: '/usuarios', label: 'Usuários e Auditoria', icon: 'usuarios' },
  { to: '/financiadores', label: 'Financiadores', icon: 'financiadores' },
  { to: '/projetos', label: 'Listagem de Projetos', icon: 'projetos' },
  { to: '/produtos', label: 'Produtos', icon: 'produtos' },
  { to: '/cronograma', label: 'Cronograma Gantt', icon: 'cronograma' },
  { to: '/novo', label: 'Novo elemento', icon: 'novo' },
]

export default function Sidebar() {
  const [aberto, setAberto] = useState(true)
  const navigate = useNavigate()

  return (
    <aside
      className="flex h-screen shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-[var(--color-border)] bg-white px-3 py-4 transition-[width] duration-150"
      style={{ width: aberto ? '246px' : '74px' }}
    >
      <div className="mb-2.5 flex items-center gap-2">
        {aberto && (
          <button
            onClick={() => navigate('/inicio')}
            title="Menu inicial"
            className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] bg-white text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
          >
            <Icon name="home" size={19} />
          </button>
        )}
        <button
          onClick={() => setAberto((a) => !a)}
          title="Menu"
          className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] bg-white text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="menu" size={17} />
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[9px] p-2 text-left ${
                isActive ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-hover)]' : 'text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]"
                  style={{
                    background: isActive ? 'var(--color-accent)' : 'var(--color-app-bg)',
                    color: isActive ? '#fff' : 'var(--color-muted-2)',
                  }}
                >
                  <Icon name={link.icon} size={16} />
                </span>
                {aberto && <span className="whitespace-nowrap font-medium">{link.label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {aberto && (
        <div className="p-2 font-mono text-[11px] text-[var(--color-muted-4)]">SIGPRO · ITCBio</div>
      )}
    </aside>
  )
}
