import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useProjeto } from '../hooks/useDados'
import { Carregando, ErroCarga } from '../components/Estados'
import VisaoGeral from './projeto/VisaoGeral'
import ExecucaoFinanceira from './projeto/ExecucaoFinanceira'
import PlanejamentoFisico from './projeto/PlanejamentoFisico'

const ABAS = [
  ['geral', 'Visão Geral'],
  ['plano', 'Cronograma'],
  ['financeiro', 'Orçamento'],
]

// Detalhe do projeto (`/projetos/:id`): carrega o projeto e mostra a aba escolhida. Cada aba é um componente em
// `src/pages/projeto/` e busca os próprios dados, então só carrega o que a pessoa está vendo.
export default function ProjetoDetalhe() {
  const { id } = useParams()
  // A aba fica na URL (?aba=financeiro): ao voltar de um formulário, cai na aba de onde a pessoa saiu.
  const [params, setParams] = useSearchParams()
  const aba = ABAS.some(([chave]) => chave === params.get('aba')) ? params.get('aba') : 'geral'
  const projetoQ = useProjeto(id)

  if (projetoQ.isPending) return <Carregando texto="Carregando projeto…" />
  if (projetoQ.isError) {
    if (projetoQ.error.status === 404) {
      return (
        <div className="mx-auto max-w-[600px] py-10 text-center">
          <h2 className="mb-2 font-serif text-2xl font-semibold">Projeto não encontrado</h2>
          <p className="mb-4 text-[var(--color-muted-2)]">Ele pode ter sido removido ou o endereço está incorreto.</p>
          <Link to="/projetos" className="font-medium text-[var(--color-accent)] hover:underline">
            Voltar para a listagem
          </Link>
        </div>
      )
    }
    return <ErroCarga erro={projetoQ.error} aoTentarNovamente={projetoQ.refetch} />
  }

  const projeto = projetoQ.data

  return (
    <div className="mx-auto max-w-[1600px]">
      <div role="tablist" aria-label="Seções do projeto" className="mb-[18px] flex gap-0.5 border-b border-[var(--color-border)]">
        {ABAS.map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            role="tab"
            aria-selected={aba === chave}
            onClick={() => setParams({ aba: chave }, { replace: true })}
            className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-4 py-2.5 font-medium ${
              aba === chave ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-2)]'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {aba === 'geral' && (
        // Clicar numa rubrica abre a aba Orçamento com o cartão dela destacado (?rubrica=).
        <VisaoGeral projeto={projeto} aoAbrirRubrica={(rubricaId) => setParams({ aba: 'financeiro', rubrica: rubricaId })} />
      )}
      {aba === 'financeiro' && <ExecucaoFinanceira projeto={projeto} rubricaDestaque={params.get('rubrica')} />}
      {aba === 'plano' && <PlanejamentoFisico projeto={projeto} />}
    </div>
  )
}
