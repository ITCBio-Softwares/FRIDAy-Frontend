import { useEffect, useState } from 'react'
import { corSemaforo, formatarData, formatarMoeda, rotuloDe, statusFinanceiroOpcoes } from '../../data/dados'
import { useDeducoes, useRubricasDoProjeto } from '../../hooks/useDados'
import { useUi } from '../../context/UiContext'
import { Carregando, ErroCarga } from '../../components/Estados'
import Icon from '../../components/Icon'

// Aba "Execução Financeira": saldo a alocar, busca de rubricas e, em cada rubrica, as suas deduções.
// `rubricaDestaque` (vem da Visão Geral, pela URL) rola até o cartão da rubrica e o destaca.
export default function ExecucaoFinanceira({ projeto, rubricaDestaque }) {
  const ui = useUi()
  const [busca, setBusca] = useState('')
  const rubricasQ = useRubricasDoProjeto(projeto.id)
  const deducoesQ = useDeducoes()
  const rubricas = rubricasQ.data ?? []

  useEffect(() => {
    if (!rubricaDestaque || !rubricasQ.isSuccess) return
    document.getElementById(`rubrica-${rubricaDestaque}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [rubricaDestaque, rubricasQ.isSuccess])

  // A Alocar = valor orçado no projeto − soma das previsões das rubricas (MODULOS_E_FUNCIONALIDADES.md, módulo 3).
  const saldoAAlocar =
    projeto.valorOrcado != null && rubricasQ.isSuccess
      ? Number(projeto.valorOrcado) - rubricas.reduce((s, r) => s + Number(r.valorPrevisto ?? 0), 0)
      : null
  const rubricasFiltradas = rubricas.filter((r) => r.nome.toLowerCase().includes(busca.toLowerCase()))

  return (
    <div>
      <div className="mb-4 rounded-[9px] border border-[var(--color-border)] bg-white p-3 text-center font-medium">
        Saldo a alocar:{' '}
        <span
          className="font-mono"
          style={{ color: saldoAAlocar == null || saldoAAlocar === 0 ? undefined : saldoAAlocar < 0 ? 'var(--color-critical)' : 'var(--color-warn)' }}
        >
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
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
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
            <CartaoRubrica key={r.id} rubrica={r} deducoes={(deducoesQ.data ?? []).filter((d) => d.rubricaId === r.id)} destacada={r.id === rubricaDestaque} />
          ))}
        </div>
      )}
    </div>
  )
}

function CartaoRubrica({ rubrica: r, deducoes, destacada }) {
  const ui = useUi()

  return (
    <div
      id={`rubrica-${r.id}`}
      className={`rounded-xl border bg-white p-4 ${
        destacada ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]' : 'border-[var(--color-border)]'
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
        <span className="font-mono text-sm">{r.valorPrevisto != null ? formatarMoeda(r.valorPrevisto) : '—'}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[var(--color-muted-4)]">Criado em: {formatarData(r.criadoEm)}</span>
        {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corSemaforo[r.status] }} />}
      </div>
      {deducoes.map((d) => (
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
  )
}
