import { useState } from 'react'
import { useModalAcessivel } from '../hooks/useModalAcessivel'
import { servicos } from '../api/servicos'
import { CLASSE_INPUT } from './formulario/campos/estilos'

// "Esqueci a senha" da tela de login: pede o e-mail e chama POST /auth/esqueci-senha. O backend responde sempre a
// mesma mensagem (existindo o e-mail ou não) e manda o link de redefinição por e-mail; a tela só repete essa mensagem.
export default function EsqueciSenhaModal({ emailInicial = '', aoFechar }) {
  const ref = useModalAcessivel(true)
  const [email, setEmail] = useState(emailInicial)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    setErro('')
    setEnviando(true)
    try {
      const resposta = await servicos.auth.esqueciSenha(email.trim())
      setMensagem(resposta.mensagem)
    } catch (falha) {
      setErro(falha.campos?.email ?? falha.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && !enviando && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !enviando) {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-esqueci"
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="titulo-esqueci" className="mb-4 font-serif text-lg font-semibold">
          Esqueci a senha
        </h2>

        {mensagem ? (
          <>
            <p role="status" className="mb-4 text-sm text-[var(--color-muted-1)]">
              {mensagem}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={aoFechar}
                className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
              >
                Fechar
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={enviar} aria-label="Recuperar a senha" className="flex flex-col gap-4">
            <p className="text-sm text-[var(--color-muted-1)]">
              Informe o e-mail da sua conta. Enviaremos um link para criar uma nova senha.
            </p>
            {erro && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
                {erro}
              </p>
            )}
            <div>
              <label htmlFor="esqueci-email" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
                E-mail
              </label>
              <input
                id="esqueci-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={CLASSE_INPUT}
              />
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={aoFechar}
                disabled={enviando}
                className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviando}
                className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
              >
                {enviando ? 'Enviando…' : 'Enviar link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
