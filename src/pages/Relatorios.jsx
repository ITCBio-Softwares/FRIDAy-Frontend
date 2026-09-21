import PageHeader from '../components/PageHeader'

export default function Relatorios() {
  return (
    <div>
      <PageHeader
        title="Relatórios"
        description="Importação e exportação de dados em Excel."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-700">Importar Excel</p>
          <p className="mt-1 text-sm text-slate-400">
            Carga inicial a partir da planilha "Resumo Projetos.xlsx".
          </p>
          <button className="mt-4 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Selecionar arquivo
          </button>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-700">Exportar relatório</p>
          <p className="mt-1 text-sm text-slate-400">
            Relatório financeiro pronto para auditoria.
          </p>
          <button className="mt-4 rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:opacity-90">
            Exportar
          </button>
        </div>
      </div>
    </div>
  )
}
