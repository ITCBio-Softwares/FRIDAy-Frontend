import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  corNivelAlerta,
  corStatusMetaOuEtapa,
  formatarData,
  formatarMoeda,
  nivelAlertaOpcoes,
  rotuloDe,
  rotuloProjeto,
  statusFinanceiroOpcoes,
  statusMetaOuEtapaOpcoes,
  statusProjetoOpcoes,
} from '../data/dados'
import {
  useCronogramaDoProjeto,
  useDeducoes,
  useEtapas,
  useMetas,
  useProdutos,
  useProjeto,
  useRubricasDoProjeto,
} from '../hooks/useDados'
import { useUi } from '../context/UiContext'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'
import IconeElemento from '../components/IconeElemento'
import { DetalheEtapa, DetalheMeta } from '../components/DetalhePlanejamento'

const corRubrica = { OK: 'var(--color-ok)', 'ATENÇÃO': 'var(--color-warn)', 'CRÍTICO': 'var(--color-critical)' }

function Gauge({ percentual, valor, sufixo, rotulo }) {
  const angulo = percentual == null ? 0 : 225 + (percentual / 100) * 243

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-full"
        style={{
          background: `conic-gradient(from 225deg, var(--color-ok) 0 50.6%, var(--color-warn) 50.6% 60.7%, var(--color-critical) 60.7% 67.5%, var(--color-app-bg) 67.5% 100%)`,
        }}
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white">
          <div className="text-center">
            <div className="font-mono text-[19px] font-medium">{valor}</div>
            <div className="text-[10px] text-[var(--color-muted-4)]">{sufixo}</div>
          </div>
        </div>
        <div
          className="absolute bottom-1/2 left-1/2 h-[55px] w-[2.5px] rounded bg-[var(--color-ink)]"
          style={{ transformOrigin: 'bottom center', transform: `rotate(${angulo}deg)` }}
        />
        <div className="absolute h-[11px] w-[11px] rounded-full bg-[var(--color-ink)]" />
      </div>
      <div>
        <div className="mb-1.5 font-semibold">{rotulo}</div>
        <div className="flex flex-col gap-1 text-[11px] text-[var(--color-muted-2)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-ok)' }} /> OK
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-warn)' }} /> ATENÇÃO
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-critical)' }} /> CRÍTICO
          </span>
        </div>
      </div>
    </div>
  )
}

