import { useEffect, useRef } from 'react'
import { formatarMoeda } from '../../../data/formatadores'
import { calcularDivisao, erroDaDivisao, linhasIniciais, percentualDoValor, reescalarLinhas } from '../../../data/divisaoRubrica'
import { CLASSE_INPUT } from './estilos'
import { InputNumerico } from './InputNumerico'

// Divisão da rubrica entre as etapas financeiras do projeto, no formulário de rubrica. Por padrão é automática (proporcional ao
// valor de cada etapa) e só mostra a prévia. Ligando "Distribuir manualmente", a pessoa define a parte de cada etapa em % da
// rubrica OU em R$ (um campo atualiza o outro); as partes precisam somar 100% (ver data/divisaoRubrica.js). Etapa encerrada fica
// travada até ser reaberta. Mudar o valor total da rubrica mantém os percentuais. Saldo negativo é permitido, só avisa.
export function DivisaoDasEtapas({ campo, valor, erro, desabilitado, aoMudar, contexto }) {
  const { dados, listas } = contexto
  const etapas = (listas.etapasFinanceiro ?? []).filter((e) => e.projetoId === dados.projetoId)
  const fatias = (listas.rubricasEtapa ?? []).filter((f) => dados.id && f.rubricaId === dados.id)
  const total = Number(dados.valorOrcado) || 0
  const totalAnterior = useRef(total)

  const calculo = calcularDivisao(total, etapas, fatias, valor)

  // Mudou o valor total com a divisão manual ligada: mantém os percentuais.
  useEffect(() => {
    if (totalAnterior.current !== total && valor?.manual) {
      aoMudar({ ...valor, linhas: reescalarLinhas(valor.linhas, totalAnterior.current, total, etapas, fatias) })
    }
    totalAnterior.current = total
  })

  // Com uma etapa só (ou nenhuma) não há o que dividir.
  if (etapas.length < 2) return null

  const ligar = (manual) =>
    aoMudar(manual ? { manual: true, linhas: linhasIniciais(total, etapas, fatias) } : { manual: false, linhas: [] })
  const mudarLinha = (etapaId, percentual) =>
    aoMudar({ ...valor, linhas: valor.linhas.map((l) => (l.etapaFinanceiroId === etapaId ? { ...l, percentual } : l)) })
  const textoErro = erro ?? erroDaDivisao(calculo, formatarMoeda)
  const todasEncerradas = calculo.linhas.every((l) => !l.editavel)

  return (
    <fieldset className="mt-3 rounded-md border border-border p-3" aria-describedby={textoErro ? 'erro-divisao-etapas' : undefined}>
      <legend className="px-1 text-sm text-muted-1">{campo.rotulo}</legend>
      <label className="mb-2 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={calculo.manual}
          disabled={desabilitado || todasEncerradas}
          onChange={(e) => ligar(e.target.checked)}
          className="h-4 w-4 accent-accent"
        />
        Distribuir manualmente entre as etapas
      </label>
      {!calculo.manual && <p className="mb-2 text-xs text-muted-3">Divisão automática, proporcional ao valor de cada etapa.</p>}

      <div role="table" aria-label="Divisão da rubrica entre as etapas" className="text-sm">
        <div role="row" className="grid grid-cols-[1fr_6.5rem_8.5rem] gap-2 border-b border-border-faint pb-1 text-xs text-muted-3">
          <span role="columnheader">Etapa</span>
          <span role="columnheader">% da rubrica</span>
          <span role="columnheader">Valor (R$)</span>
        </div>
        {calculo.linhas.map((l) => {
          const rotulo = `Etapa ${l.etapa.numero}`
          const editando = calculo.manual && l.editavel
          const novoSaldo = l.fatia ? l.valor + Number(l.fatia.sobraRecebida ?? 0) - Number(l.fatia.deduzido ?? 0) : null
          const negativo = l.fatia && novoSaldo < 0 && novoSaldo < Number(l.fatia.saldo ?? 0)
          return (
            <div key={l.etapa.id} role="row" className="border-b border-border-faint py-1.5">
              <div className="grid grid-cols-[1fr_6.5rem_8.5rem] items-center gap-2">
                <span role="rowheader">
                  {rotulo}
                  {!l.editavel && (
                    <span
                      className="ml-1.5 rounded-full bg-app-bg px-1.5 py-0.5 text-[11px] font-semibold text-muted-3"
                      title="Reabra a etapa para alterar a parte da rubrica nela"
                    >
                      🔒 Encerrada
                    </span>
                  )}
                </span>
                {editando ? (
                  <>
                    <InputNumerico
                      valor={String(l.percentual ?? '')}
                      aoMudar={(v) => mudarLinha(l.etapa.id, v)}
                      disabled={desabilitado}
                      aria-label={`Porcentagem da rubrica na ${rotulo}`}
                      placeholder="%"
                      className={`${CLASSE_INPUT} !py-1.5 text-right`}
                    />
                    <InputNumerico
                      valor={l.valor ? String(l.valor) : ''}
                      aoMudar={(v) => mudarLinha(l.etapa.id, String(percentualDoValor(total, v)))}
                      disabled={desabilitado || total <= 0}
                      aria-label={`Valor em reais da rubrica na ${rotulo}`}
                      placeholder="R$"
                      className={`${CLASSE_INPUT} !py-1.5 text-right`}
                    />
                  </>
                ) : (
                  <>
                    <span className="text-right font-mono text-muted-2">
                      {Number(l.percentual || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%
                    </span>
                    <span className="text-right font-mono text-muted-2">{formatarMoeda(l.valor)}</span>
                  </>
                )}
              </div>
              {negativo && (
                <p className="mt-1 text-xs text-critical">
                  A {rotulo} ficará com saldo negativo ({formatarMoeda(novoSaldo)}): já foi gasto mais do que essa parte. Você pode salvar
                  mesmo assim.
                </p>
              )}
            </div>
          )
        })}
        <div role="row" className="grid grid-cols-[1fr_6.5rem_8.5rem] gap-2 pt-1.5 font-medium">
          <span role="cell">Soma</span>
          <span role="cell" className="text-right font-mono" style={{ color: calculo.ok ? undefined : 'var(--color-critical)' }}>
            {calculo.manual ? `${calculo.somaPercentual.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%` : ''}
          </span>
          <span role="cell" className="text-right font-mono" style={{ color: calculo.ok ? undefined : 'var(--color-critical)' }}>
            {formatarMoeda(calculo.manual ? calculo.somaAberta + calculo.travado : calculo.linhas.reduce((s, l) => s + l.valor, 0))}
          </span>
        </div>
      </div>

      {calculo.manual && calculo.travado > 0 && (
        <p className="mt-1.5 text-xs text-muted-3">
          As etapas encerradas ficam como estão ({formatarMoeda(calculo.travado)}); as abertas dividem os outros{' '}
          {formatarMoeda(calculo.totalAberto)} ({calculo.alvoPercentual.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% da rubrica).
        </p>
      )}
      {textoErro && (
        <p id="erro-divisao-etapas" role="alert" className="mt-1.5 text-sm text-critical">
          {textoErro}
        </p>
      )}
      {calculo.manual && (
        <button
          type="button"
          onClick={() => ligar(false)}
          disabled={desabilitado}
          className="mt-2 text-sm font-medium text-accent hover:underline disabled:opacity-50"
        >
          Restaurar divisão automática
        </button>
      )}
    </fieldset>
  )
}
