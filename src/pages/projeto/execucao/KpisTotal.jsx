import { formatarMoeda } from '../../../data/formatadores'
import { somarValores } from '../../../data/financeiro'

// Linha de KPIs do "Total", só quando o projeto tem mais de uma etapa financeira (senão a tela de sempre
// já basta): orçado do projeto, gasto em todas as etapas e saldo geral (campos agregados calculados no
// back/mock a partir de todas as RubricaEtapa — ver `ler('rubricas', ...)` em src/api/mock/handler.js).
export function KpisTotal({ projeto, rubricas, carregando }) {
  const gastoTotal = somarValores(rubricas, 'gastoTodasEtapas')
  const saldoGeral = Number(projeto.valorOrcado ?? 0) - gastoTotal
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      <CartaoKpi rotulo="Valor orçado do projeto" valor={projeto.valorOrcado} carregando={carregando} />
      <CartaoKpi rotulo="Gasto (todas as etapas)" valor={gastoTotal} carregando={carregando} />
      <CartaoKpi rotulo="Saldo geral" valor={saldoGeral} negativoEmCritico carregando={carregando} />
    </div>
  )
}

export function CartaoKpi({ rotulo, valor, negativoEmCritico, carregando }) {
  return (
    <div className="rounded-[9px] border border-border bg-white p-3 text-center">
      <div
        className="font-mono text-lg font-medium"
        style={{ color: negativoEmCritico && valor < 0 ? 'var(--color-critical)' : undefined }}
      >
        {carregando ? '…' : valor != null ? formatarMoeda(valor) : '—'}
      </div>
      <div className="mt-0.5 text-xs text-muted-3">{rotulo}</div>
    </div>
  )
}
