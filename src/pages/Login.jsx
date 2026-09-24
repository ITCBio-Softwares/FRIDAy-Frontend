import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { iniciarSessao } from '../auth/sessao'

export default function Login() {
  const navigate = useNavigate()
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  const entrar = (e) => {
    e.preventDefault()
    if (!login.trim() || !senha.trim()) {
      setErro('Preencha login e senha.')
      return
    }
    // Ainda não existe POST /auth/login no backend — por enquanto só marca a
    // sessão como ativa no localStorage. Quando a rota existir, é aqui que
    // entra a chamada real via src/api/client.js (guardando o token, não um flag).
    iniciarSessao()
    navigate('/inicio')
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-white p-11 text-center shadow-sm">
      <div className="mb-8 font-serif text-3xl font-semibold tracking-tight">
        INTEGRABIO
      </div>
      <form onSubmit={entrar} className="mb-5 grid grid-cols-[auto_1fr] items-center gap-x-3.5 gap-y-3 text-right">
        <label htmlFor="campo-login" className="text-[var(--color-muted-3)]">Login</label>
        <input
          id="campo-login"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] px-3 py-2 outline-none focus:border-[var(--color-accent)]"
        />
        <label htmlFor="campo-senha" className="text-[var(--color-muted-3)]">Senha</label>
        <input
          id="campo-senha"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] px-3 py-2 outline-none focus:border-[var(--color-accent)]"
        />
        {erro && (
          <p role="alert" className="col-span-2 text-left text-sm text-[var(--color-critical)]">
            {erro}
          </p>
        )}
        <div className="col-span-2 mt-2">
          <button
            type="submit"
            className="rounded-lg bg-[var(--color-accent)] px-8 py-2.5 font-semibold text-white hover:bg-[var(--color-accent-hover)]"
          >
            Log In
          </button>
        </div>
      </form>
      <p className="text-xs text-[var(--color-muted-4)]">
        Em caso de perda de acesso, contate o administrador
      </p>
    </div>
  )
}
