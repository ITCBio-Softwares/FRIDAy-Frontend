import { NavLink } from 'react-router-dom'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/projetos', label: 'Projetos' },
  { to: '/financiadores', label: 'Financiadores' },
  { to: '/relatorios', label: 'Relatórios' },
  { to: '/usuarios', label: 'Usuários' },
  { to: '/alertas', label: 'Alertas' },
]

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 bg-sidebar text-slate-200 flex flex-col">
      <div className="px-5 py-5 text-lg font-semibold text-white border-b border-white/10">
        SIGPRO
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-navy text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
