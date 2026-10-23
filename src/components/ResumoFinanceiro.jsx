import { formatarMoeda } from '../data/formatadores'

// Orçado/Gasto/Saldo de um projeto ou de uma rubrica, no mesmo formato nos dois lugares que mostram isso
// (Projetos.jsx e CartaoRubrica.jsx — GET /projetos/{id}/dados-financeiros e /rubricas/{id}/dados-financeiros).
// `null` em qualquer um mostra "—" (dados ainda carregando, ou a rota falhou e não há fallback).
export function ResumoFinanceiro({ orcado, gasto, saldo, className = '' }) {
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm ${className}`}>
      <dt className="text-muted-3">Orçado</dt>
      <dd className="text-right font-mono">{orcado != null ? formatarMoeda(orcado) : '—'}</dd>
      <dt className="text-muted-3">Gasto</dt>
      <dd className="text-right font-mono">{orcado != null ? formatarMoeda(gasto) : '—'}</dd>
      <dt className="text-muted-3">Saldo</dt>
      <dd
        className="text-right font-mono font-semibold"
        style={{ color: saldo != null && saldo < 0 ? 'var(--color-critical)' : undefined }}
      >
        {saldo != null ? formatarMoeda(saldo) : '—'}
      </dd>
    </dl>
  )
}
