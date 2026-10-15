import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { corSemaforo, formatarData, formatarMoeda, rotuloDe, rotuloEtapaFinanceiro, situacaoFinanceiraOpcoes } from '../../data/dados'
import { useDeducoes, useEtapasFinanceiro, useRubricasDoProjeto, useRubricasEtapa } from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { servicos } from '../../api/servicos'
import { useModalAcessivel } from '../../hooks/useModalAcessivel'
import { Carregando, ErroCarga } from '../../components/Estados'
import Icon, { IconeColorido } from '../../components/Icon'
import DetalheRubrica from '../../components/DetalheRubrica'
import DialogoConfirmacao from '../../components/DialogoConfirmacao'

const hoje = () => new Date().toISOString().slice(0, 10)

// Aba "Orçamento": com uma única etapa financeira (a "Etapa Única" automática — todo projeto tem pelo
// menos uma), a tela é exatamente a de sempre (saldo a alocar, busca, cartões de rubrica). Só quando o
// projeto tem mais de uma etapa financeira é que aparece a tira de abas "Total | Etapa 1 | Etapa 2 | ..."
// — ver "Adaptação do Financeiro.md" e docs/PROPOSTA_ROTAS_FINANCEIRO.md.
// `rubricaDestaque` (vem da Visão Geral, pela URL) rola até o cartão da rubrica e o destaca.
// Clicar num cartão (fora dos botões internos) abre o detalhe completo em center peek (`DetalheRubrica`).
export default function ExecucaoFinanceira({ projeto, rubricaDestaque }) {
  const ui = useUi()
  const queryClient = useQueryClient()
  const [busca, setBusca] = useState('')
  const [detalheId, setDetalheId] = useState(null)
  const [aba, setAba] = useState('total')
  const [dialogoEtapa, setDialogoEtapa] = useState(null) // 'encerrar' | 'reabrir' | null

  const rubricasQ = useRubricasDoProjeto(projeto.id)
  const deducoesQ = useDeducoes()
  const etapasFinanceiroQ = useEtapasFinanceiro()
  const rubricasEtapaQ = useRubricasEtapa()

  const rubricas = rubricasQ.data ?? []
  const deducoes = deducoesQ.data ?? []
  const etapas = (etapasFinanceiroQ.data ?? []).filter((e) => e.projetoId === projeto.id).sort((a, b) => a.numero - b.numero)
  const idsRubricas = new Set(rubricas.map((r) => r.id))
  const rubricasEtapaDoProjeto = (rubricasEtapaQ.data ?? []).filter((re) => idsRubricas.has(re.rubricaId))
  const deducoesDaRubricaDetalhada = deducoes.filter((d) => d.rubricaId === detalheId)
  const rubricaDetalhada = rubricas.find((r) => r.id === detalheId)

  const mostrarAbas = etapas.length > 1
  const abaAtual = mostrarAbas && aba !== 'total' ? etapas.find((e) => e.id === aba) : null

  useEffect(() => {
    if (!rubricaDestaque || !rubricasQ.isSuccess) return
    document.getElementById(`rubrica-${rubricaDestaque}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [rubricaDestaque, rubricasQ.isSuccess])

  const encerrar = useMutation({
    mutationFn: (id) => servicos.etapasFinanceiro.encerrar(id),
    onSuccess: () => {
      queryClient.invalidateQueries()
      setDialogoEtapa(null)
      ui.showToast('Etapa encerrada')
    },
  })
  const reabrir = useMutation({
    mutationFn: (id) => servicos.etapasFinanceiro.reabrir(id),
    onSuccess: () => {
      queryClient.invalidateQueries()
      setDialogoEtapa(null)
      ui.showToast('Etapa reaberta')
    },
  })

  // A Alocar = valor orçado no projeto − soma dos valores orçados das rubricas (MODULOS_E_FUNCIONALIDADES.md, módulo 3).
  const saldoAAlocar =
    projeto.valorOrcado != null && rubricasQ.isSuccess
      ? Number(projeto.valorOrcado) - rubricas.reduce((s, r) => s + Number(r.valorOrcado ?? 0), 0)
      : null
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
              aba === 'total' ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]' : 'border-[var(--color-border)] text-[var(--color-muted-2)]'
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
                aba === e.id ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]' : 'border-[var(--color-border)] text-[var(--color-muted-2)]'
              }`}
            >
              {rotuloEtapaFinanceiro(e)}
              {e.status === 'aberta' && e.dataFim && e.dataFim < hoje() && (
                <span className="ml-1.5 text-[var(--color-warn)]" title="A vigência já terminou, mas a etapa ainda está aberta">●</span>
              )}
            </button>
          ))}
        </div>
      )}

      {!abaAtual ? (
        <>
          {mostrarAbas && (
            <KpisTotal
              projeto={projeto}
              rubricas={rubricas}
              carregando={!rubricasQ.isSuccess}
            />
          )}
          <div className="mb-4 rounded-[9px] border border-[var(--color-border)] bg-white p-3 text-center font-medium">
            Saldo a alocar:{' '}
            <span
              className="font-mono"
              style={{ color: saldoAAlocar == null || saldoAAlocar === 0 ? undefined : saldoAAlocar < 0 ? 'var(--color-critical)' : 'var(--color-warn)' }}
            >
              {saldoAAlocar != null ? formatarMoeda(saldoAAlocar) : '—'}
            </span>
            {saldoAAlocar === 0 && <span className="ml-2 text-xs text-[var(--color-ok)]">orçamento totalmente distribuído</span>}
            {saldoAAlocar < 0 && <span className="ml-2 text-xs text-[var(--color-critical)]">as rubricas passam do orçamento</span>}
          </div>
          <div className="mb-4 flex items-center gap-3">
            <form
              role="search"
              aria-label="Buscar rubricas"
              onSubmit={(e) => e.preventDefault()}
              className="flex flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2"
            >
              <span aria-hidden="true" className="text-[var(--color-muted-4)]">⌕</span>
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
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
            >
              <Icon name="adicionar" size={28} />
            </button>
          </div>
          {rubricasQ.isPending ? (
            <Carregando />
          ) : rubricasQ.isError ? (
            <ErroCarga erro={rubricasQ.error} aoTentarNovamente={rubricasQ.refetch} />
          ) : rubricasFiltradas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">
              {rubricas.length === 0 ? 'Nenhuma rubrica cadastrada.' : 'Nenhuma rubrica corresponde à busca.'}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
              {rubricasFiltradas.map((r) => (
                <CartaoRubrica
                  key={r.id}
                  rubrica={r}
                  deducoes={deducoes.filter((d) => d.rubricaId === r.id)}
                  etapas={etapas}
                  rubricasEtapa={rubricasEtapaDoProjeto.filter((re) => re.rubricaId === r.id)}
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
            ui.openForm('deducao', { rubricaId: rubricaDetalhada.id })
          }}
        />
      )}

      {dialogoEtapa === 'encerrar' && abaAtual && (
        <ModalEncerrarEtapa
          etapa={abaAtual}
          proximaEtapa={etapas.find((e) => e.numero === abaAtual.numero + 1)}
          rubricas={rubricas}
          rubricasEtapa={rubricasEtapaDoProjeto.filter((re) => re.etapaFinanceiroId === abaAtual.id)}
          ocupado={encerrar.isPending}
          erro={encerrar.error?.message}
          aoConfirmar={() => encerrar.mutate(abaAtual.id)}
          aoCancelar={() => {
            encerrar.reset()
            setDialogoEtapa(null)
          }}
        />
      )}
      {dialogoEtapa === 'reabrir' && abaAtual && (
        <DialogoConfirmacao
          titulo={`Reabrir ${rotuloEtapaFinanceiro(abaAtual)}?`}
          mensagem="O repasse de saldo feito para a etapa seguinte, ao encerrar esta etapa, será desfeito."
          rotuloConfirmar="Reabrir etapa"
          ocupado={reabrir.isPending}
          erro={reabrir.error?.message}
          aoConfirmar={() => reabrir.mutate(abaAtual.id)}
          aoCancelar={() => {
            reabrir.reset()
            setDialogoEtapa(null)
          }}
        />
      )}
    </div>
  )
}

