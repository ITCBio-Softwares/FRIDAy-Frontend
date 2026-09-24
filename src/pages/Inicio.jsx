import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import Topbar from '../components/Topbar'
import { encerrarSessao } from '../auth/sessao'

const modulos = [
  { n: '01', icon: 'dashboard', titulo: 'Dashboard Executivo', desc: 'Indicadores, alertas e prévia dos projetos', to: '/dashboard' },
  { n: '02', icon: 'usuarios', titulo: 'Usuários e Auditoria', desc: 'Contas, status e trilha de auditoria', to: '/usuarios' },
  { n: '03', icon: 'financiadores', titulo: 'Financiadores', desc: 'Carteira e projetos por financiador', to: '/financiadores' },
  { n: '04', icon: 'projetos', titulo: 'Listagem de Projetos', desc: 'Visão geral, execução financeira e planejamento físico', to: '/projetos' },
  { n: '05', icon: 'produtos', titulo: 'Produtos', desc: 'Acompanhamento planejado e real dos produtos', to: '/produtos' },
  { n: '06', icon: 'cronograma', titulo: 'Cronograma Gantt', desc: 'Planejado versus realizado por projeto', to: '/cronograma' },
  { n: '07', icon: 'novo', titulo: 'Novo elemento', desc: 'Cadastro de registros do sistema', to: '/novo' },
]

export default function Inicio() {
  const navigate = useNavigate()

  return (
    <div className="flex h-screen flex-col bg-[var(--color-app-bg)]">
      <Topbar mostrarHome={false} />
      <div className="flex-1 overflow-y-auto px-7 py-14">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="font-serif text-3xl font-semibold tracking-tight">INTEGRABIO</div>
              <p className="mt-1.5 text-[var(--color-muted-3)]">Selecione um módulo.</p>
            </div>
            <button
              onClick={() => {
                encerrarSessao()
                navigate('/login')
              }}
              className="rounded-lg border border-[var(--color-border)] bg-white px-4 py-2 font-medium text-[var(--color-critical)] hover:bg-red-50"
            >
              Log out
            </button>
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
