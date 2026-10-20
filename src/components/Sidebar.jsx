import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Icon, { IconeColorido, temMascara } from './Icon'
import { RECURSOS } from '../config/recursos'
import { coresModulo } from '../data/dados'
import logoCompleto from '../assets/logo/friday-logo.png'
import logoMarca from '../assets/logo/friday-marca.png'
import logoCompletoEscuro from '../assets/logo/friday-logo-dm.png'
import logoMarcaEscura from '../assets/logo/friday-marca-dm.png'
import { usePreferencias } from '../context/usePreferencias'

const links = [
  { to: '/dashboard', label: 'Dashboard Executivo', icon: 'dashboard' },
  { to: '/usuarios', label: 'Usuários e Auditoria', icon: 'usuarios' },
  { to: '/financiadores', label: 'Financiadores', icon: 'financiadores' },
  // A cor vem da chave `contas` (`corKey`), pra não ficar igual à de Financiadores. `novo: true` mostra o selo
  // "NOVO" ao lado de um link recém-adicionado.
  { to: '/contas', label: 'Contas', icon: 'contas', corKey: 'contas' },
  { to: '/projetos', label: 'Listagem de Projetos', icon: 'projetos' },
  { to: '/consulta-financeira', label: 'Consulta Financeira', icon: 'filtro' },
  { to: '/cronograma', label: 'Cronograma Gantt', icon: 'cronograma', recurso: 'gantt' },
  { to: '/configuracoes', label: 'Configurações', icon: 'configuracoes' },
]
  .filter((link) => !link.recurso || RECURSOS[link.recurso])
  .map((link) => ({ ...link, ...coresModulo[link.corKey ?? link.icon] }))

// Selo "NOVO" ao lado de um link recém-adicionado — some sozinho quando alguém remover
// `novo: true` do link, não precisa de outra limpeza.
function SeloNovo() {
  return (
    <span className="rounded-full bg-[var(--color-accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
      Novo
    </span>
  )
}

// 'cronograma' é SVG solto em public/, sem máscara PNG: não dá pra colorir com IconeColorido.
function IconeDoLink({ link, size }) {
  return temMascara(link.icon) ? (
    <IconeColorido name={link.icon} cor={link.cor} size={size} />
  ) : (
    <Icon name={link.icon} size={size} />
  )
}

export default function Sidebar() {
  const [aberto, setAberto] = useState(true)
  const escuro = usePreferencias().tema === 'escuro'
  const location = useLocation()

  // O item da tela em que você está fica sem clique; nas subtelas (detalhe, formulários) o item continua clicável.
  const ehAtiva = (to) => location.pathname === to

  return (
    <aside
      className="flex h-screen shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-[var(--color-border)] bg-white px-3 py-4 transition-[width] duration-150"
      style={{ width: aberto ? '276px' : '84px' }}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <button
          onClick={() => setAberto((a) => !a)}
          title="Menu"
          aria-label={aberto ? 'Recolher menu' : 'Expandir menu'}
          aria-expanded={aberto}
          className="flex h-11 w-11 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] bg-white text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="menu" size={20} />
        </button>
      </div>

      <div className="mb-2 flex justify-center">
        {aberto ? (
          <img src={escuro ? logoCompletoEscuro : logoCompleto} alt="FRIDAy" className="h-auto w-[148px]" />
        ) : (
          <img src={escuro ? logoMarcaEscura : logoMarca} alt="FRIDAy" width={34} height={34} className="h-[34px] w-[34px] shrink-0 object-contain" />
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1.5">
        {links.map((link) => {
          if (ehAtiva(link.to)) {
            return (
              <div
                key={link.to}
                aria-current="page"
                aria-label={link.label}
                className="flex cursor-default items-center gap-3 rounded-[10px] p-2 text-left text-[var(--color-muted-1)] opacity-40"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px]" style={{ backgroundColor: link.fundo }}>
                  <IconeDoLink link={link} size={22} />
                </span>
                {aberto && (
                  <span className="flex items-center gap-1.5 whitespace-nowrap font-medium">
                    {link.label}
                    {link.novo && <SeloNovo />}
                  </span>
                )}
              </div>
            )
          }

          return (
            <NavLink
              key={link.to}
              to={link.to}
              // Marca a navegação como vinda do menu lateral: o botão "Voltar" da Topbar fica desabilitado
              // depois dela (ver src/components/Topbar.jsx) — voltar não faz sentido como "desfazer" um
              // salto deliberado entre seções, só faz sentido depois de um link dentro da própria tela.
              state={{ viaMenu: true }}
              aria-label={link.label}
              className="flex items-center gap-3 rounded-[10px] p-2 text-left text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px]" style={{ backgroundColor: link.fundo }}>
                <IconeDoLink link={link} size={22} />
              </span>
              {aberto && (
                <span className="flex items-center gap-1.5 whitespace-nowrap font-medium">
                  {link.label}
                  {link.novo && <SeloNovo />}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
