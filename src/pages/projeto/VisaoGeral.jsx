import { instituicaoOpcoes, statusProjetoOpcoes } from '../../data/enums'
import { formatarData, formatarMoeda, hojeLocal, rotuloDe, rotuloEtapaFinanceiro, rotuloProjeto } from '../../data/formatadores'
import { corInstituicao, corInstituicaoSoft, corSemaforo } from '../../data/cores'
import { useDadosFinanceirosProjeto, useEtapasFinanceiro, useRubricasDoProjeto, useRubricasEtapa } from '../../hooks/useDados'
import { situacaoDaEtapa, somarValores } from '../../data/financeiro'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import Icon from '../../components/Icon'
import { BotaoIcone } from '../../components/Botoes'
import PainelDeRisco from './PainelDeRisco'
import NotificarProjeto from './NotificarProjeto'

const hoje = hojeLocal
const estiloSituacao = {
  atual: { rotulo: 'Atual', cor: 'var(--color-ok)' },
  aberta: { rotulo: 'Aberta', cor: 'var(--color-accent)' },
  encerrada: { rotulo: 'Encerrada', cor: 'var(--color-muted-3)' },
}

// Resumo das etapas financeiras do projeto: situação, vigência e preview do saldo (aprovado − deduzido).
function ResumoDasEtapas({ projetoId, rubricas }) {
  const etapasQ = useEtapasFinanceiro()
  const fatiasQ = useRubricasEtapa()
  if (etapasQ.isPending || fatiasQ.isPending) return null
  const etapas = (etapasQ.data ?? []).filter((e) => e.projetoId === projetoId).sort((a, b) => a.numero - b.numero)
  if (etapas.length === 0) return null
  const ids = new Set(rubricas.map((r) => r.id))
  const fatias = (fatiasQ.data ?? []).filter((f) => ids.has(f.rubricaId))
  return (
    <div className="mt-5">
      <div className="mb-3 text-lg font-semibold">Etapas Financeiras</div>
      <ul className="flex flex-col gap-2">
        {etapas.map((e) => {
          const doEtapa = fatias.filter((f) => f.etapaFinanceiroId === e.id)
          const orcado = somarValores(doEtapa, 'orcado')
          const deduzido = somarValores(doEtapa, 'deduzido')
          const saldo = orcado - deduzido
          const pct = orcado > 0 ? Math.min(100, Math.max(0, (deduzido / orcado) * 100)) : 0
          const est = estiloSituacao[situacaoDaEtapa(e, hoje())]
          return (
            <li key={e.id} aria-label={`${rotuloEtapaFinanceiro(e)}: ${est.rotulo}`} className="rounded-[9px] border border-border p-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">{rotuloEtapaFinanceiro(e)}</span>
                <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: est.cor }}>
                  <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: est.cor }} />
                  {est.rotulo}
                </span>
                <span className="ml-auto font-mono text-xs text-muted-4">
                  {formatarData(e.dataInicio)} a {formatarData(e.dataFim)}
                </span>
              </div>
              <div className="my-2 h-1.5 overflow-hidden rounded-full bg-app-bg">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: saldo < 0 ? 'var(--color-critical)' : est.cor }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-2">
                <span>Aprovado {formatarMoeda(orcado)}</span>
                <span className="font-mono font-semibold" style={{ color: saldo < 0 ? 'var(--color-critical)' : 'var(--color-ink)' }}>
                  Saldo {formatarMoeda(saldo)}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// Aba "Visão Geral": dados do projeto, rubricas (clicáveis: abrem a aba Orçamento) e Painel de Risco.
export default function VisaoGeral({ projeto, aoAbrirRubrica }) {
  const ui = useUi()
  const rubricasQ = useRubricasDoProjeto(projeto.id)
  const rubricas = rubricasQ.data ?? []
  const dadosQ = useDadosFinanceirosProjeto(projeto.id)
  const dados = dadosQ.data

  return (
    <section className="rounded-xl border border-border bg-white p-6">
      <div className="grid grid-cols-1 gap-[26px] lg:grid-cols-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="font-serif text-[34px] font-semibold tracking-tight">{rotuloProjeto(projeto)}</div>
            <button
              onClick={() => ui.openForm('projeto', projeto)}
              title="Editar projeto"
              aria-label={`Editar ${rotuloProjeto(projeto)}`}
              className="mt-2 flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-sm text-accent hover:bg-accent-soft"
            >
              <Icon name="editar" size={16} /> Editar
            </button>
          </div>
          {projeto.apelido && projeto.nome && <div className="text-muted-2">{projeto.nome}</div>}
          <div className="text-muted-1">{projeto.financiador}</div>
          <div className="mb-3 font-mono text-xs text-muted-4">
            {formatarData(projeto.dataInicio)} - {formatarData(projeto.dataFim)}
          </div>
          <NotificarProjeto projetoId={projeto.id} />
          {projeto.status?.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {projeto.status.map((s) => (
                <span key={s} className="rounded-md border border-border px-2 py-0.5 text-xs">
                  {rotuloDe(statusProjetoOpcoes, s)}
                </span>
              ))}
            </div>
          )}
          {projeto.instituicao && (
            <div className="mb-1.5">
              <span className="text-muted-2">Instituição:</span>{' '}
              <span
                className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold"
                style={{ color: corInstituicao[projeto.instituicao], background: corInstituicaoSoft[projeto.instituicao] }}
              >
                {rotuloDe(instituicaoOpcoes, projeto.instituicao)}
              </span>
            </div>
          )}
          <div className="mb-1.5 text-muted-2">
            Valor aprovado:{' '}
            <span className="font-mono font-semibold text-ink">
              {dados ? formatarMoeda(dados.valorOrcado) : projeto.valorOrcado != null ? formatarMoeda(projeto.valorOrcado) : '—'}
            </span>
          </div>
          {/* executado, saldo e % vêm de GET /projetos/{id}/dados-financeiros (só deduções pagas e ativas) */}
          {dados && (
            <>
              <div className="mb-1.5 text-muted-2">
                Pago:{' '}
                <span className="font-mono text-ink">
                  {formatarMoeda(dados.totalExecutado)} (
                  {Number(dados.porcentagemExecutada).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                </span>
              </div>
              <div className="mb-1.5 text-muted-2">
                Saldo:{' '}
                <span
                  className="font-mono font-semibold"
                  style={{ color: Number(dados.saldo) < 0 ? 'var(--color-critical)' : 'var(--color-ink)' }}
                >
                  {formatarMoeda(dados.saldo)}
                </span>
              </div>
            </>
          )}
          <div className="mb-4 text-muted-2">
            Coordenador: <span className="text-ink">{projeto.coordenador ?? '—'}</span>
          </div>
          <div className="mb-1.5 text-muted-2">Descrição:</div>
          <p className="text-sm text-muted-3">{projeto.descricao || 'Sem descrição.'}</p>
          <ResumoDasEtapas projetoId={projeto.id} rubricas={rubricas} />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="text-lg font-semibold">Rubricas</div>
            {/* criar a rubrica já a partir do projeto (o formulário abre com ele preenchido) */}
            <BotaoIcone icone="adicionar" rotulo="Nova rubrica" onClick={() => ui.openForm('rubrica', { projetoId: projeto.id })} />
          </div>
          {rubricasQ.isPending ? (
            <Carregando />
          ) : rubricasQ.isError ? (
            <ErroCarga erro={rubricasQ.error} aoTentarNovamente={rubricasQ.refetch} />
          ) : rubricas.length === 0 ? (
            <p className="text-sm text-muted-4">Nenhuma rubrica cadastrada.</p>
          ) : (
            <div className="rounded-[9px] border border-border p-2">
              {rubricas.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => aoAbrirRubrica(r.id)}
                  aria-label={`Ver a rubrica ${r.nome} na execução financeira`}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-md p-2 text-left hover:bg-app-bg focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corSemaforo[r.status] }} />}
                  <span>{r.nome}</span>
                  {r.status ? (
                    <span className="ml-auto text-xs font-bold" style={{ color: corSemaforo[r.status] }}>
                      {r.status}
                    </span>
                  ) : (
                    <span className="ml-auto font-mono text-xs text-muted-3">
                      {r.valorOrcado != null ? formatarMoeda(r.valorOrcado) : '—'}
                    </span>
                  )}
                  <span aria-hidden="true" className="text-muted-4">
                    ›
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <PainelDeRisco projeto={projeto} rubricas={rubricas} />
      </div>
    </section>
  )
}
