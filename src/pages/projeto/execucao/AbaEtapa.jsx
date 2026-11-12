import { formatarData, formatarMoeda, rotuloEtapaFinanceiro } from '../../../data/formatadores'
import { situacaoDaEtapa, somarValores, statusDaEtapa } from '../../../data/financeiro'
import { useUi } from '../../../context/useUi'
import { useResumoEtapa } from '../../../hooks/useDados'
import { CartaoFatiaRubrica } from './CartaoFatiaRubrica'
import { CartaoKpi } from './KpisTotal'

// Visão de uma etapa financeira específica: KPIs da etapa, aviso de projeção (enquanto ela está aberta e
// não é a última) e um cartão por rubrica — só leitura, com a lista de deduções lançadas NESTA etapa e um
// link para editar a rubrica geral (que é quem define o valor total a dividir entre as etapas).
export function AbaEtapa({ etapa, etapas, rubricas, rubricasEtapa, deducoes, aoAbrirDetalhe, aoEncerrar, aoReabrir }) {
  const ui = useUi()
  const rubricaPorId = new Map(rubricas.map((r) => [r.id, r]))
  // Separado em dois KPIs (em vez do único "aprovado" de antes): o que a etapa recebeu ao nascer e o que
  // ganhou (ou perdeu, se negativo) de repasse da etapa anterior já encerrada — ver CartaoKpi abaixo.
  const distribuidoEtapa = somarValores(rubricasEtapa, 'valorBase')
  const recebidoEtapa = somarValores(rubricasEtapa, 'sobraRecebida')
  const deduzidoEtapa = somarValores(rubricasEtapa, 'deduzido')
  const saldoEtapa = distribuidoEtapa + recebidoEtapa - deduzidoEtapa

  const proxima = etapas.find((e) => e.numero === etapa.numero + 1)
  // Encerramento em ordem: a etapa N só encerra se a N−1 já estiver encerrada, ou seja, só a primeira ainda aberta.
  const menorNumeroAberto = Math.min(Infinity, ...etapas.filter((e) => e.status === 'aberta').map((e) => e.numero))
  const podeEncerrar = etapa.status === 'aberta' && etapa.numero === menorNumeroAberto
  const podeReabrir = etapa.status === 'encerrada'
  const status = statusDaEtapa(etapa)
  const situacao = situacaoDaEtapa(etapa)
  // A projeção usa o mesmo saldo que o backend confere ao encerrar (só lançamentos pagos).
  const resumoQ = useResumoEtapa(etapa.status === 'aberta' && proxima ? etapa.id : null)
  const saldoProjetado = resumoQ.data ? Number(resumoQ.data.totais.saldo ?? 0) : null

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <CartaoKpi rotulo="Distribuído inicialmente" valor={distribuidoEtapa} />
        <CartaoKpi rotulo="Recebido da etapa anterior" valor={recebidoEtapa} negativoEmCritico />
        <CartaoKpi rotulo="Lançado" valor={deduzidoEtapa} />
        <CartaoKpi rotulo="Saldo da etapa" valor={saldoEtapa} negativoEmCritico />
        <div className="flex flex-col items-center justify-center gap-1 rounded-[9px] border border-border bg-white p-3 text-center">
          <span
            className="flex items-center gap-1.5 text-sm font-semibold"
            style={{
              color: situacao === 'atual' ? 'var(--color-ok)' : situacao === 'aberta' ? 'var(--color-accent)' : 'var(--color-muted-2)',
            }}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{
                background:
                  situacao === 'atual' ? 'var(--color-ok)' : situacao === 'aberta' ? 'var(--color-accent)' : 'var(--color-muted-3)',
              }}
            />
            {situacao === 'atual' ? 'Atual' : situacao === 'aberta' ? 'Aberta' : 'Encerrada'}
          </span>
          <span className="font-mono text-xs text-muted-4">
            {formatarData(etapa.dataInicio)} a {formatarData(etapa.dataFim)}
          </span>
        </div>
      </div>

      {status.pendenteRepasse && (
        <div role="note" className="mb-4 rounded-[9px] border border-warn bg-accent-amber-soft p-3 text-center text-sm">
          A vigência desta etapa terminou em {formatarData(etapa.dataFim)}. Encerre a etapa para registrar o saldo final e, se quiser,
          repassá-lo à próxima.
        </div>
      )}

      {etapa.status === 'aberta' && proxima && saldoProjetado !== null && (
        <div className="mb-4 rounded-[9px] border border-border-soft bg-app-bg p-3 text-center text-sm">
          Projeção da {rotuloEtapaFinanceiro(proxima)}: se esta etapa fosse encerrada agora, o saldo repassado seria{' '}
          <span className="font-mono font-medium" style={{ color: saldoProjetado < 0 ? 'var(--color-critical)' : undefined }}>
            {formatarMoeda(saldoProjetado)}
          </span>
          .
        </div>
      )}

      <div className="mb-4 flex justify-end gap-2">
        {podeReabrir && (
          <button
            type="button"
            onClick={aoReabrir}
            className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-app-bg"
          >
            Reabrir etapa
          </button>
        )}
        {podeEncerrar && (
          <button
            type="button"
            onClick={aoEncerrar}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Encerrar {rotuloEtapaFinanceiro(etapa).toLowerCase()}
          </button>
        )}
      </div>

      {rubricasEtapa.length === 0 ? (
        <p className="text-sm text-muted-4">Nenhuma rubrica tem fatia nesta etapa.</p>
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