// Linha de KPIs do "Total", só quando o projeto tem mais de uma etapa financeira (senão a tela de sempre
// já basta): orçado do projeto, gasto em todas as etapas e saldo geral (campos agregados calculados no
// back/mock a partir de todas as RubricaEtapa — ver `ler('rubricas', ...)` em src/api/mock/handler.js).
function KpisTotal({ projeto, rubricas, carregando }) {
  const gastoTotal = rubricas.reduce((s, r) => s + Number(r.gastoTodasEtapas ?? 0), 0)
  const saldoGeral = Number(projeto.valorOrcado ?? 0) - gastoTotal
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      <CartaoKpi rotulo="Valor orçado do projeto" valor={projeto.valorOrcado} carregando={carregando} />
      <CartaoKpi rotulo="Gasto (todas as etapas)" valor={gastoTotal} carregando={carregando} />
      <CartaoKpi rotulo="Saldo geral" valor={saldoGeral} negativoEmCritico carregando={carregando} />
    </div>
  )
}

function CartaoKpi({ rotulo, valor, negativoEmCritico, carregando }) {
  return (
    <div className="rounded-[9px] border border-[var(--color-border)] bg-white p-3 text-center">
      <div
        className="font-mono text-lg font-medium"
        style={{ color: negativoEmCritico && valor < 0 ? 'var(--color-critical)' : undefined }}
      >
        {carregando ? '…' : valor != null ? formatarMoeda(valor) : '—'}
      </div>
      <div className="mt-0.5 text-xs text-[var(--color-muted-3)]">{rotulo}</div>
    </div>
  )
}

