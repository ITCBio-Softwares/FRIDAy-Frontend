// Medidor semicircular do Painel de Risco (orçamento e cronograma). Sem `percentual`, o ponteiro fica parado.
export default function Gauge({ percentual, valor, sufixo, rotulo }) {
  const angulo = percentual == null ? 0 : 225 + (percentual / 100) * 243

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-full"
        style={{
          background: `conic-gradient(from 225deg, var(--color-ok) 0 50.6%, var(--color-warn) 50.6% 60.7%, var(--color-critical) 60.7% 67.5%, var(--color-app-bg) 67.5% 100%)`,
        }}
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white">
          <div className="text-center">
            <div className="font-mono text-[19px] font-medium">{valor}</div>
            <div className="text-[10px] text-[var(--color-muted-4)]">{sufixo}</div>
          </div>
        </div>
        <div
          className="absolute bottom-1/2 left-1/2 h-[55px] w-[2.5px] rounded bg-[var(--color-ink)]"
          style={{ transformOrigin: 'bottom center', transform: `rotate(${angulo}deg)` }}
        />
        <div className="absolute h-[11px] w-[11px] rounded-full bg-[var(--color-ink)]" />
      </div>
      <div>
        <div className="mb-1.5 font-semibold">{rotulo}</div>
        <div className="flex flex-col gap-1 text-[11px] text-[var(--color-muted-2)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-ok)' }} /> OK
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-warn)' }} /> ATENÇÃO
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-critical)' }} /> CRÍTICO
          </span>
        </div>
      </div>
    </div>
  )
}
