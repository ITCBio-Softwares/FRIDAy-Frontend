import { useState } from 'react'
import { rotuloIntervalo, textoSobre } from '../data/notificacoes'
import { InputNumerico } from './formulario/campos/InputNumerico'
import Modal from './Modal'

const COR_PADRAO = '#488399'

// Pop-up de mudança do intervalo entre os avisos de um alerta (orçamento, prazo ou pagamento): mostra o intervalo atual e uma
// caixa para digitar o novo (dias inteiros, 1 ou mais). Usado no resumo ao entrar e na central de alertas (sino). O intervalo é do
// alerta, então vale para todo mundo que o recebe.
export default function MudancaDeIntervalo({ alerta, salvando, erro, aoSalvar, aoCancelar }) {
  const [texto, setTexto] = useState('')
  const cor = alerta.cor ?? COR_PADRAO
  const novo = Number(texto)
  const valido = texto.trim() !== '' && Number.isInteger(novo) && novo >= 1

  return (
    <Modal
      aoFechar={aoCancelar}
      fecharNoClique={false}
      z={70}
      as="form"
      ariaLabelledBy="titulo-mudanca-intervalo"
      onSubmit={(e) => {
        e.preventDefault()
        if (valido && !salvando) aoSalvar(novo)
      }}
      className="w-full max-w-sm overflow-hidden border-2"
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
          <InputNumerico
            aceitaDecimal={false}
            valor={texto}
            aoMudar={setTexto}
            aria-invalid={texto !== '' && !valido}
            className="w-24 rounded-md border-2 border-border px-2 py-1 text-center outline-none focus:border-[var(--cor-alerta)]"
          />
        </label>
        {texto !== '' && !valido && (
          <p role="alert" className="text-center text-sm text-critical">
            Informe um número inteiro de dias, 1 ou mais.
          </p>
        )}
        {erro && (
          <p role="alert" className="text-center text-sm text-critical">
            {erro}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 border-t-2" style={{ borderColor: cor }}>
        <button
          type="button"
          onClick={aoCancelar}
          className="border-r-2 px-4 py-3 font-medium text-ink outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--cor-alerta)]"
          style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, var(--color-surface))` }}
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
    </Modal>
  )
}
