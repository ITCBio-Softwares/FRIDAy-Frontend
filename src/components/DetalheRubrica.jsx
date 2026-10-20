import { categoriaRubricaOpcoes, corSemaforo, formatarData, formatarMoeda, naturezaDespesaOpcoes, rotuloDe, situacaoFinanceiraOpcoes } from '../data/dados'
import { useModalAcessivel } from '../hooks/useModalAcessivel'
import Icon, { IconeColorido } from './Icon'

function Item({ rotulo, children }) {
  return (
    <div>
      <dt className="text-xs text-[var(--color-muted-3)]">{rotulo}</dt>
      <dd className="mt-0.5 whitespace-pre-line">{children}</dd>
    </div>
  )
}

const periodo = (inicio, fim) => (inicio || fim ? `${formatarData(inicio)} a ${formatarData(fim)}` : '—')

// Center peek com o detalhe de uma rubrica: especificações (categoria, natureza, vigência, valores) e a
// lista completa de deduções. Abre ao clicar no cartão em ExecucaoFinanceira.jsx (fora dos botões internos).
// `saldosNegativosHerdados`: [{ id (rubricaEtapaId), valor, rotuloEtapa, rotuloOrigem }], uma por fatia desta
// rubrica que recebeu saldo negativo de uma etapa anterior já encerrada — cada uma oferece devolvê-lo.
export default function DetalheRubrica({ rubrica: r, deducoes, saldosNegativosHerdados = [], aoDevolverSaldoNegativo, aoEditarRubrica, aoEditarDeducao, aoNovaDeducao, aoFechar }) {
  const ref = useModalAcessivel(true)

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-detalhe-rubrica"
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-1 flex items-start justify-between gap-3">
          <h2 id="titulo-detalhe-rubrica" className="font-serif text-xl font-semibold">
            {r.nome}
          </h2>
          {r.status && (
            <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold" style={{ color: corSemaforo[r.status] }}>
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: corSemaforo[r.status] }} />
              {r.status}
            </span>
          )}
        </div>

        <div className="mt-3 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-x-6 gap-y-3 text-sm">
            <Item rotulo="Categoria">{rotuloDe(categoriaRubricaOpcoes, r.categoria) || '—'}</Item>
            <Item rotulo="Natureza da despesa">{rotuloDe(naturezaDespesaOpcoes, r.naturezaDespesa) || '—'}</Item>
            <Item rotulo="Vigência">{periodo(r.dataInicio, r.dataConclusao)}</Item>
            <Item rotulo="Valor orçado">{r.valorOrcado != null ? formatarMoeda(r.valorOrcado) : '—'}</Item>
            <Item rotulo="Gasto anterior ao sistema">{r.gastoAnterior != null ? formatarMoeda(r.gastoAnterior) : '—'}</Item>
            <Item rotulo="Criado em">{formatarData(r.criadoEm)}</Item>
            {r.observacao && (
              <div className="col-span-full">
                <Item rotulo="Observações">{r.observacao}</Item>
              </div>
            )}
          </dl>

          {saldosNegativosHerdados.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {saldosNegativosHerdados.map((s) => (
                <div
                  key={s.id}
                  role="note"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-critical)] bg-red-50 px-3 py-2 text-sm"
                >
                  <span>
                    Saldo negativo de <strong className="font-mono">{formatarMoeda(Math.abs(s.valor))}</strong> na {s.rotuloEtapa}, recebido da {s.rotuloOrigem}.
                  </span>
                  <button
                    type="button"
                    onClick={() => aoDevolverSaldoNegativo(s.id)}
                    className="shrink-0 rounded-md border border-[var(--color-critical)] px-2.5 py-1 text-xs font-medium text-[var(--color-critical)] hover:bg-red-100"
                  >
                    Devolver à {s.rotuloOrigem}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-muted-2)]">Deduções ({deducoes.length})</span>
              <button
                type="button"
                onClick={aoNovaDeducao}
                title="Nova dedução"
                aria-label="Nova dedução"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-ok-soft)]"
              >
                <IconeColorido name="adicionar" cor="var(--color-ok)" size={20} />
              </button>
            </div>
            {deducoes.length === 0 ? (
              <p className="text-sm text-[var(--color-muted-4)]">Nenhuma dedução lançada.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {deducoes.map((d) => (
                  <li
                    key={d.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-[var(--color-border-soft)] px-2.5 py-1.5 text-sm"
                    style={{ opacity: d.ativo === false ? 0.5 : 1 }}
                  >
                    <span className="font-mono text-xs text-[var(--color-muted-3)]">{d.competencia ?? formatarData(d.dataLancamento)}</span>
                    <span className="min-w-0 flex-1 truncate" title={d.observacao ?? ''}>
                      {d.notaFiscal || rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
                    </span>
                    <span className="font-mono font-semibold">{formatarMoeda(d.valor)}</span>
                    <button
                      type="button"
                      onClick={() => aoEditarDeducao(d)}
                      aria-label={`Editar dedução de ${formatarMoeda(d.valor)} em ${r.nome}`}
                      className="text-[var(--color-accent)]"
                    >
                      <Icon name="editar" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-[var(--color-border-faint)] pt-4">
          <button
            type="button"
            onClick={aoFechar}
            className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)]"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={aoEditarRubrica}
            className="flex items-center gap-1.5 rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
          >
            <Icon name="editar" size={16} /> Editar rubrica
          </button>
        </div>
      </div>
    </div>
  )
}
