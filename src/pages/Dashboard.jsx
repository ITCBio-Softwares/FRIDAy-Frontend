import PageHeader from '../components/PageHeader'

const kpis = [
  { label: 'Projetos ativos', value: '—' },
  { label: 'Orçamento total', value: '—' },
  { label: 'Executado no mês', value: '—' },
  { label: 'Alertas em aberto', value: '—' },
]

export default function Dashboard() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Visão geral executiva dos projetos e convênios."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-700">
            Curva S (previsto x realizado)
          </p>
          <div className="mt-2 flex h-44 items-center justify-center text-sm text-slate-400">
            gráfico em breve
          </div>
        </div>
        <div className="h-64 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-700">
            Distribuição por financiador
          </p>
          <div className="mt-2 flex h-44 items-center justify-center text-sm text-slate-400">
            gráfico em breve
          </div>
        </div>
      </div>
    </div>
  )
}
