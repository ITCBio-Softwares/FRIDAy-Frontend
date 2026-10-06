import {
  corInstituicao,
  corInstituicaoSoft,
  corNivelAlerta,
  corSemaforo,
  formatarData,
  formatarMoeda,
  instituicaoOpcoes,
  nivelAlertaOpcoes,
  rotuloDe,
  rotuloProjeto,
  statusProjetoOpcoes,
} from '../../data/dados'
import { useRubricasDoProjeto } from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import { RECURSOS } from '../../config/recursos'
import Icon from '../../components/Icon'
import Gauge from './Gauge'

// Aba "Visão Geral": dados do projeto, rubricas (clicáveis: abrem a Execução Financeira) e Painel de Risco.
export default function VisaoGeral({ projeto, aoAbrirRubrica }) {
  const ui = useUi()
  const rubricasQ = useRubricasDoProjeto(projeto.id)
  const rubricas = rubricasQ.data ?? []

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-6">
      <div className="grid grid-cols-1 gap-[26px] lg:grid-cols-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="font-serif text-[34px] font-semibold tracking-tight">{rotuloProjeto(projeto)}</div>
            <button
              onClick={() => ui.openForm('projeto', projeto)}
              title="Editar projeto"
              aria-label={`Editar ${rotuloProjeto(projeto)}`}
              className="mt-2 flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] px-2.5 text-sm text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
            >
              <Icon name="editar" size={16} /> Editar
            </button>
          </div>
          {projeto.apelido && projeto.nome && <div className="text-[var(--color-muted-2)]">{projeto.nome}</div>}
          <div className="text-[var(--color-muted-1)]">{projeto.financiador}</div>
          <div className="mb-3 font-mono text-xs text-[var(--color-muted-4)]">
            {formatarData(projeto.dataInicio)} - {formatarData(projeto.dataFim)}
          </div>
          {projeto.status?.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {projeto.status.map((s) => (
                <span key={s} className="rounded-md border border-[var(--color-border)] px-2 py-0.5 text-xs">
                  {rotuloDe(statusProjetoOpcoes, s)}
                </span>
              ))}
            </div>
          )}
          {projeto.instituicao && (
            <div className="mb-1.5">
              <span className="text-[var(--color-muted-2)]">Instituição:</span>{' '}
              <span
                className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold"
                style={{ color: corInstituicao[projeto.instituicao], background: corInstituicaoSoft[projeto.instituicao] }}
              >
                {rotuloDe(instituicaoOpcoes, projeto.instituicao)}
              </span>
            </div>
          )}
          <div className="mb-1.5 text-[var(--color-muted-2)]">
            Valor orçado:{' '}
            <span className="font-mono font-semibold text-[var(--color-ink)]">
              {projeto.valorOrcado != null ? formatarMoeda(projeto.valorOrcado) : '—'}
            </span>
          </div>
          <div className="mb-4 text-[var(--color-muted-2)]">
            Coordenador: <span className="text-[var(--color-ink)]">{projeto.coordenador ?? '—'}</span>
          </div>
          <div className="mb-1.5 text-[var(--color-muted-2)]">Descrição:</div>
          <p className="text-sm text-[var(--color-muted-3)]">{projeto.descricao || 'Sem descrição.'}</p>
        </div>

        <div>
          <div className="mb-3 text-lg font-semibold">Rubricas</div>
          {rubricasQ.isPending ? (
            <Carregando />
          ) : rubricasQ.isError ? (
            <ErroCarga erro={rubricasQ.error} aoTentarNovamente={rubricasQ.refetch} />
          ) : rubricas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhuma rubrica cadastrada.</p>
          ) : (
            <div className="rounded-[9px] border border-[var(--color-border)] p-2">
              {rubricas.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => aoAbrirRubrica(r.id)}
                  aria-label={`Ver a rubrica ${r.nome} na execução financeira`}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-md p-2 text-left hover:bg-[var(--color-app-bg)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
                >
                  {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corSemaforo[r.status] }} />}
                  <span>{r.nome}</span>
                  {r.status ? (
                    <span className="ml-auto text-xs font-bold" style={{ color: corSemaforo[r.status] }}>
                      {r.status}
                    </span>
                  ) : (
                    <span className="ml-auto font-mono text-xs text-[var(--color-muted-3)]">
                      {r.valorPrevisto != null ? formatarMoeda(r.valorPrevisto) : '—'}
                    </span>
                  )}
                  <span aria-hidden="true" className="text-[var(--color-muted-4)]">›</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col items-start gap-4">
          <div className="text-lg font-semibold">Painel de Risco</div>
          <Gauge
            percentual={projeto.consumo ?? null}
            valor={projeto.consumo != null ? `${projeto.consumo}%` : '—'}
            sufixo="consumo"
            rotulo="Orçamento"
          />
          <Gauge
            percentual={null}
            valor={projeto.atrasoMeses != null ? `${projeto.atrasoMeses}` : '—'}
            sufixo="meses atraso"
            rotulo="Cronograma"
          />
          <Limiares projeto={projeto} />
        </div>
      </div>
    </section>
  )
}

// Limiares de alerta do projeto. Criar e editar só aparecem com RECURSOS.limiares (o backend não tem o router).
function Limiares({ projeto }) {
  const ui = useUi()

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between">
        <div className="font-semibold">Limiares de alerta</div>
        {RECURSOS.limiares && (
          <button
            onClick={() => ui.openForm('limiar', { projetoId: projeto.id })}
            className="text-sm font-medium text-[var(--color-accent)] hover:underline"
          >
            + limiar
          </button>
        )}
      </div>
      {projeto.limiares.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhum limiar configurado.</p>
      ) : (
        <div className="flex flex-col gap-1">
          {projeto.limiares.map((l) => (
            <div
              key={l.id}
              className="flex items-center gap-2 rounded-md border border-[var(--color-border-soft)] px-2.5 py-1.5 text-sm"
              style={{ opacity: l.ativo ? 1 : 0.5 }}
            >
              <span className="font-bold" style={{ color: corNivelAlerta[l.nivel] }}>
                {rotuloDe(nivelAlertaOpcoes, l.nivel)}
              </span>
              <span className="text-[var(--color-muted-2)]">
                {l.tipo === 'ORCAMENTO' ? `orçamento ≥ ${Number(l.porcentagem)}%` : `${l.diasAntecedencia} dias de antecedência`}
              </span>
              {RECURSOS.limiares && (
                <button
                  onClick={() => ui.openForm('limiar', l)}
                  aria-label="Editar limiar"
                  className="ml-auto text-[var(--color-accent)]"
                >
                  <Icon name="editar" size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
