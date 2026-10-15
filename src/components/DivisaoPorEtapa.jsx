import { formatarMoeda } from '../data/dados'
import { dividirPorEtapas } from '../data/financeiro'

// Preview somente leitura, ao lado do campo "Valor total da rubrica" no formulário: como esse valor seria
// fatiado pelas etapas financeiras do projeto escolhido (mesma conta de `dividirPorEtapas`, usada de
// verdade ao salvar — ver PaginaFormulario.jsx). Com uma etapa só (ou nenhuma), não mostra nada: não há
// divisão pra prever.
export default function DivisaoPorEtapa({ valorOrcado, etapasFinanceiro }) {
  const etapas = etapasFinanceiro ?? []
  if (etapas.length < 2) return null
  const fatias = dividirPorEtapas(Number(valorOrcado) || 0, etapas)

  return (
    <div className="mt-1.5 text-sm text-[var(--color-muted-2)]">
      Dividido pelas etapas do projeto:{' '}
      {fatias.map((f, i) => (
        <span key={f.etapaFinanceiroId} className="font-mono">
          {i > 0 && ' · '}
          E{etapas[i]?.numero ?? i + 1} {formatarMoeda(f.valorBase)}
        </span>
      ))}
    </div>
  )
}
