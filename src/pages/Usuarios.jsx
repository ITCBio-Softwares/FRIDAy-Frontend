import PageHeader from '../components/PageHeader'

export default function Usuarios() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <PageHeader
          title="Usuários"
          description="Usuários internos e trilha de auditoria."
        />
        <button className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Novo usuário
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">E-mail</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-100">
              <td className="px-4 py-6 text-slate-400" colSpan={3}>
                Nenhum dado ainda — lista será carregada da API.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
