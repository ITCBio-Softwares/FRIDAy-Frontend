import { useState } from 'react'
import { erroDeNovaSenha } from '../forms/senha'
import { CLASSE_INPUT } from './formulario/campos/estilos'

// Formulário de "senha nova + confirmação" das telas de primeiro acesso e de redefinição. `aoEnviar(novaSenha)` faz a
// chamada ao backend e lança o erro dela, que aparece no alerta do formulário.
export default function FormularioNovaSenha({ rotulo, rotuloBotao, rotuloEnviando, aoEnviar }) {
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    const invalido = erroDeNovaSenha(senha, confirmacao)
    if (invalido) {
      setErro(invalido)
      return
    }
    setErro('')
    setEnviando(true)
    try {
      await aoEnviar(senha)
    } catch (falha) {
      setErro(falha.campos?.novaSenha ?? falha.message)
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate aria-label={rotulo} className="flex flex-col gap-4">
      {erro && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
          {erro}
        </p>
      )}
      <div>
        <label htmlFor="nova-senha" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
          Nova senha
        </label>
        <input
          id="nova-senha"
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className={CLASSE_INPUT}
        />
        <p className="mt-1 text-xs text-[var(--color-muted-3)]">8+ caracteres, com maiúscula, minúscula e número.</p>
      </div>
      <div>
        <label htmlFor="confirmar-senha" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
          Confirmar a nova senha
        </label>
        <input
          id="confirmar-senha"
          type="password"
          autoComplete="new-password"
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          className={CLASSE_INPUT}
        />
      </div>
      <button
        type="submit"
        disabled={enviando}
        className="mt-2 rounded-md bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
      >
        {enviando ? rotuloEnviando : rotuloBotao}
      </button>
    </form>
  )
}
