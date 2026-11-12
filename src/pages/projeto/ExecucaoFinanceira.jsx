import { useEffect, useState } from 'react'
import { formatarMoeda, hojeLocal, rotuloEtapaFinanceiro } from '../../data/formatadores'
import { arredondarCentavos, etapaAtual, situacaoDaEtapa, somarValores } from '../../data/financeiro'
import {
  useContas,
  useDeducoes,
  useEncerrarEtapa,
  useEtapasFinanceiro,
  useReabrirEtapa,
  useResumoEtapa,
  useRubricasDoProjeto,
  useRubricasEtapa,
} from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import { BotaoSecundario } from '../../components/Botoes'
import DetalheRubrica from './execucao/DetalheRubrica'
import { DialogoConfirmacao } from '../../components/Dialogos'
import ModalEncerrarEtapa from './ModalEncerrarEtapa'
import { AbaEtapa } from './execucao/AbaEtapa'
import { CartaoRubrica } from './execucao/CartaoRubrica'
import { KpisTotal } from './execucao/KpisTotal'

const hoje = hojeLocal

// Etapas logo após `etapa` que já estão encerradas (reabrir `etapa` exige reabri-las junto).
function etapasSeguintesEncerradas(etapas, etapa) {
  const seguintes = []
  for (let n = etapa.numero + 1; ; n++) {
    const e = etapas.find((x) => x.numero === n)
    if (!e || e.status !== 'encerrada') return seguintes
    seguintes.push(e)
  }
}

