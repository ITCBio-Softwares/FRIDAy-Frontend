import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { alertas, projetos, corPorcentagem } from '../data/mock'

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
        </section>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
          <div className="font-mono text-2xl font-medium">R$ 000</div>
          <div className="font-semibold text-[var(--color-accent)]">milhões</div>
          <div className="mt-1 text-xs text-[var(--color-muted-4)]">de saldo global</div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
          <div className="font-mono text-2xl font-medium">R$ 000</div>
          <div className="font-semibold text-[var(--color-accent)]">milhões</div>
          <div className="mt-1 text-xs text-[var(--color-muted-4)]">totais executados</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <section className="flex flex-col items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div
            className="h-[150px] w-[150px] rounded-full"
            style={{
              background:
                'conic-gradient(var(--color-accent) 0 42%, var(--color-ok) 42% 68%, var(--color-highlight) 68% 86%, var(--color-border) 86% 100%)',
            }}
          />
          <div className="text-center">
            <div className="font-serif font-semibold">Orçamento por financiador</div>
            <div className="text-xs text-[var(--color-muted-4)]">(legenda)</div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="mb-[18px] text-center font-serif font-semibold">Orçado vs. Executado</div>
          <div className="flex items-end justify-around gap-3 px-2" style={{ height: 190 }}>
            {[
              [52, 44],
              [70, 58],
              [88, 76],
              [60, 38],
            ].map(([orcado, executado], i) => (
              <div key={i} className="flex h-full items-end gap-1.5">
                <div className="w-[22px] rounded-t" style={{ height: `${orcado}%`, background: 'var(--color-border)' }} />
                <div className="w-[22px] rounded-t" style={{ height: `${executado}%`, background: 'var(--color-info)' }} />
              </div>
            ))}
          </div>
          <div className="flex justify-around pt-2 text-sm text-[var(--color-muted-2)]">
            <span>1º tri</span>
            <span>2º tri</span>
            <span>3º tri</span>
            <span>4º tri</span>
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
        <svg viewBox="0 0 600 180" preserveAspectRatio="none" style={{ width: '100%', height: 190 }}>
          <line x1="30" y1="10" x2="30" y2="160" stroke="var(--color-border)" strokeWidth="2" />
          <line x1="30" y1="160" x2="590" y2="160" stroke="var(--color-border)" strokeWidth="2" />
          <polyline points="40,140 140,120 240,70 340,95 440,45 540,30" fill="none" stroke="var(--color-accent-tint)" strokeWidth="3" />
          <polyline points="40,150 140,132 240,108 340,60 440,80 540,62" fill="none" stroke="var(--color-accent)" strokeWidth="3" />
        </svg>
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
