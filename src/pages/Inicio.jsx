import { useNavigate } from 'react-router-dom'
import Icon, { IconeColorido, temMascara } from '../components/Icon'
import Topbar from '../components/Topbar'
import { RECURSOS } from '../config/recursos'
import { coresModulo } from '../data/dados'
import logoCompleto from '../assets/logo/friday-logo.png'

const modulos = [
  { icon: 'dashboard', titulo: 'Dashboard Executivo', desc: 'Indicadores, alertas e prévia dos projetos', to: '/dashboard' },
  { icon: 'usuarios', titulo: 'Usuários e Auditoria', desc: 'Contas, status e trilha de auditoria', to: '/usuarios' },
  { icon: 'financiadores', titulo: 'Financiadores', desc: 'Carteira e projetos por financiador', to: '/financiadores' },
  { icon: 'projetos', titulo: 'Listagem de Projetos', desc: 'Visão geral, execução financeira e planejamento físico', to: '/projetos' },
  { icon: 'produtos', titulo: 'Produtos', desc: 'Acompanhamento planejado e real dos produtos', to: '/produtos' },
  { icon: 'filtro', titulo: 'Consulta de Deduções', desc: 'Todos os lançamentos, com busca, filtros e ordenação', to: '/deducoes' },
  { icon: 'cronograma', titulo: 'Cronograma Gantt', desc: 'Planejado versus realizado por projeto', to: '/cronograma', recurso: 'gantt' },
]
  .filter((m) => !m.recurso || RECURSOS[m.recurso])
  .map((m) => ({ ...m, ...coresModulo[m.icon] }))

export default function Inicio() {
  const navigate = useNavigate()

  return (
    <div className="flex h-screen flex-col bg-[var(--color-app-bg)]">
      <Topbar mostrarHome={false} />
      <div className="flex-1 overflow-y-auto px-7 py-14">
        <div className="mx-auto max-w-[1440px]">
          <div>
            <img src={logoCompleto} alt="FRIDAy" className="h-auto w-[170px]" />
            <p className="mt-3 font-serif text-xl text-[var(--color-muted-2)]">Selecione um módulo.</p>
          </div>

          <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(248px,1fr))] gap-4">
            {modulos.map((m) => (
              <button
                key={m.to}
                onClick={() => navigate(m.to)}
                className="flex min-h-[148px] flex-col items-start gap-3 rounded-xl border border-[var(--color-border)] bg-white p-5 text-left transition-colors hover:border-[var(--m-cor)]"
                style={{ '--m-cor': m.cor }}
              >
                {/* Ícone maior, com o título ao lado */}
                <span className="flex w-full items-center gap-3.5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: m.fundo }}>
                    {/* "cronograma" e "filtro" são SVG soltos em public/, sem máscara PNG: ficam no ícone simples. */}
                    {temMascara(m.icon) ? <IconeColorido name={m.icon} cor={m.cor} size={32} /> : <Icon name={m.icon} size={32} />}
                  </span>
                  <span className="font-serif text-xl font-semibold leading-tight">{m.titulo}</span>
                </span>
                <span className="text-[var(--color-muted-3)]">{m.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
