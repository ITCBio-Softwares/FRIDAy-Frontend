import { formatarMoeda } from '../../data/dados'

// Um número em destaque (saldo global, total executado). Sem valor, mostra um traço.
export default function CartaoValor({ valor, rotulo }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
      <div className={`font-mono text-2xl font-medium ${valor == null ? 'text-[var(--color-muted-4)]' : ''}`}>
        {valor == null ? '—' : formatarMoeda(valor)}
      </div>
      <div className="mt-1 text-xs text-[var(--color-muted-4)]">{rotulo}</div>
    </div>
  )
}