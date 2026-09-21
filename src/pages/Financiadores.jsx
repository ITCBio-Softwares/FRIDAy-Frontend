import PageHeader from '../components/PageHeader'

export default function Financiadores() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <PageHeader
          title="Financiadores"
          description="Órgãos e empresas financiadoras dos projetos."
        />
        <button className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Novo financiador
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Sigla</th>
              <th className="px-4 py-3 font-medium">Razão social</th>
              <th className="px-4 py-3 font-medium">CNPJ</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-100">
              <td className="px-4 py-6 text-slate-400" colSpan={4}>
                Nenhum dado ainda — lista será carregada da API.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