// Visão de uma etapa financeira específica: KPIs da etapa, aviso de projeção (enquanto ela está aberta e
// não é a última) e um cartão por rubrica — só leitura, com a lista de deduções lançadas NESTA etapa e um
// link para editar a rubrica geral (que é quem define o valor total a dividir entre as etapas).
function AbaEtapa({ etapa, etapas, rubricas, rubricasEtapa, deducoes, aoAbrirDetalhe, aoEncerrar, aoReabrir }) {
  const ui = useUi()
  const rubricaPorId = new Map(rubricas.map((r) => [r.id, r]))
  const orcadoEtapa = rubricasEtapa.reduce((s, re) => s + Number(re.orcado ?? 0), 0)
  const deduzidoEtapa = rubricasEtapa.reduce((s, re) => s + Number(re.deduzido ?? 0), 0)
  const saldoEtapa = orcadoEtapa - deduzidoEtapa

  const proxima = etapas.find((e) => e.numero === etapa.numero + 1)
  const maiorNumeroAberto = Math.max(0, ...etapas.filter((e) => e.status === 'aberta').map((e) => e.numero))
  const podeEncerrar = etapa.status === 'aberta' && etapa.numero === maiorNumeroAberto
  const podeReabrir = etapa.status === 'encerrada' && (!proxima || proxima.status !== 'encerrada')

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <CartaoKpi rotulo="Valor distribuído (+ recebido)" valor={orcadoEtapa} />
        <CartaoKpi rotulo="Deduzido" valor={deduzidoEtapa} />
        <CartaoKpi rotulo="Saldo da etapa" valor={saldoEtapa} negativoEmCritico />
        <div className="flex flex-col items-center justify-center gap-1 rounded-[9px] border border-[var(--color-border)] bg-white p-3 text-center">
          <span className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: etapa.status === 'aberta' ? 'var(--color-ok)' : 'var(--color-muted-2)' }}>
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: etapa.status === 'aberta' ? 'var(--color-ok)' : 'var(--color-muted-3)' }} />
            {etapa.status === 'aberta' ? 'Aberta' : 'Encerrada'}
          </span>
          <span className="font-mono text-xs text-[var(--color-muted-4)]">
            {formatarData(etapa.dataInicio)} a {formatarData(etapa.dataFim)}
          </span>
        </div>
      </div>

      {etapa.status === 'aberta' && proxima && (
        <div className="mb-4 rounded-[9px] border border-[var(--color-border-soft)] bg-[var(--color-app-bg)] p-3 text-center text-sm">
          Projeção da {rotuloEtapaFinanceiro(proxima)}: se esta etapa fosse encerrada agora, o saldo repassado seria{' '}
          <span className="font-mono font-medium" style={{ color: saldoEtapa < 0 ? 'var(--color-critical)' : undefined }}>
            {formatarMoeda(saldoEtapa)}
          </span>
          .
        </div>
      )}

      <div className="mb-4 flex justify-end gap-2">
        {podeReabrir && (
          <button
            type="button"
            onClick={aoReabrir}
            className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm font-medium hover:bg-[var(--color-app-bg)]"
          >
            Reabrir etapa
          </button>
        )}
        {podeEncerrar && (
          <button
            type="button"
            onClick={aoEncerrar}
            className="rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
          >
            Encerrar {rotuloEtapaFinanceiro(etapa).toLowerCase()}
          </button>
        )}
      </div>

      {rubricasEtapa.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhuma rubrica tem fatia nesta etapa.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {rubricasEtapa.map((re) => {
            const r = rubricaPorId.get(re.rubricaId)
            if (!r) return null
            return (
              <CartaoFatiaRubrica
                key={re.id}
                rubrica={r}
                rubricaEtapa={re}
                deducoes={deducoes.filter((d) => d.rubricaEtapaId === re.id)}
                aoAbrir={() => aoAbrirDetalhe(r.id)}
                aoEditarRubrica={(e) => {
                  e.stopPropagation()
                  ui.openForm('rubrica', r)
                }}
              />
            )
          })}
        </div>
      )}
    </>
  )
}

