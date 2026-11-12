import { categoriaRubricaOpcoes } from '../../../data/enums'
import { rotuloDe } from '../../../data/formatadores'
import { useDadosFinanceirosRubrica } from '../../../hooks/useDados'
import { useUi } from '../../../context/useUi'
import Icon from '../../../components/Icon'
import { ResumoFinanceiro } from '../../../components/ResumoFinanceiro'

// Cartão da rubrica geral (aba Total): só o nome, a categoria, a conta e os dados financeiros, no mesmo formato
// do cartão da Consulta de Rubricas. As deduções e o "Novo lançamento" ficam no center peek (DetalheRubrica), que
// abre ao clicar no cartão. Aprovado e "Pago" vêm de GET /rubricas/{id}/dados-financeiros (pago = só o executado pago
// e ativo); enquanto carrega, ou se falhar, saem da mesma conta com os campos da rubrica. "Deduzido" (`deduzido`) é
// tudo que foi lançado nas etapas, pago ou não, somando as fatias da rubrica (o mesmo "Deduzido" das abas das
// etapas); o saldo é aprovado − deduzido, para a aba Total acompanhar as etapas.
export function CartaoRubrica({ rubrica: r, conta, deduzido, destacada, aoAbrir }) {
  const ui = useUi()
  const dadosQ = useDadosFinanceirosRubrica(r.id)
  const dados = dadosQ.data
  const orcado = dados ? Number(dados.valorOrcado) : r.valorOrcado != null ? Number(r.valorOrcado) : null
  const gasto = dados ? Number(dados.totalExecutado) : Number(r.valorExecutado ?? 0)
  const saldoPago = dados ? Number(dados.saldo) : r.saldoDisponivel != null ? Number(r.saldoDisponivel) : null
  const saldo = deduzido != null && orcado != null ? orcado - deduzido : saldoPago

  return (
    <div
      id={`rubrica-${r.id}`}
      role="button"
      tabIndex={0}
      aria-label={`Ver detalhes da rubrica ${r.nome}`}
      onClick={aoAbrir}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          aoAbrir()
        }
      }}
      className={`flex cursor-pointer flex-col rounded-xl border bg-white p-4 hover:border-accent ${
        destacada ? 'border-accent ring-2 ring-accent' : 'border-border'
      }`}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        {/* o nome ocupa sempre 2 linhas, pra os cartões da mesma linha terem a mesma estrutura */}
        <h3 className="line-clamp-2 min-h-[2lh] text-lg font-semibold leading-snug" title={r.nome}>
          {r.nome}
        </h3>
        <button
          onClick={(e) => {
            e.stopPropagation()
            ui.openForm('rubrica', r)
          }}
          title="Editar"
          aria-label={`Editar ${r.nome}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-accent hover:bg-accent-soft"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>
      <div className="mb-2 text-xs font-semibold text-accent">{rotuloDe(categoriaRubricaOpcoes, r.categoria)}</div>
      <div className="mb-2 text-sm text-muted-3">{conta ?? 'Sem conta'}</div>
      <ResumoFinanceiro orcado={orcado} gasto={gasto} deduzido={deduzido} saldo={saldo} className="mt-auto" />
    </div>
  )
}
