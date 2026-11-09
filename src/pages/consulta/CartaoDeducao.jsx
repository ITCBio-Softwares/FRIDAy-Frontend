import { situacaoFinanceiraOpcoes } from '../../data/enums'
import { formatarData, formatarMoeda, rotuloDe } from '../../data/formatadores'
import { BotaoEditar } from '../../components/Botoes'

// `cor`: a mesma cor do projeto dela (corPorPosicao), pra ficar fácil ver de relance quais lançamentos são
// do mesmo projeto numa lista com vários — mesma convenção visual de Contas.jsx/Financiadores.jsx.
export function CartaoDeducao({ d, cor, aoEditar, aoCriarLembrete }) {
  return (
    <article className="rounded-xl border border-border bg-white p-4" style={{ borderTop: cor ? `3px solid ${cor.cor}` : undefined }}>
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="font-mono text-2xl font-semibold">{formatarMoeda(d.valor)}</span>
        <BotaoEditar rotulo={`Editar lançamento de ${formatarMoeda(d.valor)}`} onClick={aoEditar} />
      </div>
      <div className="mb-2 text-xs font-semibold text-accent">{rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}</div>
      <div className="text-muted-1">
        {d.rubrica ?? '—'}
        {d.projeto && <span className="text-muted-3"> — {d.projeto}</span>}
      </div>
      <div className="mb-2 text-sm text-muted-3">
        {d.financiador ?? 'Sem financiador'}
        {d.conta && <span> · {d.conta}</span>}
        {d.etapaFinanceiroNumero != null && <span> · Etapa {d.etapaFinanceiroNumero}</span>}
      </div>
      <div className="mb-2 font-mono text-xs text-muted-4">
        {d.competencia ?? '—'} · lançada em {formatarData(d.dataLancamento)}
      </div>
      {d.notaFiscal && <div className="text-xs text-muted-3">NF: {d.notaFiscal}</div>}
      {d.lembrarPagamento && d.dataPrevistaPagamento && (
        <div className="mt-1 text-xs font-semibold text-accent">Lembrete de pagamento: {formatarData(d.dataPrevistaPagamento)}</div>
      )}
      {d.observacao && (
        <p className="mt-1 line-clamp-2 text-sm text-muted-3" title={d.observacao}>
          {d.observacao}
        </p>
      )}
      {d.situacaoFinanceira === 'A_PAGAR' && !d.lembrarPagamento && aoCriarLembrete && (
        <button
          type="button"
          onClick={aoCriarLembrete}
          aria-label={`Criar lembrete de pagamento do lançamento de ${formatarMoeda(d.valor)}`}
          className="mt-3 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-1 hover:border-accent hover:text-accent"
        >
          Criar lembrete de pagamento
        </button>
      )}
    </article>
  )
}
