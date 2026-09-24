import { useState } from 'react'
import { alertas as alertasIniciais, corPorcentagem } from '../data/dados'

function Coluna({ titulo, itens, lidos, marcar }) {
  return (
    <section>
      <div className="mb-3 text-center text-[17px] text-[var(--color-muted-2)]">{titulo}</div>
      {itens.length === 0 ? (
        <p className="text-center text-sm text-[var(--color-muted-4)]">Nenhum alerta nesta categoria.</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {itens.map((a) => {
            const lido = lidos.includes(a.id)
            return (
              <div
                key={a.id}
                className="flex gap-3 rounded-[9px] border border-[var(--color-border)] bg-white p-3"
                style={{ opacity: lido ? 0.45 : 1 }}
              >
                <div className="h-[34px] w-[34px] shrink-0 rounded-full bg-[var(--color-accent-soft)]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <span className="font-semibold">{a.titulo}</span>
                    <button
                      onClick={() => marcar(a.id)}
                      title={lido ? 'Marcar como não lido' : 'Marcar como lido'}
                      aria-label={`${lido ? 'Marcar como não lido' : 'Marcar como lido'}: ${a.titulo}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-soft)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                    >
                      ✓
                    </button>
                  </div>
                  <div className="my-0.5 mb-2 text-[var(--color-muted-2)]">{a.contexto}</div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 rounded bg-[var(--color-border-faint)]">
                      <div className="h-1.5 rounded" style={{ width: `${a.pct}%`, background: corPorcentagem(a.pct) }} />
                    </div>
                    <span className="font-mono text-xs font-semibold" style={{ color: corPorcentagem(a.pct) }}>
                      {a.pct}%
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default function AlertasPeek() {
  const [lidos, setLidos] = useState([])
  const marcar = (id) => setLidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.concat(id)))

  const cronograma = alertasIniciais.filter((a) => a.grupo === 'cronograma')
  const orcamento = alertasIniciais.filter((a) => a.grupo === 'orcamento')

  return (
    <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2">
      <Coluna titulo="Cronograma" itens={cronograma} lidos={lidos} marcar={marcar} />
      <Coluna titulo="Orçamento" itens={orcamento} lidos={lidos} marcar={marcar} />
    </div>
  )
}
