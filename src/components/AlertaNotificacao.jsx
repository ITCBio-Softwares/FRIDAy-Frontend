import { useState } from 'react'
import { useModalAcessivel } from '../hooks/useModalAcessivel'
import { rotuloIntervalo, textoSobre } from '../data/notificacoes'

const COR_PADRAO = '#488399'

// Alerta de notificação ao entrar no app: diz qual elemento atingiu qual limiar e de quê (prazo ou
// orçamento), avisa que o sistema repete a notificação até o elemento ser concluído e mostra o intervalo.
// Dois botões, na cor do limiar (o foco do teclado também: anel interno na cor do limiar; no Ok, que já é sólido, na cor do texto): "Mudar intervalo" (abre `MudancaDeIntervalo`) e "Ok" (concorda com o
// intervalo). Sem Esc nem clique fora: a pessoa precisa escolher uma das duas.
export default function AlertaNotificacao({ alerta, aoConfirmar, aoMudarIntervalo }) {
  const ref = useModalAcessivel(true)
  const cor = alerta.cor ?? COR_PADRAO

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm">
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-alerta-notificacao"
        aria-describedby="texto-alerta-notificacao"
        className="w-full max-w-lg overflow-hidden rounded-2xl border-2 bg-white shadow-xl"
        style={{ borderColor: cor, '--cor-alerta': cor }}
      >
        <h2 id="titulo-alerta-notificacao" className="px-6 pt-5 text-center font-serif text-xl font-semibold">
          Alerta
        </h2>
        <p id="texto-alerta-notificacao" className="px-6 py-5 text-center text-[15px] leading-relaxed text-[var(--color-ink)]">
          {alerta.artigoElemento} {alerta.tipoElemento} <strong>{alerta.elemento}</strong> atingiu seu limiar <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{alerta.limiar}</strong> de seu{' '}
          {alerta.metrica}. O sistema enviará notificações periódicas até que <strong>{alerta.elemento}</strong> seja marcado como concluído. O intervalo entre as
          notificações é de <strong>{rotuloIntervalo(alerta.intervalo)}</strong>.
        </p>
        <div className="grid grid-cols-2 border-t-2" style={{ borderColor: cor }}>
          <button
            type="button"
            onClick={aoMudarIntervalo}
            className="border-r-2 px-4 py-3 font-medium text-[var(--color-ink)] outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--cor-alerta)]"
            style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, white)` }}
          >
            Mudar intervalo
          </button>
          <button
            type="button"
            onClick={aoConfirmar}
            className="px-4 py-3 font-semibold outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--foco)]"
            style={{ background: cor, color: textoSobre(cor), '--foco': textoSobre(cor) }}
          >
            Ok
          </button>
        </div>
      </div>
    </div>
  )
}

// Segundo pop-up: intervalo atual e caixa para digitar o novo (dias inteiros, 1 ou mais).
export function MudancaDeIntervalo({ alerta, salvando, erro, aoSalvar, aoCancelar }) {
  const ref = useModalAcessivel(true)
  const [texto, setTexto] = useState('')
  const cor = alerta.cor ?? COR_PADRAO
  const novo = Number(texto)
  const valido = texto.trim() !== '' && Number.isInteger(novo) && novo >= 1

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoCancelar()
        }
      }}
    >
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-mudanca-intervalo"
        onSubmit={(e) => {
          e.preventDefault()
          if (valido && !salvando) aoSalvar(novo)
        }}
        className="w-full max-w-sm overflow-hidden rounded-2xl border-2 bg-white shadow-xl"
        style={{ borderColor: cor, '--cor-alerta': cor }}
      >
        <div className="flex flex-col gap-3 px-6 py-5">
          <h2 id="titulo-mudanca-intervalo" className="text-center font-serif text-xl font-semibold">
            Mudança de Intervalo
          </h2>
          <p className="text-center">
            Intervalo atual: <strong>{rotuloIntervalo(alerta.intervalo)}</strong>
          </p>
          <label className="flex items-center justify-center gap-2">
            Novo intervalo (dias):
            <input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-invalid={texto !== '' && !valido}
              className="w-24 rounded-md border-2 border-[var(--color-border)] px-2 py-1 text-center outline-none focus:border-[var(--cor-alerta)]"
            />
          </label>
          {texto !== '' && !valido && <p role="alert" className="text-center text-sm text-[var(--color-critical)]">Informe um número inteiro de dias, 1 ou mais.</p>}
          {erro && <p role="alert" className="text-center text-sm text-[var(--color-critical)]">{erro}</p>}
        </div>
        <div className="grid grid-cols-2 border-t-2" style={{ borderColor: cor }}>
          <button
            type="button"
            onClick={aoCancelar}
            className="border-r-2 px-4 py-3 font-medium text-[var(--color-ink)] outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--cor-alerta)]"
            style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, white)` }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!valido || salvando}
            className="px-4 py-3 font-semibold outline-none hover:brightness-95 disabled:opacity-50 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--foco)]"
            style={{ background: cor, color: textoSobre(cor), '--foco': textoSobre(cor) }}
          >
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}
