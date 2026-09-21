import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'

export default function Projetos() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <PageHeader
          title="Projetos"
          description="Convênios e TEDs cadastrados no sistema."
        />
        <button className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Novo projeto
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Código</th>
              <th className="px-4 py-3 font-medium">Título</th>
              <th className="px-4 py-3 font-medium">Financiador</th>
              <th className="px-4 py-3 font-medium">Vigência</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-100">
              <td className="px-4 py-6 text-slate-400" colSpan={6}>
                Nenhum dado ainda — lista será carregada da API.{' '}
                <Link to="/projetos/1" className="text-navy underline">
                  ver exemplo de detalhe
                </Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
