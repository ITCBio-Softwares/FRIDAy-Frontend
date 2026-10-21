import { formatarData, formatarMoeda, rotuloDe, situacaoFinanceiraOpcoes } from '../../data/dados'
import { BotaoEditar } from '../../components/Botoes'

// `cor`: a mesma cor do projeto dela (corDoProjeto), pra ficar fácil ver de relance quais lançamentos são
// do mesmo projeto numa lista com vários — mesma convenção visual de Contas.jsx/Financiadores.jsx.
export function CartaoDeducao({ d, cor, aoEditar }) {
  return (
    <article
      className="rounded-xl border border-border bg-white p-4"
      style={{ opacity: d.ativo === false ? 0.6 : 1, borderTop: cor ? `3px solid ${cor.cor}` : undefined }}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="font-mono text-2xl font-semibold">{formatarMoeda(d.valor)}</span>
        <BotaoEditar rotulo={`Editar dedução de ${formatarMoeda(d.valor)}`} onClick={aoEditar} />
      </div>
      <div className="mb-2 text-xs font-semibold text-accent">
        {rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
        {d.ativo === false && <span className="ml-2 text-critical">Inativa</span>}
      </div>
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
      {d.observacao && (
        <p className="mt-1 line-clamp-2 text-sm text-muted-3" title={d.observacao}>
          {d.observacao}
        </p>
      )}
    </article>
  )
}
