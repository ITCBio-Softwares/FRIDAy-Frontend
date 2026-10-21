import { formatarData, formatarMoeda, rotuloDe, situacaoFinanceiraOpcoes } from '../../../data/dados'
import { useUi } from '../../../context/useUi'
import Icon, { IconeColorido } from '../../../components/Icon'

export function CartaoFatiaRubrica({ rubrica: r, rubricaEtapa: re, deducoes, aoAbrir, aoEditarRubrica }) {
  const ui = useUi()
  const saldo = Number(re.saldo ?? 0)
  const sobra = Number(re.sobraRecebida ?? 0)
  return (
    <div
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
      className="flex max-w-[420px] cursor-pointer flex-col rounded-xl border border-border bg-white p-4 hover:border-accent"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        {/* nome sempre em 2 linhas e cada bloco abaixo com altura fixa: o saldo negativo ou a sobra recebida não
            empurram nada, e os cartões da mesma linha ficam alinhados entre si */}
        <h3 className="line-clamp-2 min-h-[2lh] text-lg font-semibold leading-snug" title={r.nome}>
          {r.nome}
        </h3>
        <button
          onClick={aoEditarRubrica}
          title="Editar rubrica geral"
          aria-label={`Editar rubrica geral ${r.nome}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-accent hover:bg-accent-soft"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <dt className="text-muted-3">Orçado nesta etapa</dt>
        <dd className="text-right font-mono">{formatarMoeda(re.orcado)}</dd>
        <dt className="text-muted-3">Deduzido</dt>
        <dd className="text-right font-mono">{formatarMoeda(re.deduzido)}</dd>
        <dt className="text-muted-3">Saldo</dt>
        <dd className="text-right font-mono font-semibold" style={{ color: saldo < 0 ? 'var(--color-critical)' : undefined }} title={saldo < 0 ? 'Acima do orçado' : undefined}>
          {saldo < 0 && <span aria-hidden="true">⚠ </span>}
          {saldo < 0 && <span className="sr-only">Acima do orçado: </span>}
          {formatarMoeda(saldo)}
        </dd>
      </dl>
      {/* a linha da sobra recebida sempre existe (vazia quando não há), pra não mudar a altura do cartão */}
      <div className="mb-2 mt-1 min-h-4 text-xs" style={{ color: sobra < 0 ? 'var(--color-critical)' : 'var(--color-muted-3)' }}>
        {sobra !== 0 && (
          <>
            {sobra < 0 ? '− negativo recebido da etapa anterior: ' : '+ recebido da etapa anterior: '}
            {formatarMoeda(Math.abs(sobra))}
          </>
        )}
      </div>
      <div className="h-[115px] overflow-y-auto pr-0.5 [scrollbar-width:thin]">
        {deducoes.map((d) => (
          <div
            key={d.id}
            className="mt-2 flex items-center gap-2 border-t border-border-faint pt-2 text-sm"
            style={{ opacity: d.ativo === false ? 0.5 : 1 }}
          >
            <span className="font-mono text-xs text-muted-3">{d.competencia ?? formatarData(d.dataLancamento)}</span>
            <span className="min-w-0 flex-1 truncate" title={d.observacao ?? ''}>
              {d.notaFiscal || rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
            </span>
            <span className="font-mono">{formatarMoeda(d.valor)}</span>
          </div>
        ))}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          ui.openForm('deducao', { rubricaEtapaId: re.id })
        }}
        title="Nova dedução nesta etapa"
        aria-label={`Nova dedução em ${r.nome}, nesta etapa`}
        className="mt-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-ok-soft"
      >
        <IconeColorido name="adicionar" cor="var(--color-ok)" size={20} />
      </button>
    </div>
  )
}
