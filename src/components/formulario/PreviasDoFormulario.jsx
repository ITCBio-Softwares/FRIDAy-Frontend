// Prévias somente leitura que o PaginaFormulario mostra ao lado de um campo, para a pessoa ver o efeito do que digita:
//   - SaldoDaRubrica: saldo restante da fatia escolhida, no formulário de dedução;
import { formatarMoeda } from '../../data/formatadores'

// Saldo restante da fatia (rubrica na etapa) escolhida, ao lado do select do formulário de dedução; sem fatia
// escolhida, mostra "—". O saldo vem de `montarFatias` (data/financeiro.js): aprovado da etapa − deduzido.
export function SaldoDaRubrica({ fatia }) {
  const saldo = fatia?.saldo ?? null

  return (
    <div className="shrink-0 sm:w-56">
      <div id="rotulo-saldo-rubrica" className="mb-1.5 text-sm text-muted-1">
        Saldo restante da rubrica
      </div>
      <output
        aria-labelledby="rotulo-saldo-rubrica"
        className="flex h-[42px] items-center rounded-md border border-border bg-app-bg px-3 font-mono text-sm"
        style={{ color: saldo != null && saldo < 0 ? 'var(--color-critical)' : undefined }}
      >
        {saldo != null ? formatarMoeda(saldo) : '—'}
      </output>
    </div>
  )
}
