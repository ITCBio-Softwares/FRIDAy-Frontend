import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import Topbar from '../components/Topbar'
import { RECURSOS } from '../config/recursos'
import logoCompleto from '../assets/logo/integrabio-logo.png'

const modulos = [
  { icon: 'dashboard', titulo: 'Dashboard Executivo', desc: 'Indicadores, alertas e prévia dos projetos', to: '/dashboard' },
  { icon: 'usuarios', titulo: 'Usuários e Auditoria', desc: 'Contas, status e trilha de auditoria', to: '/usuarios' },
  { icon: 'financiadores', titulo: 'Financiadores', desc: 'Carteira e projetos por financiador', to: '/financiadores' },
  { icon: 'projetos', titulo: 'Listagem de Projetos', desc: 'Visão geral, execução financeira e planejamento físico', to: '/projetos' },
  { icon: 'produtos', titulo: 'Produtos', desc: 'Acompanhamento planejado e real dos produtos', to: '/produtos' },
  { icon: 'cronograma', titulo: 'Cronograma Gantt', desc: 'Planejado versus realizado por projeto', to: '/cronograma', recurso: 'gantt' },
  { icon: 'novo', titulo: 'Novo elemento', desc: 'Cadastro de registros do sistema', to: '/novo' },
]
  .filter((m) => !m.recurso || RECURSOS[m.recurso])
  .map((m, i) => ({ ...m, n: String(i + 1).padStart(2, '0') })) // numeração segue os módulos visíveis

export default function Inicio() {
  const navigate = useNavigate()

  return (
    <div className="flex h-screen flex-col bg-[var(--color-app-bg)]">
      <Topbar mostrarHome={false} />
      <div className="flex-1 overflow-y-auto px-7 py-14">
        <div className="mx-auto max-w-[1440px]">
          <div>
            <img src={logoCompleto} alt="INTEGRABIO" className="h-auto w-[170px]" />
            <p className="mt-3 font-serif text-xl text-[var(--color-muted-2)]">Selecione um módulo.</p>
          </div>

          <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(248px,1fr))] gap-4">
            {modulos.map((m) => (
              <button
                key={m.to}
                onClick={() => navigate(m.to)}
                className="flex min-h-[160px] flex-col items-start gap-2.5 rounded-xl border border-[var(--color-border)] bg-white p-5 text-left hover:border-[var(--color-accent)]"
              >
                <span className="flex w-full items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                    <Icon name={m.icon} size={22} />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--color-muted-4)]">{m.n}</span>
                </span>
                <span className="text-lg font-semibold">{m.titulo}</span>
                <span className="text-[var(--color-muted-3)]">{m.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
