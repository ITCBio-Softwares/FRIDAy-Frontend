import PageHeader from '../components/PageHeader'

export default function Alertas() {
  return (
    <div>
      <PageHeader
        title="Alertas"
        description="Alertas gerados pelo sistema: orçamento, contratos e entregas."
      />

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <p className="px-4 py-6 text-sm text-slate-400">
          Nenhum alerta ainda — a lista será carregada da API.
        </p>
      </div>
    </div>
  )
}
