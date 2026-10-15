import { formatarMoeda } from '../data/dados'
import { saldoDaRubrica } from '../data/saldo'

// Saldo restante da rubrica escolhida, ao lado do select de rubrica no formulário de dedução; sem rubrica
// escolhida, mostra "—". A conta está em `saldoDaRubrica` (data/saldo.js) — usa o `valorExecutado` que já
// vem calculado pelo backend na própria rubrica, sem precisar buscar as deduções à parte.
export default function SaldoDaRubrica({ rubrica }) {
  const saldo = saldoDaRubrica(rubrica)

  return (
    <div className="shrink-0 sm:w-56">
      <div id="rotulo-saldo-rubrica" className="mb-1.5 text-sm text-[var(--color-muted-1)]">
        Saldo restante da rubrica
      </div>
      <output
        aria-labelledby="rotulo-saldo-rubrica"
        className="flex h-[42px] items-center rounded-md border border-[var(--color-border)] bg-[var(--color-app-bg)] px-3 font-mono text-sm"
        style={{ color: saldo != null && saldo < 0 ? 'var(--color-critical)' : undefined }}
      >
        {saldo != null ? formatarMoeda(saldo) : '—'}
      </output>
    </div>
  )
}
