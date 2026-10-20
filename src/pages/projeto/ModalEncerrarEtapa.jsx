import { useState } from 'react'
import { formatarMoeda, rotuloEtapaFinanceiro } from '../../data/dados'
import { distribuirIgualmente } from '../../data/financeiro'
import { useModalAcessivel } from '../../hooks/useModalAcessivel'
import { InputNumerico } from '../../components/CampoFormulario'

const CLASSE_INPUT = 'w-32 rounded-md border border-[var(--color-border)] px-2 py-1 text-right font-mono text-sm'

// Encerrar uma etapa: mostra o saldo restante dela e, havendo próxima etapa, pergunta se a pessoa quer repassá-lo
// — e como: igualmente entre as rubricas ou editando o valor de cada uma à mão (a soma tem que fechar com o
// saldo). Na última etapa não há para onde repassar: o saldo fica como saldo final do projeto e encerrar só
// marca a etapa como concluída. `aoConfirmar({ repassar, distribuicao })` recebe o que o backend espera.
// `linhas`: [{ rubricaId, nome, saldo }], uma por rubrica da etapa.
export default function ModalEncerrarEtapa({ etapa, proximaEtapa, linhas, ocupado, erro, aoConfirmar, aoCancelar }) {
  const ref = useModalAcessivel(true)
  const [repassar, setRepassar] = useState(true)
  const [modo, setModo] = useState('igual') // 'igual' | 'manual'
  const total = Math.round(linhas.reduce((s, l) => s + Number(l.saldo ?? 0), 0) * 100) / 100
  const iguais = distribuirIgualmente(total, linhas.length)
  const [manuais, setManuais] = useState(() => iguais.map((v) => v.toFixed(2)))

  const valores = modo === 'igual' ? iguais : manuais.map((v) => Number(v) || 0)
  const soma = Math.round(valores.reduce((s, v) => s + v, 0) * 100) / 100
  const diferenca = Math.round((total - soma) * 100) / 100
  const somaFecha = Math.abs(diferenca) < 0.005
  const vaiRepassar = Boolean(proximaEtapa) && repassar
  const podeConfirmar = !ocupado && (!vaiRepassar || somaFecha)

  const confirmar = () =>
    aoConfirmar(
      vaiRepassar
        ? { repassar: true, distribuicao: linhas.map((l, i) => ({ rubricaId: l.rubricaId, valor: valores[i] })) }
        : { repassar: false }
    )

  const rotuloProxima = proximaEtapa ? rotuloEtapaFinanceiro(proximaEtapa) : null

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
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-encerrar-etapa"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="titulo-encerrar-etapa" className="mb-2 text-lg font-semibold">
          Encerrar {rotuloEtapaFinanceiro(etapa).toLowerCase()}?
        </h2>

        <div className="mb-3 rounded-md border border-[var(--color-border-faint)] bg-[var(--color-app-bg)] p-3 text-center">
          <div className="text-xs text-[var(--color-muted-3)]">Saldo restante da etapa</div>
          <div className="font-mono text-xl font-semibold" style={{ color: total < 0 ? 'var(--color-critical)' : undefined }}>
            {formatarMoeda(total)}
          </div>
        </div>

        {!proximaEtapa ? (
          <p className="mb-3 text-sm text-[var(--color-muted-2)]">
            Esta é a última etapa: não há para onde repassar. A sobra fica como saldo final do projeto, e encerrar só marca a etapa como concluída.
          </p>
        ) : (
          <>
            <fieldset className="mb-3">
              <legend className="mb-1.5 text-sm font-medium">Repassar o saldo para a {rotuloProxima}?</legend>
              <div className="flex flex-col gap-1 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" name="repassar" checked={repassar} onChange={() => setRepassar(true)} /> Sim, repassar o saldo
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="repassar" checked={!repassar} onChange={() => setRepassar(false)} /> Não repassar
                </label>
              </div>
              {repassar && total < 0 && (
                <p role="note" className="mt-2 text-xs text-[var(--color-critical)]">
                  O saldo da etapa é negativo: repassá-lo reduz o orçamento da {rotuloProxima}.
                </p>
              )}
            </fieldset>

            {repassar && (
              <fieldset className="mb-3">
                <legend className="mb-1.5 text-sm font-medium">Como distribuir entre as rubricas?</legend>
                <div className="mb-2 flex flex-col gap-1 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="modo" checked={modo === 'igual'} onChange={() => setModo('igual')} /> Igualmente entre as rubricas
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="modo"
                      checked={modo === 'manual'}
                      onChange={() => {
                        setManuais(valores.map((v) => v.toFixed(2))) // começa de onde estava, para a pessoa só ajustar
                        setModo('manual')
                      }}
                    />{' '}
                    Editar a distribuição manualmente
                  </label>
                </div>
              </fieldset>
            )}
          </>
        )}

        <table className="mb-2 w-full text-sm">
          <caption className="sr-only">Saldo e repasse por rubrica</caption>
          <thead>
            <tr className="text-left text-xs text-[var(--color-muted-3)]">
              <th scope="col" className="pb-1 font-normal">Rubrica</th>
              <th scope="col" className="pb-1 text-right font-normal">Saldo na etapa</th>
              {vaiRepassar && <th scope="col" className="pb-1 text-right font-normal">Repasse</th>}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => (
              <tr key={l.rubricaId} className="border-t border-[var(--color-border-faint)]">
                <th scope="row" className="py-1 pr-2 text-left font-normal">{l.nome}</th>
                <td className="py-1 text-right font-mono" style={{ color: l.saldo < 0 ? 'var(--color-critical)' : undefined }}>
                  {formatarMoeda(l.saldo)}
                </td>
                {vaiRepassar && (
                  <td className="py-1 text-right font-mono">
                    {modo === 'manual' ? (
                      <InputNumerico
                        permiteNegativo
                        valor={manuais[i]}
                        aoMudar={(v) => setManuais((m) => m.map((x, idx) => (idx === i ? v : x)))}
                        aria-label={`Repasse para ${l.nome}`}
                        className={CLASSE_INPUT}
                      />
                    ) : (
                      formatarMoeda(valores[i])
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-[var(--color-border)] font-semibold">
              <th scope="row" className="py-1 text-left">Total</th>
              <td className="py-1 text-right font-mono">{formatarMoeda(total)}</td>
              {vaiRepassar && <td className="py-1 text-right font-mono">{formatarMoeda(soma)}</td>}
            </tr>
          </tfoot>
        </table>

        {vaiRepassar && !somaFecha && (
          <p role="alert" className="mb-2 text-sm text-[var(--color-critical)]">
            A soma do repasse precisa ser {formatarMoeda(total)}
            {diferenca > 0 ? ` (faltam ${formatarMoeda(diferenca)})` : ` (passou ${formatarMoeda(-diferenca)})`}.
          </p>
        )}
        {erro && (
          <p role="alert" className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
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
            onClick={confirmar}
            disabled={!podeConfirmar}
            className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            {ocupado ? 'Aguarde…' : 'Encerrar etapa'}
          </button>
        </div>
      </div>
    </div>
  )
}
