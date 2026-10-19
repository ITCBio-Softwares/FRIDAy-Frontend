// Prévias somente leitura que o PaginaFormulario mostra ao lado de um campo, para a pessoa ver o efeito do que digita:
//   - SaldoDaRubrica: saldo restante da fatia escolhida, no formulário de dedução;
//   - DivisaoPorEtapa: como o valor total da rubrica será dividido entre as etapas, no formulário de rubrica.
import { formatarMoeda } from '../data/dados'
import { dividirPorEtapas } from '../data/financeiro'

// Saldo restante da fatia (rubrica na etapa) escolhida, ao lado do select do formulário de dedução; sem fatia
// escolhida, mostra "—". O saldo vem de `montarFatias` (data/financeiro.js): orçado da etapa − deduzido.
export function SaldoDaRubrica({ fatia }) {
  const saldo = fatia?.saldo ?? null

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

// Preview somente leitura, ao lado do campo "Valor total da rubrica" no formulário: como esse valor seria
// fatiado pelas etapas financeiras do projeto escolhido (mesma conta de `dividirPorEtapas`, usada de
// verdade ao salvar — ver PaginaFormulario.jsx). Com uma etapa só (ou nenhuma), não mostra nada: não há
// divisão pra prever.
export function DivisaoPorEtapa({ valorOrcado, etapasFinanceiro }) {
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