export default function ProjetoDetalhe() {
  const { id } = useParams()
  // A aba fica na URL (?aba=financeiro): ao voltar de um formulário, cai na aba de onde a pessoa saiu.
  const [params, setParams] = useSearchParams()
  const aba = ['geral', 'financeiro', 'plano'].includes(params.get('aba')) ? params.get('aba') : 'geral'
  const setAba = (nova) => setParams({ aba: nova }, { replace: true })
  // Clicar numa rubrica da Visão Geral abre a Execução Financeira com o cartão dela destacado (?rubrica=).
  const rubricaDestaque = aba === 'financeiro' ? params.get('rubrica') : null
  const abrirRubrica = (rubricaId) => {
    setBuscaRubrica('')
    setParams({ aba: 'financeiro', rubrica: rubricaId })
  }
  const [buscaRubrica, setBuscaRubrica] = useState('')
  const ui = useUi()
  const projetoQ = useProjeto(id)
  const rubricasQ = useRubricasDoProjeto(id)
  const cronogramaQ = useCronogramaDoProjeto(id)
  const deducoesQ = useDeducoes()
  // Dados para a visão detalhada de metas e etapas (Planejamento Físico).
  const metasQ = useMetas()
  const etapasQ = useEtapas()
  const produtosQ = useProdutos()
  const [expandidos, setExpandidos] = useState([])
  const alternarDetalhe = (nid) => setExpandidos((l) => (l.includes(nid) ? l.filter((x) => x !== nid) : [...l, nid]))
  const metasPorId = new Map((metasQ.data ?? []).map((m) => [m.id, m]))
  const etapasPorId = new Map((etapasQ.data ?? []).map((e) => [e.id, e]))
  const produtosDoProjeto = (produtosQ.data ?? []).filter((p) => p.projetoId === id)

  useEffect(() => {
    if (!rubricaDestaque || !rubricasQ.isSuccess) return
    document.getElementById(`rubrica-${rubricaDestaque}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [rubricaDestaque, rubricasQ.isSuccess])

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
  const rubricas = rubricasQ.data ?? []
  const cronogramaProjeto = cronogramaQ.data ?? []
  // A Alocar = valor orçado no projeto − soma das previsões das rubricas (MODULOS_E_FUNCIONALIDADES.md, módulo 3).
  const saldoAAlocar =
    projeto.valorOrcado != null && rubricasQ.isSuccess
      ? Number(projeto.valorOrcado) - rubricas.reduce((s, r) => s + Number(r.valorPrevisto ?? 0), 0)
      : null
  const rubricasFiltradas = rubricas.filter((r) => r.nome.toLowerCase().includes(buscaRubrica.toLowerCase()))

  const abas = [
    ['geral', 'Visão Geral'],
    ['financeiro', 'Execução Financeira'],
    ['plano', 'Planejamento Físico'],
  ]

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-[18px] flex gap-0.5 border-b border-[var(--color-border)]">
        {abas.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setAba(key)}
            className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-4 py-2.5 font-medium ${
              aba === key ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-2)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {aba === 'geral' && (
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
              {projeto.apelido && projeto.nome && (
                <div className="text-[var(--color-muted-2)]">{projeto.nome}</div>
              )}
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
              {projeto.escopo && (
                <div className="mb-1.5">
                  <span className="text-[var(--color-muted-2)]">Escopo:</span>{' '}
                  <span className="rounded-md border border-[var(--color-border)] px-2 py-0.5 font-mono text-xs">
                    {projeto.escopo}
                  </span>
                </div>
              )}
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
                      onClick={() => abrirRubrica(r.id)}
                      aria-label={`Ver a rubrica ${r.nome} na execução financeira`}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-md p-2 text-left hover:bg-[var(--color-app-bg)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
                    >
                      {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corRubrica[r.status] }} />}
                      <span>{r.nome}</span>
                      {r.status ? (
                        <span className="ml-auto text-xs font-bold" style={{ color: corRubrica[r.status] }}>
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

              <div className="w-full">
                <div className="mb-2 flex items-center justify-between">
                  <div className="font-semibold">Limiares de alerta</div>
                  <button
                    onClick={() => ui.openForm('limiar', { projetoId: projeto.id })}
                    className="text-sm font-medium text-[var(--color-accent)] hover:underline"
                  >
                    + limiar
                  </button>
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
                        <button
                          onClick={() => ui.openForm('limiar', l)}
                          aria-label="Editar limiar"
                          className="ml-auto text-[var(--color-accent)]"
                        >
                          <Icon name="editar" size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {aba === 'financeiro' && (
        <div>
          <div className="mb-4 rounded-[9px] border border-[var(--color-border)] bg-white p-3 text-center font-medium">
            Saldo a alocar:{' '}
            <span className="font-mono" style={{ color: saldoAAlocar == null || saldoAAlocar === 0 ? undefined : saldoAAlocar < 0 ? 'var(--color-critical)' : 'var(--color-warn)' }}>
              {saldoAAlocar != null ? formatarMoeda(saldoAAlocar) : '—'}
            </span>
            {saldoAAlocar === 0 && <span className="ml-2 text-xs text-[var(--color-ok)]">orçamento totalmente distribuído</span>}
            {saldoAAlocar < 0 && <span className="ml-2 text-xs text-[var(--color-critical)]">as rubricas passam do orçamento</span>}
          </div>
          <div className="mb-4 flex items-center gap-3">
            <form
              role="search"
              aria-label="Buscar rubricas"
              onSubmit={(e) => e.preventDefault()}
              className="flex flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2"
            >
              <span aria-hidden="true" className="text-[var(--color-muted-4)]">⌕</span>
              <input
                type="search"
                value={buscaRubrica}
                onChange={(e) => setBuscaRubrica(e.target.value)}
                placeholder="buscar rubrica"
                aria-label="Buscar rubrica"
                className="flex-1 border-none bg-transparent outline-none"
              />
            </form>
            <button
              onClick={() => ui.openForm('rubrica', { projetoId: projeto.id })}
              title="Nova rubrica"
              aria-label="Nova rubrica"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
            >
              <Icon name="adicionar" size={28} />
            </button>
          </div>
          {rubricasQ.isPending ? (
            <Carregando />
          ) : rubricasQ.isError ? (
            <ErroCarga erro={rubricasQ.error} aoTentarNovamente={rubricasQ.refetch} />
          ) : rubricasFiltradas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">
              {rubricas.length === 0 ? 'Nenhuma rubrica cadastrada.' : 'Nenhuma rubrica corresponde à busca.'}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
              {rubricasFiltradas.map((r) => (
                <div
                  key={r.id}
                  id={`rubrica-${r.id}`}
                  className={`rounded-xl border bg-white p-4 ${
                    r.id === rubricaDestaque
                      ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]'
                      : 'border-[var(--color-border)]'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[22px] font-semibold">{r.nome}</span>
                    <button
                      onClick={() => ui.openForm('rubrica', r)}
                      title="Editar"
                      aria-label={`Editar ${r.nome}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                    >
                      <Icon name="editar" size={16} />
                    </button>
                  </div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="text-[13px] text-[var(--color-muted-2)]">Valor Previsto:</span>
                    <span className="font-mono text-sm">
                      {r.valorPrevisto != null ? formatarMoeda(r.valorPrevisto) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--color-muted-4)]">
                      Criado em: {formatarData(r.criadoEm)}
                    </span>
                    {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corRubrica[r.status] }} />}
                  </div>
                  {(deducoesQ.data ?? [])
                    .filter((d) => d.rubricaId === r.id)
                    .map((d) => (
                      <div
                        key={d.id}
                        className="mt-2 flex items-center gap-2 border-t border-[var(--color-border-faint)] pt-2 text-sm"
                        style={{ opacity: d.ativo === false ? 0.5 : 1 }}
                      >
                        <span className="font-mono text-xs text-[var(--color-muted-3)]">{d.competencia ?? formatarData(d.dataLancamento)}</span>
                        <span className="min-w-0 flex-1 truncate" title={d.observacao ?? ''}>
                          {d.notaFiscal || rotuloDe(statusFinanceiroOpcoes, d.statusFinanceiro)}
                        </span>
                        <span className="font-mono">{formatarMoeda(d.valor)}</span>
                        <button
                          onClick={() => ui.openForm('deducao', d)}
                          aria-label={`Editar dedução de ${formatarMoeda(d.valor)} em ${r.nome}`}
                          className="text-[var(--color-accent)]"
                        >
                          <Icon name="editar" size={16} />
                        </button>
                      </div>
                    ))}
                  <button
                    onClick={() => ui.openForm('deducao', { rubricaId: r.id })}
                    aria-label={`Nova dedução em ${r.nome}`}
                    className="mt-3 w-fit rounded-md border border-[var(--color-accent)] px-3 py-1.5 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                  >
                    + dedução
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {aba === 'plano' && (
        <section className="min-h-[360px] rounded-xl border border-[var(--color-border)] bg-white p-6">
          <div className="flex max-w-[980px] flex-col gap-0.5">
            {cronogramaQ.isPending && <Carregando />}
            {cronogramaQ.isError && <ErroCarga erro={cronogramaQ.error} aoTentarNovamente={cronogramaQ.refetch} />}
            {cronogramaQ.isSuccess && cronogramaProjeto.length === 0 && (
              <p className="mb-2 text-sm text-[var(--color-muted-4)]">Nenhuma meta cadastrada ainda.</p>
            )}
            {cronogramaProjeto.map((n) => {
              const meta = n.tipo === 'meta'
              const aberto = expandidos.includes(n.id)
              const etapaDoNo = meta ? null : etapasPorId.get(n.id)
              const produtosDoNo = meta
                ? produtosDoProjeto.filter((p) => p.metaId === n.id)
                : produtosDoProjeto.filter((p) => p.etapaId === n.id)
              const botaoDeAcao =
                'shrink-0 rounded-md border border-[var(--color-accent)] px-2.5 py-1 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]'
              return (
                <div key={n.id} style={{ paddingLeft: n.nivel * 26 }}>
                  <div className="flex flex-wrap items-center gap-2 rounded-md p-1.5 hover:bg-[var(--color-app-bg)]">
                    <button
                      type="button"
                      onClick={() => alternarDetalhe(n.id)}
                      aria-expanded={aberto}
                      aria-controls={`detalhe-${n.id}`}
                      title={aberto ? 'Ocultar detalhes' : 'Ver detalhes'}
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 text-left"
                      style={{ fontWeight: meta ? 600 : 400 }}
                    >
                      <span aria-hidden="true" className="w-3 shrink-0 text-xs text-[var(--color-muted-3)]">
                        {aberto ? '▾' : '▸'}
                      </span>
                      <IconeElemento tipo={meta ? 'meta' : 'etapa'} size={meta ? 20 : 18} />
                      <span>{n.rotulo}</span>
                    </button>
                    {n.status && (
                      <span
                        className="flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                        style={{ color: corStatusMetaOuEtapa[n.status], borderColor: corStatusMetaOuEtapa[n.status] }}
                      >
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: corStatusMetaOuEtapa[n.status] }} />
                        {rotuloDe(statusMetaOuEtapaOpcoes, n.status)}
                      </span>
                    )}
                    {meta && (
                      <button
                        type="button"
                        onClick={() => ui.openForm('etapa', { metaId: n.id })}
                        aria-label={`Nova etapa em ${n.rotulo}`}
                        className={botaoDeAcao}
                      >
                        + etapa
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => ui.openForm('produto', meta ? { metaId: n.id } : { metaId: etapaDoNo?.metaId, etapaId: n.id })}
                      aria-label={`Novo produto em ${n.rotulo}`}
                      className={botaoDeAcao}
                    >
                      + produto
                    </button>
                    <button
                      type="button"
                      onClick={() => ui.openForm(meta ? 'meta' : 'etapa', { id: n.id })}
                      title="Editar"
                      aria-label={`Editar ${n.rotulo}`}
                      className="shrink-0 rounded-md px-2 py-1 text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                    >
                      <Icon name="editar" size={16} />
                    </button>
                  </div>
                  {aberto && (
                    <div className="mb-2 ml-6">
                      {meta ? (
                        <DetalheMeta
                          id={`detalhe-${n.id}`}
                          meta={metasPorId.get(n.id)}
                          etapas={cronogramaProjeto.filter((x) => x.tipo === 'etapa' && etapasPorId.get(x.id)?.metaId === n.id)}
                          produtos={produtosDoNo}
                          aoEditarProduto={(p) => ui.openForm('produto', p)}
                        />
                      ) : (
                        <DetalheEtapa
                          id={`detalhe-${n.id}`}
                          etapa={etapaDoNo}
                          produtos={produtosDoNo}
                          aoEditarProduto={(p) => ui.openForm('produto', p)}
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
            <button
              onClick={() => ui.openForm('meta', { projetoId: projeto.id })}
              className="mt-2 flex w-fit items-center gap-2.5 rounded-md p-1.5 font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
            >
              <Icon name="adicionar" size={24} />
              Nova meta
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
