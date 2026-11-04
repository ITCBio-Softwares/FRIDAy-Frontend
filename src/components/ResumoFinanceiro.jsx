import { formatarMoeda } from '../data/formatadores'
import { DICA_DEDUZIDO, DICA_PAGO } from '../data/dicasFinanceiras'

// Orçado/Gasto/Saldo de um projeto ou de uma rubrica, no mesmo formato nos dois lugares que mostram isso
// (Projetos.jsx e CartaoRubrica.jsx — GET /projetos/{id}/dados-financeiros e /rubricas/{id}/dados-financeiros).
// `null` em qualquer um mostra "—" (dados ainda carregando, ou a rota falhou e não há fallback).
// Com `deduzido` (tudo que foi lançado, pago ou não, somando as etapas), mostra os dois valores: "Deduzido" e "Pago"
// (`gasto`, só o que já foi pago); aí o saldo deve ser orçado − deduzido, como nas abas das etapas.
export function ResumoFinanceiro({ orcado, gasto, deduzido, saldo, className = '' }) {
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm ${className}`}>
      <dt className="text-muted-3">Orçado</dt>
      <dd className="text-right font-mono">{orcado != null ? formatarMoeda(orcado) : '—'}</dd>
      {deduzido !== undefined && (
        <>
          <dt className="text-muted-3" title={DICA_DEDUZIDO}>
            Deduzido
          </dt>
          <dd className="text-right font-mono">{deduzido != null ? formatarMoeda(deduzido) : '—'}</dd>
        </>
      )}
      <dt className="text-muted-3" title={deduzido !== undefined ? DICA_PAGO : undefined}>
        {deduzido !== undefined ? 'Pago' : 'Gasto'}
      </dt>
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
