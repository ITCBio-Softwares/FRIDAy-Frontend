import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { CLASSE_INPUT } from '../components/formulario/CampoFormulario'
import { DialogoAviso } from '../components/Dialogos'
import logoCompleto from '../assets/logo/friday-logo.webp'

// Login: só e-mail e senha. Ainda não existe de verdade no backend (POST /login é proposto — ver
// docs/PROPOSTA_ROTAS_AUTH.md); funciona contra o mock (VITE_USE_MOCKS=true), com as senhas de
// docs/SENHAS_MOCK.md. "Esqueci a senha" não tem regra de negócio definida ainda: só avisa isso.
export default function Login() {
  const { autenticado, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [avisoEsqueciSenha, setAvisoEsqueciSenha] = useState(false)

  const destino = location.state?.de ?? '/dashboard'

  const entrar = async (e) => {
    e.preventDefault()
    if (enviando) return
    setErro('')
    setEnviando(true)
    try {
      await login(email.trim(), senha)
      navigate(destino, { replace: true })
    } catch (erro) {
      setErro(erro.message)
    } finally {
      setEnviando(false)
    }
  }

  // Quem já tem sessão não vê o login: vai direto para onde ia (ou para o dashboard).
  if (autenticado) return <Navigate to={destino} replace />

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-app-bg)] p-6">
      <div className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <img src={logoCompleto} alt="FRIDAy" className="h-auto w-[160px]" />
        </div>

        <form onSubmit={entrar} aria-label="Entrar" className="flex flex-col gap-4">
          {erro && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
              {erro}
            </p>
          )}

          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
              E-mail
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={CLASSE_INPUT}
            />
          </div>

          <div>
            <label htmlFor="login-senha" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
              Senha
            </label>
            <input
              id="login-senha"
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className={CLASSE_INPUT}
            />
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="mt-2 rounded-md bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>

          <button
            type="button"
            onClick={() => setAvisoEsqueciSenha(true)}
            className="text-center text-sm text-[var(--color-accent)] hover:underline"
          >
            Esqueci a senha
          </button>
        </form>
      </div>

      {avisoEsqueciSenha && (
        <DialogoAviso
          titulo="Esqueci a senha"
          mensagem="REGRA DE NEGÓCIO NÃO ESPECIFICADA"
          aoFechar={() => setAvisoEsqueciSenha(false)}
        />
      )}
    </div>
  )
}
