import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { CLASSE_INPUT } from '../components/formulario/campos/estilos'
import InputSenha from '../components/formulario/campos/InputSenha'
import EsqueciSenhaModal from '../components/EsqueciSenhaModal'
import CartaoAutenticacao from '../components/CartaoAutenticacao'
import { CONTA_DEMO, demoPublica } from '../config/demo'

// Login: só e-mail e senha (POST /login do backend, ver docs/LOGIN.md). "Esqueci a senha" abre o pedido de
// link de recuperação por e-mail (POST /auth/esqueci-senha); o link leva a /redefinir-senha.
export default function Login() {
  const { autenticado, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [esqueciSenhaAberto, setEsqueciSenhaAberto] = useState(false)

  const destino = location.state?.de ?? '/dashboard'

  const autenticar = async (emailDeEntrada, senhaDeEntrada) => {
    if (enviando) return
    setErro('')
    setEnviando(true)
    try {
      await login(emailDeEntrada, senhaDeEntrada)
      navigate(destino, { replace: true })
    } catch (erro) {
      setErro(erro.message)
    } finally {
      setEnviando(false)
    }
  }

  const entrar = (e) => {
    e.preventDefault()
    autenticar(email.trim(), senha)
  }

  // Quem já tem sessão não vê o login: vai direto para onde ia (ou para o dashboard).
  if (autenticado) return <Navigate to={destino} replace />

  return (
    <CartaoAutenticacao>
      {demoPublica() && (
        <section
          aria-label="Demonstração"
          className="mb-6 rounded-md border border-[var(--color-accent-tint)] bg-[var(--color-accent-soft)] px-4 py-3 text-sm"
        >
          <p className="font-medium text-[var(--color-ink)]">Demonstração com dados fictícios</p>
          <p className="mt-1 text-[var(--color-muted-1)]">
            Entre com <span className="font-mono">{CONTA_DEMO.email}</span> e a senha <span className="font-mono">{CONTA_DEMO.senha}</span>,
            ou use o botão abaixo.
          </p>
          <button
            type="button"
            disabled={enviando}
            onClick={() => autenticar(CONTA_DEMO.email, CONTA_DEMO.senha)}
            className="mt-3 w-full rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            Entrar como visitante
          </button>
        </section>
      )}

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
          <InputSenha id="login-senha" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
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
          onClick={() => setEsqueciSenhaAberto(true)}
          className="text-center text-sm text-[var(--color-accent)] hover:underline"
        >
          Esqueci a senha
        </button>
      </form>

      {esqueciSenhaAberto && <EsqueciSenhaModal emailInicial={email.trim()} aoFechar={() => setEsqueciSenhaAberto(false)} />}
    </CartaoAutenticacao>
  )
}
