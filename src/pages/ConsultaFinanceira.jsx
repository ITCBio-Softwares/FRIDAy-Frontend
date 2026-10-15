import { Link } from 'react-router-dom'
import { coresModulo } from '../data/dados'
import Icon from '../components/Icon'

const opcoes = [
  {
    to: '/consulta-financeira/deducoes',
    titulo: 'Deduções',
    descricao: 'Os lançamentos financeiros (pagamentos) de todos os projetos: busca, filtros por conta, etapa, rubrica, projeto e período.',
  },
  {
    to: '/consulta-financeira/rubricas',
    titulo: 'Rubricas',
    descricao: 'As rubricas de todos os projetos, com valor orçado, gasto e saldo: filtros por conta, projeto, financiador e categoria.',
  },
]

// Consulta Financeira: primeiro a pessoa escolhe o que quer consultar — deduções ou rubricas.
export default function ConsultaFinanceira() {
  const cor = coresModulo.filtro
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-1 font-serif text-[26px] font-semibold">Consulta Financeira</h2>
      <p className="mb-6 text-[var(--color-muted-2)]">O que você quer consultar?</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {opcoes.map((o) => (
          <Link
            key={o.to}
            to={o.to}
            className="flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-white p-5 hover:border-[var(--color-accent)]"
            style={{ borderTop: `3px solid ${cor.cor}` }}
          >
            <span className="flex items-center gap-2 text-lg font-semibold">
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: cor.fundo }}>
                <Icon name="filtro" size={18} />
              </span>
              {o.titulo}
            </span>
            <span className="text-sm text-[var(--color-muted-2)]">{o.descricao}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