// Aba "Orçamento": com uma única etapa financeira (a "Etapa Única" automática — todo projeto tem pelo
// menos uma), a tela é exatamente a de sempre (saldo a alocar, busca, cartões de rubrica). Só quando o
// projeto tem mais de uma etapa financeira é que aparece a tira de abas "Total | Etapa 1 | Etapa 2 | ..."
// `rubricaDestaque` (vem da Visão Geral, pela URL) rola até o cartão da rubrica e o destaca.
// Clicar num cartão (fora dos botões internos) abre o detalhe completo em center peek (`DetalheRubrica`).
export default function ExecucaoFinanceira({ projeto, rubricaDestaque }) {
  const ui = useUi()
  const [busca, setBusca] = useState('')
  const [detalheId, setDetalheId] = useState(null)
  const [aba, setAba] = useState('total')
  const [dialogoEtapa, setDialogoEtapa] = useState(null) // 'encerrar' | 'reabrir' | null

  const rubricasQ = useRubricasDoProjeto(projeto.id)
  const contasQ = useContas()
  const deducoesQ = useDeducoes()
  const etapasFinanceiroQ = useEtapasFinanceiro()
  const rubricasEtapaQ = useRubricasEtapa()

  const rubricas = rubricasQ.data ?? []
  const deducoes = deducoesQ.data ?? []
  const etapas = (etapasFinanceiroQ.data ?? []).filter((e) => e.projetoId === projeto.id).sort((a, b) => a.numero - b.numero)
  const idsRubricas = new Set(rubricas.map((r) => r.id))
  const rubricasEtapaDoProjeto = (rubricasEtapaQ.data ?? []).filter((re) => idsRubricas.has(re.rubricaId))
  // Deduzido de cada rubrica em todas as etapas: a soma das fatias dela (o "Deduzido" das abas das etapas).
  const deduzidoPorRubrica = new Map()
  for (const re of rubricasEtapaDoProjeto)
    deduzidoPorRubrica.set(re.rubricaId, (deduzidoPorRubrica.get(re.rubricaId) ?? 0) + Number(re.deduzido ?? 0))
  const carregandoFatias = !rubricasQ.isSuccess || !rubricasEtapaQ.isSuccess
  const mostrarAbas = etapas.length > 1
  const abaAtual = mostrarAbas && aba !== 'total' ? etapas.find((e) => e.id === aba) : null
  // Dentro de uma aba de etapa, o detalhe da rubrica mostra só os lançamentos DESSA etapa; na aba Total, todos
  // (cada um com o número da etapa).
  const deducoesDaRubricaDetalhada = deducoes.filter((d) => d.rubricaId === detalheId && (!abaAtual || d.etapaFinanceiroId === abaAtual.id))
  const rubricaDetalhada = rubricas.find((r) => r.id === detalheId)
  // Ao lançar uma dedução a partir de uma rubrica geral, sugere a fatia da etapa da aba aberta; na aba Total
  // (sem etapa escolhida), a da etapa em que estamos hoje.
  const fatiaSugerida = (rubricaId) => {
    const alvo = abaAtual ?? etapaAtual(etapas, hoje())
    return rubricasEtapaDoProjeto.find((re) => re.rubricaId === rubricaId && re.etapaFinanceiroId === alvo?.id)?.id
  }

  // Conta efetiva da rubrica: a dela, ou a do projeto quando ela não tem uma própria.
  const contaDaRubrica = (r) => (contasQ.data ?? []).find((c) => c.id === (r.contaId ?? projeto.contaId))?.nome ?? null

  useEffect(() => {
    if (!rubricaDestaque || !rubricasQ.isSuccess) return
    document.getElementById(`rubrica-${rubricaDestaque}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [rubricaDestaque, rubricasQ.isSuccess])

  const encerrar = useEncerrarEtapa()
  // O backend confere o repasse contra o saldo do resumo da etapa (só lançamentos pagos), então o modal de encerrar
  // parte dele, e não do "Lançado" dos cartões (que soma também os a pagar).
  const resumoQ = useResumoEtapa(dialogoEtapa === 'encerrar' ? abaAtual?.id : null)
  const reabrir = useReabrirEtapa()

  const encerrarEtapa = (variaveis) =>
    encerrar.mutate(variaveis, {
      onSuccess: () => {
        setDialogoEtapa(null)
        ui.showToast('Etapa encerrada')
      },
    })
  const reabrirEtapa = (id) =>
    reabrir.mutate(id, {
      onSuccess: () => {
        setDialogoEtapa(null)
        ui.showToast('Etapa reaberta')
      },
    })

  // A Alocar = valor aprovado no projeto − soma dos valores aprovados das rubricas.
  const saldoAAlocar =
    projeto.valorOrcado != null && rubricasQ.isSuccess ? Number(projeto.valorOrcado) - somarValores(rubricas, 'valorOrcado') : null
  const rubricasFiltradas = rubricas.filter((r) => r.nome.toLowerCase().includes(busca.toLowerCase()))

  return (
    <div>
      {mostrarAbas && (
        <div role="tablist" aria-label="Etapa financeira" className="mb-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'total'}
            onClick={() => setAba('total')}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
              aba === 'total' ? 'border-accent bg-accent-soft text-accent' : 'border-border text-muted-2'
            }`}
          >
            Total
          </button>
          {etapas.map((e) => (
            <button
              key={e.id}
              type="button"
              role="tab"
              aria-selected={aba === e.id}
              onClick={() => setAba(e.id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                aba === e.id ? 'border-accent bg-accent-soft text-accent' : 'border-border text-muted-2'
              }`}
            >
              {rotuloEtapaFinanceiro(e)}
              <span className="ml-1.5 text-xs font-normal text-muted-3">{situacaoDaEtapa(e, hoje())}</span>
            </button>
          ))}
        </div>
      )}

      {!abaAtual ? (
        <>
          {mostrarAbas && <KpisTotal projeto={projeto} rubricas={rubricas} fatias={rubricasEtapaDoProjeto} carregando={carregandoFatias} />}
          <div className="mb-4 rounded-[9px] border border-border bg-white p-3 text-center font-medium">
            Saldo a alocar:{' '}
            <span
              className="font-mono"
              style={{
                color:
                  saldoAAlocar == null || saldoAAlocar === 0 ? undefined : saldoAAlocar < 0 ? 'var(--color-critical)' : 'var(--color-warn)',
              }}
            >
              {saldoAAlocar != null ? formatarMoeda(saldoAAlocar) : '—'}
            </span>
            {saldoAAlocar === 0 && <span className="ml-2 text-xs text-ok">orçamento totalmente distribuído</span>}
            {saldoAAlocar < 0 && <span className="ml-2 text-xs text-critical">as rubricas passam do orçamento</span>}
          </div>
          <div className="mb-4 flex items-center gap-3">
            <form
              role="search"
              aria-label="Buscar rubricas"
              onSubmit={(e) => e.preventDefault()}
              className="flex flex-1 items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2"
            >
              <span aria-hidden="true" className="text-muted-4">
                ⌕
              </span>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="buscar rubrica"
                aria-label="Buscar rubrica"
                className="flex-1 border-none bg-transparent outline-none"
              />
            </form>
            <button
              onClick={() => ui.openForm('rubrica', { projetoId: projeto.id })}
              title="Nova rubrica"
              aria-label="Nova rubrica"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-accent-soft"
            >
              <Icon name="adicionar" size={28} />
            </button>
          </div>
          {rubricasQ.isPending ? (
            <Carregando />
          ) : rubricasQ.isError ? (
            <ErroCarga erro={rubricasQ.error} aoTentarNovamente={rubricasQ.refetch} />
          ) : rubricasFiltradas.length === 0 ? (
            <p className="text-sm text-muted-4">
              {rubricas.length === 0 ? 'Nenhuma rubrica cadastrada.' : 'Nenhuma rubrica corresponde à busca.'}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
              {rubricasFiltradas.map((r) => (
                <CartaoRubrica
                  key={r.id}
                  rubrica={r}
                  conta={contaDaRubrica(r)}
                  deduzido={rubricasEtapaQ.isSuccess ? (deduzidoPorRubrica.get(r.id) ?? 0) : undefined}
                  destacada={r.id === rubricaDestaque}
                  aoAbrir={() => setDetalheId(r.id)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <AbaEtapa
          etapa={abaAtual}
          etapas={etapas}
          rubricas={rubricas}
          rubricasEtapa={rubricasEtapaDoProjeto.filter((re) => re.etapaFinanceiroId === abaAtual.id)}
          deducoes={deducoes}
          aoAbrirDetalhe={(rubricaId) => setDetalheId(rubricaId)}
          aoEncerrar={() => setDialogoEtapa('encerrar')}
          aoReabrir={() => setDialogoEtapa('reabrir')}
        />
      )}

      {rubricaDetalhada && (
        <DetalheRubrica
          rubrica={rubricaDetalhada}
          deducoes={deducoesDaRubricaDetalhada}
          etapa={abaAtual}
          mostrarEtapa={mostrarAbas && !abaAtual}
          aoFechar={() => setDetalheId(null)}
          aoEditarRubrica={() => {
            setDetalheId(null)
            ui.openForm('rubrica', rubricaDetalhada)
          }}
          aoEditarDeducao={(d) => {
            setDetalheId(null)
            ui.openForm('deducao', d)
          }}
          aoNovaDeducao={() => {
            setDetalheId(null)
            ui.openForm('deducao', { rubricaEtapaId: fatiaSugerida(rubricaDetalhada.id) })
          }}
        />
      )}

      {dialogoEtapa === 'encerrar' && abaAtual && !resumoQ.isSuccess && (
        <Modal aoFechar={() => setDialogoEtapa(null)} ariaLabelledBy="titulo-encerrar-etapa" className="w-full max-w-md p-6">
          <h2 id="titulo-encerrar-etapa" className="mb-3 text-lg font-semibold">
            Encerrar {rotuloEtapaFinanceiro(abaAtual).toLowerCase()}?
          </h2>
          {resumoQ.isError ? (
            <ErroCarga erro={resumoQ.error} aoTentarNovamente={resumoQ.refetch} />
          ) : (
            <Carregando texto="Calculando o saldo da etapa…" />
          )}
          <div className="mt-4 flex justify-end">
            <BotaoSecundario onClick={() => setDialogoEtapa(null)}>Cancelar</BotaoSecundario>
          </div>
        </Modal>
      )}
      {dialogoEtapa === 'encerrar' && abaAtual && resumoQ.isSuccess && (
        <ModalEncerrarEtapa
          etapa={abaAtual}
          proximaEtapa={etapas.find((e) => e.numero === abaAtual.numero + 1)}
          linhas={resumoQ.data.rubricas.map((r) => ({ rubricaId: r.rubricaId, nome: r.nome, saldo: Number(r.saldo ?? 0) }))}
          aPagar={Math.max(
            0,
            arredondarCentavos(
              somarValores(
                rubricasEtapaDoProjeto.filter((re) => re.etapaFinanceiroId === abaAtual.id),
                'deduzido'
              ) - Number(resumoQ.data.totais.deduzido ?? 0)
            )
          )}
          ocupado={encerrar.isPending}
          erro={encerrar.error?.message}
          aoConfirmar={(corpo) => encerrarEtapa({ id: abaAtual.id, corpo })}
          aoCancelar={() => {
            encerrar.reset()
            setDialogoEtapa(null)
          }}
        />
      )}
      {dialogoEtapa === 'reabrir' && abaAtual && (
        <DialogoConfirmacao
          titulo={`Reabrir ${rotuloEtapaFinanceiro(abaAtual)}?`}
          mensagem={
            etapasSeguintesEncerradas(etapas, abaAtual).length > 0
              ? `O repasse de saldo desta etapa será desfeito. As etapas seguintes já encerradas (${etapasSeguintesEncerradas(
                  etapas,
                  abaAtual
                )
                  .map((e) => rotuloEtapaFinanceiro(e))
                  .join(', ')}) também serão reabertas, e os repasses delas desfeitos.`
              : 'O repasse de saldo feito para a etapa seguinte, ao encerrar esta etapa, será desfeito.'
          }
          rotuloConfirmar="Reabrir etapa"
          ocupado={reabrir.isPending}
          erro={reabrir.error?.message}
          aoConfirmar={() => reabrirEtapa(abaAtual.id)}
          aoCancelar={() => {
            reabrir.reset()
            setDialogoEtapa(null)
          }}
        />
      )}
    </div>
  )
}
