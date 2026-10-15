import { useEffect, useState } from 'react'
import { corSemaforo, formatarData, formatarMoeda, rotuloDe, situacaoFinanceiraOpcoes } from '../../data/dados'
import { useDeducoes, useRubricasDoProjeto } from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import Icon, { IconeColorido } from '../../components/Icon'
import DetalheRubrica from '../../components/DetalheRubrica'

// Aba "Orçamento": saldo a alocar, busca de rubricas e, em cada rubrica, as suas deduções.
// `rubricaDestaque` (vem da Visão Geral, pela URL) rola até o cartão da rubrica e o destaca.
// Clicar num cartão (fora dos botões internos) abre o detalhe completo em center peek (`DetalheRubrica`).
export default function ExecucaoFinanceira({ projeto, rubricaDestaque }) {
  const ui = useUi()
  const [busca, setBusca] = useState('')
  const [detalheId, setDetalheId] = useState(null)
  const rubricasQ = useRubricasDoProjeto(projeto.id)
  const deducoesQ = useDeducoes()
  const rubricas = rubricasQ.data ?? []
  const deducoesDaRubricaDetalhada = (deducoesQ.data ?? []).filter((d) => d.rubricaId === detalheId)
  const rubricaDetalhada = rubricas.find((r) => r.id === detalheId)

  useEffect(() => {
    if (!rubricaDestaque || !rubricasQ.isSuccess) return
    document.getElementById(`rubrica-${rubricaDestaque}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [rubricaDestaque, rubricasQ.isSuccess])

  // A Alocar = valor orçado no projeto − soma dos valores orçados das rubricas (MODULOS_E_FUNCIONALIDADES.md, módulo 3).
  const saldoAAlocar =
    projeto.valorOrcado != null && rubricasQ.isSuccess
      ? Number(projeto.valorOrcado) - rubricas.reduce((s, r) => s + Number(r.valorOrcado ?? 0), 0)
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
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {rubricasFiltradas.map((r) => (
            <CartaoRubrica
              key={r.id}
              rubrica={r}
              deducoes={(deducoesQ.data ?? []).filter((d) => d.rubricaId === r.id)}
              destacada={r.id === rubricaDestaque}
              aoAbrir={() => setDetalheId(r.id)}
            />
          ))}
        </div>
      )}

      {rubricaDetalhada && (
        <DetalheRubrica
          rubrica={rubricaDetalhada}
          deducoes={deducoesDaRubricaDetalhada}
          aoFechar={() => setDetalheId(null)}
          aoEditarRubrica={() => {
            setDetalheId(null)
            ui.openForm('rubrica', rubricaDetalhada)
          }}
          aoEditarDeducao={(d) => {
            setDetalheId(null)
            ui.openForm('deducao', d)
          }}
          aoNovaDeducao={() => {
            setDetalheId(null)
            ui.openForm('deducao', { rubricaId: rubricaDetalhada.id })
          }}
        />
      )}
    </div>
  )
}

function CartaoRubrica({ rubrica: r, deducoes, destacada, aoAbrir }) {
  const ui = useUi()
  // Saldo da rubrica = valor orçado − executado (já calculado pelo backend, GET /rubricas — mesma conta de
  // GET /rubricas/{id}/saldo: só conta deduções pagas e ativas, não as "a pagar" ainda em aberto).
  const saldo = r.valorOrcado != null ? Number(r.valorOrcado) - Number(r.valorExecutado ?? 0) : null

  return (
    <div
      id={`rubrica-${r.id}`}
      role="button"
      tabIndex={0}
      aria-label={`Ver detalhes da rubrica ${r.nome}`}
      onClick={aoAbrir}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          aoAbrir()
        }
      }}
      className={`flex max-w-[420px] cursor-pointer flex-col rounded-xl border bg-white p-4 hover:border-[var(--color-accent)] ${
        destacada ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]' : 'border-[var(--color-border)]'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[22px] font-semibold">{r.nome}</span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            ui.openForm('rubrica', r)
          }}
          title="Editar"
          aria-label={`Editar ${r.nome}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-[13px] text-[var(--color-muted-2)]">Saldo:</span>
        <span className="font-mono text-sm" style={{ color: saldo != null && saldo < 0 ? 'var(--color-critical)' : undefined }}>
          {saldo != null ? formatarMoeda(saldo) : '—'}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[var(--color-muted-4)]">Criado em: {formatarData(r.criadoEm)}</span>
        {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corSemaforo[r.status] }} />}
      </div>
      {/* Prévia: só as 3 primeiras cabem sem rolar; as demais ficam num scroll (o peek mostra a lista inteira). */}
      <div className="max-h-[115px] overflow-y-auto pr-0.5 [scrollbar-width:thin]">
        {deducoes.map((d) => (
          <div
            key={d.id}
            className="mt-2 flex items-center gap-2 border-t border-[var(--color-border-faint)] pt-2 text-sm"
            style={{ opacity: d.ativo === false ? 0.5 : 1 }}
          >
            <span className="font-mono text-xs text-[var(--color-muted-3)]">{d.competencia ?? formatarData(d.dataLancamento)}</span>
            <span className="min-w-0 flex-1 truncate" title={d.observacao ?? ''}>
              {d.notaFiscal || rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
            </span>
            <span className="font-mono">{formatarMoeda(d.valor)}</span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                ui.openForm('deducao', d)
              }}
              aria-label={`Editar dedução de ${formatarMoeda(d.valor)} em ${r.nome}`}
              className="text-[var(--color-accent)]"
            >
              <Icon name="editar" size={16} />
            </button>
          </div>
        ))}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          ui.openForm('deducao', { rubricaId: r.id })
        }}
        title="Nova dedução"
        aria-label={`Nova dedução em ${r.nome}`}
        className="mt-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-ok-soft)]"
      >
        <IconeColorido name="adicionar" cor="var(--color-ok)" size={20} />
      </button>
    </div>
  )
}