function CartaoFatiaRubrica({ rubrica: r, rubricaEtapa: re, deducoes, aoAbrir, aoEditarRubrica }) {
  const saldo = Number(re.saldo ?? 0)
  const sobra = Number(re.sobraRecebida ?? 0)
  return (
    <div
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
      className="flex max-w-[420px] cursor-pointer flex-col rounded-xl border border-[var(--color-border)] bg-white p-4 hover:border-[var(--color-accent)]"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[22px] font-semibold">{r.nome}</span>
        <button
          onClick={aoEditarRubrica}
          title="Editar rubrica geral"
          aria-label={`Editar rubrica geral ${r.nome}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>
      <div className="mb-1 flex items-center gap-2">
        <span className="text-[13px] text-[var(--color-muted-2)]">Orçado nesta etapa:</span>
        <span className="font-mono text-sm">{formatarMoeda(re.orcado)}</span>
      </div>
      {sobra !== 0 && (
        <div className="mb-1 text-xs" style={{ color: sobra < 0 ? 'var(--color-critical)' : 'var(--color-muted-3)' }}>
          {sobra < 0 ? '− negativo recebido da etapa anterior: ' : '+ recebido da etapa anterior: '}
          {formatarMoeda(Math.abs(sobra))}
        </div>
      )}
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-[13px] text-[var(--color-muted-2)]">Deduzido:</span>
        <span className="font-mono text-sm">{formatarMoeda(re.deduzido)}</span>
      </div>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-[13px] text-[var(--color-muted-2)]">Saldo:</span>
        <span className="font-mono text-sm font-semibold" style={{ color: saldo < 0 ? 'var(--color-critical)' : undefined }}>
          {formatarMoeda(saldo)}
        </span>
        {saldo < 0 && <span className="text-xs font-medium text-[var(--color-critical)]">Acima do orçado</span>}
      </div>
      <div className="max-h-[115px] overflow-y-auto pr-0.5 [scrollbar-width:thin]">
        {deducoes.map((d) => (
          <div
            key={d.id}
            className="mt-2 flex items-center gap-2 border-t border-[var(--color-border-faint)] pt-2 text-sm"
            style={{ opacity: d.ativo === false ? 0.5 : 1 }}
          >
            <span className="font-mono text-xs text-[var(--color-muted-3)]">{d.competencia ?? formatarData(d.dataLancamento)}</span>
            <span className="min-w-0 flex-1 truncate" title={d.observacao ?? ''}>
              {d.notaFiscal || rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
            </span>
            <span className="font-mono">{formatarMoeda(d.valor)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Modal de confirmação pra encerrar uma etapa: mostra o saldo atual de cada rubrica dela (o que será
// somado à fatia correspondente na próxima etapa, pulando as marcadas como ajustadas manualmente — ver
// encerrarEtapaFinanceiro em src/api/mock/handler.js) antes de confirmar a ação.
function ModalEncerrarEtapa({ etapa, proximaEtapa, rubricas, rubricasEtapa, ocupado, erro, aoConfirmar, aoCancelar }) {
  const ref = useModalAcessivel(true)
  const rubricaPorId = new Map(rubricas.map((r) => [r.id, r]))
  const linhas = rubricasEtapa.map((re) => ({
    id: re.id,
    nome: rubricaPorId.get(re.rubricaId)?.nome ?? '—',
    saldo: Number(re.saldo ?? 0),
    ajustadoManualmente: !!re.ajustadoManualmente,
  }))
  const totalRepassado = linhas.reduce((s, l) => s + l.saldo, 0)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && !ocupado && aoCancelar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !ocupado) {
          e.stopPropagation()
          aoCancelar()
        }
      }}
    >
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="titulo-encerrar-etapa" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="titulo-encerrar-etapa" className="mb-2 text-lg font-semibold">
          Encerrar {rotuloEtapaFinanceiro(etapa).toLowerCase()}?
        </h2>
        <p className="mb-3 text-sm text-[var(--color-muted-2)]">
          {proximaEtapa
            ? `O saldo atual de cada rubrica (positivo ou negativo) será somado à fatia dela na ${rotuloEtapaFinanceiro(proximaEtapa).toLowerCase()}.`
            : 'Esta é a última etapa: o saldo final fica registrado como o saldo do projeto. Encerrar só marca a etapa como concluída.'}
        </p>
        <ul className="mb-3 flex flex-col gap-1 rounded-md border border-[var(--color-border-faint)] p-2 text-sm">
          {linhas.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate">
                {l.nome}
                {l.ajustadoManualmente && <span className="ml-1 text-xs text-[var(--color-muted-4)]">(ajuste manual)</span>}
              </span>
              <span className="font-mono" style={{ color: l.saldo < 0 ? 'var(--color-critical)' : undefined }}>
                {formatarMoeda(l.saldo)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mb-1 flex items-center justify-between text-sm font-semibold">
          <span>Total repassado</span>
          <span className="font-mono" style={{ color: totalRepassado < 0 ? 'var(--color-critical)' : undefined }}>
            {formatarMoeda(totalRepassado)}
          </span>
        </div>
        {erro && (
          <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
            {erro}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={aoCancelar}
            disabled={ocupado}
            className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)] disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={aoConfirmar}
            disabled={ocupado}
            className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            {ocupado ? 'Aguarde…' : 'Encerrar etapa'}
          </button>
        </div>
      </div>
    </div>
  )
}

function CartaoRubrica({ rubrica: r, deducoes, etapas, rubricasEtapa, destacada, aoAbrir }) {
  const ui = useUi()
  const mostrarDivisao = etapas.length > 1
  // Com uma etapa só, o saldo de sempre (valor orçado − executado pago, GET /rubricas/{id}/saldo); com
  // mais de uma, o cartão do Total mostra o gasto/saldo somando TODAS as etapas (campos agregados do mock).
  const saldo = mostrarDivisao
    ? Number(r.saldoGeral ?? 0)
    : r.valorOrcado != null
      ? Number(r.valorOrcado) - Number(r.valorExecutado ?? 0)
      : null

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
      className={`flex max-w-[420px] cursor-pointer flex-col rounded-xl border bg-white p-4 hover:border-[var(--color-accent)] ${
        destacada ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]' : 'border-[var(--color-border)]'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[22px] font-semibold">{r.nome}</span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            ui.openForm('rubrica', r)
          }}
          title="Editar"
          aria-label={`Editar ${r.nome}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-[13px] text-[var(--color-muted-2)]">{mostrarDivisao ? 'Saldo geral:' : 'Saldo:'}</span>
        <span className="font-mono text-sm" style={{ color: saldo != null && saldo < 0 ? 'var(--color-critical)' : undefined }}>
          {saldo != null ? formatarMoeda(saldo) : '—'}
        </span>
      </div>
      {mostrarDivisao && rubricasEtapa.length > 0 && (
        <div className="mb-1.5 text-xs text-[var(--color-muted-3)]">
          {rubricasEtapa
            .slice()
            .sort((a, b) => (etapas.find((e) => e.id === a.etapaFinanceiroId)?.numero ?? 0) - (etapas.find((e) => e.id === b.etapaFinanceiroId)?.numero ?? 0))
            .map((re, i) => {
              const numero = etapas.find((e) => e.id === re.etapaFinanceiroId)?.numero
              return (
                <span key={re.id} className="font-mono">
                  {i > 0 && ' · '}
                  E{numero} {formatarMoeda(re.orcado)}
                </span>
              )
            })}
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[var(--color-muted-4)]">Criado em: {formatarData(r.criadoEm)}</span>
        {r.status && <span className="h-2 w-2 rounded-full" style={{ background: corSemaforo[r.status] }} />}
      </div>
      {/* Prévia: só as 3 primeiras cabem sem rolar; as demais ficam num scroll (o peek mostra a lista inteira). */}
      <div className="max-h-[115px] overflow-y-auto pr-0.5 [scrollbar-width:thin]">
        {deducoes.map((d) => (
          <div
            key={d.id}
            className="mt-2 flex items-center gap-2 border-t border-[var(--color-border-faint)] pt-2 text-sm"
            style={{ opacity: d.ativo === false ? 0.5 : 1 }}
          >
            <span className="font-mono text-xs text-[var(--color-muted-3)]">{d.competencia ?? formatarData(d.dataLancamento)}</span>
            <span className="min-w-0 flex-1 truncate" title={d.observacao ?? ''}>
              {d.notaFiscal || rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
            </span>
            <span className="font-mono">{formatarMoeda(d.valor)}</span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                ui.openForm('deducao', d)
              }}
              aria-label={`Editar dedução de ${formatarMoeda(d.valor)} em ${r.nome}`}
              className="text-[var(--color-accent)]"
            >
              <Icon name="editar" size={16} />
            </button>
          </div>
        ))}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          ui.openForm('deducao', { rubricaId: r.id })
        }}
        title="Nova dedução"
        aria-label={`Nova dedução em ${r.nome}`}
        className="mt-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-ok-soft)]"
      >
        <IconeColorido name="adicionar" cor="var(--color-ok)" size={20} />
      </button>
    </div>
  )
}
