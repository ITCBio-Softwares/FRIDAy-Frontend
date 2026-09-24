import { useState } from 'react'
import { financiadores } from '../data/dados'
import { useUi } from '../context/UiContext'

export default function Financiadores() {
  const [idx, setIdx] = useState(0)
  const ui = useUi()
  const n = financiadores.length

  const at = (k) => financiadores[((k % n) + n) % n]
  const atual = n > 0 ? at(idx) : null

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="relative mb-6 flex items-center justify-center gap-3.5">
        <h2 className="font-serif text-[26px] font-semibold">Financiadores</h2>
        <button
          onClick={() => ui.openForm('financiador')}
          title="Novo financiador"
          aria-label="Novo financiador"
          className="absolute right-0 flex h-[34px] w-[34px] items-center justify-center rounded-full border-[1.5px] border-[var(--color-accent)] text-lg font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          +
        </button>
      </div>

      {n === 0 ? (
        <p className="text-center text-sm text-[var(--color-muted-4)]">Nenhum financiador cadastrado ainda.</p>
      ) : (
        <>
          <div className="flex items-center justify-center gap-2.5">
            <button
              onClick={() => setIdx((i) => i - 1)}
              className="text-2xl text-[var(--color-muted-3)]"
              title="Anterior"
              aria-label="Financiador anterior"
            >
              ‹
            </button>

            <div className="flex items-center gap-2">
              <div className="hidden h-[210px] w-14 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-white opacity-50 sm:flex">
                <span className="text-xs text-[var(--color-muted-3)]" style={{ writingMode: 'vertical-rl' }}>
                  {at(idx - 2).nome}
                </span>
              </div>
              <button
                onClick={() => setIdx((i) => i - 1)}
                className="hidden h-[230px] w-[70px] items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-white opacity-75 sm:flex"
              >
                <span className="text-sm text-[var(--color-muted-2)]" style={{ writingMode: 'vertical-rl' }}>
                  {at(idx - 1).nome}
                </span>
              </button>

              <div className="w-[min(280px,70vw)] rounded-xl border border-[var(--color-border)] bg-white p-[18px] text-left shadow-sm">
                <div className="mb-3.5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-[var(--color-app-bg)]" />
                  <div>
                    <div className="text-[17px] font-semibold">{atual.nome}</div>
                    <div className="text-xs text-[var(--color-muted-4)]">{atual.sigla}</div>
                  </div>
                </div>
                <div className="mb-2 text-[var(--color-muted-2)]">Descrição:</div>
                <p className="text-sm text-[var(--color-muted-3)]">{atual.descricao || 'Sem descrição.'}</p>
              </div>

              <button
                onClick={() => setIdx((i) => i + 1)}
                className="hidden h-[230px] w-[70px] items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-white opacity-75 sm:flex"
              >
                <span className="text-sm text-[var(--color-muted-2)]" style={{ writingMode: 'vertical-rl' }}>
                  {at(idx + 1).nome}
                </span>
              </button>
              <div className="hidden h-[210px] w-14 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-white opacity-50 sm:flex">
                <span className="text-xs text-[var(--color-muted-3)]" style={{ writingMode: 'vertical-rl' }}>
                  {at(idx + 2).nome}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIdx((i) => i + 1)}
              className="text-2xl text-[var(--color-muted-3)]"
              title="Próximo"
              aria-label="Próximo financiador"
            >
              ›
            </button>
          </div>

          <div className="mt-5 flex justify-center gap-1.5">
            {financiadores.map((f, i) => (
              <button
                key={f.nome}
                onClick={() => setIdx(i)}
                aria-label={`Ir para ${f.nome}`}
                aria-current={i === ((idx % n) + n) % n ? 'true' : undefined}
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: i === ((idx % n) + n) % n ? 'var(--color-accent)' : 'var(--color-border)' }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
