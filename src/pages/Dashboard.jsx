import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { alertas, projetos, corPorcentagem } from '../data/dados'

export default function Dashboard() {
  const [escopo, setEscopo] = useState('UFPE')
  const navigate = useNavigate()

  const previewProjetos = projetos.filter((p) => p.escopo === escopo).slice(0, 5)
  const previewAlertas = alertas.slice(0, 3)

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <div className="flex gap-0.5">
        {['UFPE', 'INTERNO ITCBIO'].map((e) => (
          <button
            key={e}
            onClick={() => setEscopo(e)}
            className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-5 py-2.5 font-medium ${
              escopo === e ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-3)]'
            }`}
          >
            {e}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="mb-3.5 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-[22px] font-semibold">Projetos</h2>
              <p className="mt-0.5 text-[var(--color-muted-3)]">Prévia da listagem de projetos.</p>
            </div>
            <button
              onClick={() => navigate('/projetos')}
              className="rounded-lg border border-[var(--color-border-soft)] px-3 py-1.5 font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)]"
            >
              Ver todos
            </button>
          </div>
          {previewProjetos.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhum projeto cadastrado ainda.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {previewProjetos.map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/projetos/${p.id}`)}
                  className="flex items-center gap-3 rounded-[9px] border border-[var(--color-border-soft)] p-3 text-left hover:border-[var(--color-accent)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.id}</span>
                    <span className="block text-sm text-[var(--color-muted-2)]">
                      {p.financiador} · {p.responsavel}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 rounded bg-[var(--color-border-faint)]">
                        <span
                          className="block h-1.5 rounded"
                          style={{ width: `${p.consumo}%`, background: corPorcentagem(p.consumo) }}
                        />
                      </span>
                      <span className="font-mono text-xs font-semibold" style={{ color: corPorcentagem(p.consumo) }}>
                        {p.consumo}%
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-[22px] font-semibold">Alertas</h2>
            <button
              onClick={() => navigate('/alertas')}
              className="rounded-lg border border-[var(--color-border-soft)] px-3 py-1.5 font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)]"
            >
              Ver todos
            </button>
          </div>
          {previewAlertas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhum alerta no momento.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {previewAlertas.map((a) => (
                <div key={a.id} className="rounded-[9px] border border-[var(--color-border-soft)] p-3">
                  <div className="mb-1 flex justify-between gap-2 font-semibold">{a.titulo}</div>
                  <div className="mb-2 text-[var(--color-muted-2)]">{a.contexto}</div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 rounded bg-[var(--color-border-faint)]">
                      <div
                        className="h-1.5 rounded"
                        style={{ width: `${a.pct}%`, background: corPorcentagem(a.pct) }}
                      />
                    </div>
                    <span className="font-mono text-xs font-semibold" style={{ color: corPorcentagem(a.pct) }}>
                      {a.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
          <div className="font-mono text-2xl font-medium text-[var(--color-muted-4)]">—</div>
          <div className="mt-1 text-xs text-[var(--color-muted-4)]">Saldo global (R$)</div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
          <div className="font-mono text-2xl font-medium text-[var(--color-muted-4)]">—</div>
          <div className="mt-1 text-xs text-[var(--color-muted-4)]">Total executado (R$)</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <section className="flex flex-col items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="h-[150px] w-[150px] rounded-full border border-[var(--color-border)]" style={{ background: 'var(--color-app-bg)' }} />
          <div className="text-center">
            <div className="font-serif font-semibold">Orçamento por financiador</div>
            <div className="text-xs text-[var(--color-muted-4)]">Sem dados ainda</div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="mb-[18px] text-center font-serif font-semibold">Orçado vs. Executado</div>
          <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
            Sem dados suficientes para exibir o gráfico.
          </div>
          <div className="mt-2.5 flex justify-center gap-5 text-sm text-[var(--color-muted-2)]">
            <span className="flex items-center gap-1.5">
              <span className="block h-3 w-3 rounded bg-[var(--color-border)]" /> Orçado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="block h-3 w-3 rounded" style={{ background: 'var(--color-info)' }} /> Executado
            </span>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
        <div className="mb-3.5 font-serif font-semibold">Evolução Financeira</div>
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
          Sem dados suficientes para exibir o gráfico.
        </div>
        <div className="mt-1.5 flex gap-5 text-sm text-[var(--color-muted-2)]">
          <span className="flex items-center gap-1.5">
            <span className="block h-[3px] w-3.5" style={{ background: 'var(--color-accent-tint)' }} /> Orçado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="block h-[3px] w-3.5" style={{ background: 'var(--color-accent)' }} /> Executado
          </span>
        </div>
      </section>
    </div>
  )
}
