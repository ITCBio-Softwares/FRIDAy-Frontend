import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Icon from './Icon'
import { RECURSOS } from '../config/recursos'
import logoCompleto from '../assets/logo/integrabio-logo.png'
import logoMarca from '../assets/logo/integrabio-marca.png'

const links = [
  { to: '/dashboard', label: 'Dashboard Executivo', icon: 'dashboard' },
  { to: '/usuarios', label: 'Usuários e Auditoria', icon: 'usuarios' },
  { to: '/financiadores', label: 'Financiadores', icon: 'financiadores' },
  { to: '/projetos', label: 'Listagem de Projetos', icon: 'projetos' },
  { to: '/produtos', label: 'Produtos', icon: 'produtos' },
  { to: '/cronograma', label: 'Cronograma Gantt', icon: 'cronograma', recurso: 'gantt' },
  { to: '/novo', label: 'Novo elemento', icon: 'novo' },
].filter((link) => !link.recurso || RECURSOS[link.recurso])

export default function Sidebar() {
  const [aberto, setAberto] = useState(true)
  const location = useLocation()

  // O item da tela em que você está fica sem clique; nas subtelas (detalhe, formulários) o item continua clicável.
  const ehAtiva = (to) => location.pathname === to

  return (
    <aside
      className="flex h-screen shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-[var(--color-border)] bg-white px-3 py-4 transition-[width] duration-150"
      style={{ width: aberto ? '246px' : '74px' }}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <button
          onClick={() => setAberto((a) => !a)}
          title="Menu"
          aria-label={aberto ? 'Recolher menu' : 'Expandir menu'}
          aria-expanded={aberto}
          className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] bg-white text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="menu" size={17} />
        </button>
      </div>

      <div className="mb-2 flex justify-center">
        {aberto ? (
          <img src={logoCompleto} alt="INTEGRABIO" className="h-auto w-[130px]" />
        ) : (
          <img src={logoMarca} alt="INTEGRABIO" className="h-auto w-7" />
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {links.map((link) => {
          if (ehAtiva(link.to)) {
            return (
              <div
                key={link.to}
                aria-current="page"
                aria-label={link.label}
                className="flex cursor-default items-center gap-3 rounded-[9px] p-2 text-left text-[var(--color-muted-1)] opacity-40"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[var(--color-app-bg)] text-[var(--color-muted-2)]">
                  <Icon name={link.icon} size={16} />
                </span>
                {aberto && <span className="whitespace-nowrap font-medium">{link.label}</span>}
              </div>
            )
          }

          return (
            <NavLink
              key={link.to}
              to={link.to}
              aria-label={link.label}
              className="flex items-center gap-3 rounded-[9px] p-2 text-left text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[var(--color-app-bg)] text-[var(--color-muted-2)]">
                <Icon name={link.icon} size={16} />
              </span>
              {aberto && <span className="whitespace-nowrap font-medium">{link.label}</span>}
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
