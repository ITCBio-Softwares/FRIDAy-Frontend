import { useState } from 'react'
import { projetos, gantt } from '../data/dados'

const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set']

export default function Cronograma() {
  const [projetoAtivo, setProjetoAtivo] = useState(projetos[0]?.id ?? null)

  return (
    <div className="mx-auto max-w-[1600px]">
      {projetos.length === 0 ? (
        <p className="mb-4 text-sm text-[var(--color-muted-4)]">Nenhum projeto disponível.</p>
      ) : (
        <div className="mb-4 flex flex-wrap gap-2">
          {projetos.map((p) => (
            <button
              key={p.id}
              onClick={() => setProjetoAtivo(p.id)}
              className="rounded-full border border-[var(--color-border)] px-4 py-2 font-medium"
              style={{
                background: projetoAtivo === p.id ? 'var(--color-accent)' : '#fff',
                color: projetoAtivo === p.id ? '#fff' : 'var(--color-muted-1)',
              }}
            >
              {p.id}
            </button>
          ))}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
        <div className="flex border-b border-[var(--color-border)] bg-[var(--color-app-bg)]">
          <div className="w-[220px] shrink-0 px-4 py-3 font-semibold">Metas e etapas</div>
          <div className="relative grid flex-1" style={{ gridTemplateColumns: `repeat(${meses.length}, 1fr)` }}>
            {meses.map((m) => (
              <div key={m} className="border-l border-[var(--color-border-soft)] py-3 text-center text-xs text-[var(--color-muted-2)]">
                {m}
              </div>
            ))}
            {gantt.hoje && (
              <div
                className="absolute top-1 -translate-x-1/2 rounded bg-[var(--color-critical)] px-1.5 py-0.5 text-[10px] font-bold text-white"
                style={{ left: gantt.hoje }}
              >
                hoje
              </div>
            )}
          </div>
        </div>

        {gantt.linhas.length === 0 ? (
          <p className="p-4 text-sm text-[var(--color-muted-4)]">Nenhuma meta ou etapa cadastrada ainda.</p>
        ) : (
          gantt.linhas.map((l, i) => (
            <div
              key={i}
              className="flex border-b border-[var(--color-border-faint)]"
              style={{ background: l.tipo === 'meta' ? '#fbfcfb' : '#fff' }}
            >
              <div
                className="w-[220px] shrink-0 px-4 py-3"
                style={{ fontWeight: l.tipo === 'meta' ? 600 : 400, paddingLeft: l.tipo === 'meta' ? 16 : 32 }}
              >
                {l.rotulo}
              </div>
              <div className="relative flex-1 py-2.5">
                {gantt.hoje && (
                  <div className="absolute bottom-0 top-0 w-[1.5px] bg-[var(--color-critical)]" style={{ left: gantt.hoje }} />
                )}
                {l.tipo === 'meta' && (
                  <div className="relative h-3">
                    <div
                      className="absolute h-3 rounded"
                      style={{ left: `${l.planL}%`, width: `${l.planW}%`, background: 'var(--color-info)' }}
                    />
                  </div>
                )}
                {l.tipo === 'etapa' && (
                  <div>
                    <div className="relative mb-1 h-[9px]">
                      <div
                        className="absolute h-[9px] rounded border-[1.3px] border-[var(--color-muted-5)] bg-white"
                        style={{ left: `${l.planL}%`, width: `${l.planW}%` }}
                      />
                    </div>
                    <div className="relative h-[9px]">
                      <div
                        className="absolute h-[9px] rounded"
                        style={{ left: `${l.realL}%`, width: `${l.realW}%`, background: 'var(--color-accent-tint)' }}
                      />
                      {l.atrasoW && (
                        <div
                          className="absolute h-[9px] rounded bg-[var(--color-critical)]"
                          style={{ left: `${l.atrasoL}%`, width: `${l.atrasoW}%` }}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        <div className="flex flex-wrap gap-5 p-4 text-sm text-[var(--color-muted-2)]">
          <span className="flex items-center gap-2">
            <span className="block h-[9px] w-[18px] rounded border-[1.3px] border-[var(--color-muted-5)] bg-white" /> Planejado
          </span>
          <span className="flex items-center gap-2">
            <span className="block h-[9px] w-[18px] rounded" style={{ background: 'var(--color-accent-tint)' }} /> Realizado
          </span>
          <span className="flex items-center gap-2">
            <span className="block h-[9px] w-[18px] rounded bg-[var(--color-critical)]" /> Atraso
          </span>
        </div>
      </section>
    </div>
  )
}
