import { formatarMoeda } from '../../../data/formatadores'
import { somarValores } from '../../../data/financeiro'
import { DICA_DEDUZIDO, DICA_PAGO, DICA_SALDO_GERAL } from '../../../data/dicasFinanceiras'

// Linha de KPIs do "Total", só quando o projeto tem mais de uma etapa financeira (senão a tela de sempre já basta):
// aprovado do projeto, deduzido em todas as etapas (a soma do "Deduzido" de todas as fatias, pago ou não, igual ao das
// abas das etapas), o que já foi pago (`valorExecutado` das rubricas) e o saldo geral (aprovado − deduzido). O backend
// não manda o total de todas as etapas, por isso a soma é feita aqui, a partir das fatias.
export function KpisTotal({ projeto, rubricas, fatias, carregando }) {
  const deduzidoTotal = somarValores(fatias, 'deduzido')
  const pagoTotal = somarValores(rubricas, 'valorExecutado')
  const saldoGeral = Number(projeto.valorOrcado ?? 0) - deduzidoTotal
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <CartaoKpi rotulo="Valor aprovado do projeto" valor={projeto.valorOrcado} carregando={carregando} />
      <CartaoKpi rotulo="Lançado (todas as etapas)" valor={deduzidoTotal} dica={DICA_DEDUZIDO} carregando={carregando} />
      <CartaoKpi rotulo="Pago (todas as etapas)" valor={pagoTotal} dica={DICA_PAGO} carregando={carregando} />
      <CartaoKpi rotulo="Saldo geral" valor={saldoGeral} dica={DICA_SALDO_GERAL} negativoEmCritico carregando={carregando} />
    </div>
  )
}

export function CartaoKpi({ rotulo, valor, dica, negativoEmCritico, carregando }) {
  return (
    <div title={dica} className="rounded-[9px] border border-border bg-white p-3 text-center">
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
