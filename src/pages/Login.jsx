import { useNavigate } from 'react-router-dom'

export default function Login() {
  const navigate = useNavigate()

  const entrar = (e) => {
    e.preventDefault()
    navigate('/inicio')
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-white p-11 text-center shadow-sm">
      <div className="mb-8 font-serif text-3xl font-semibold tracking-tight">
        SIGPRO <span className="text-[var(--color-accent)]">- ITCBio</span>
      </div>
      <form onSubmit={entrar} className="mb-5 grid grid-cols-[auto_1fr] items-center gap-x-3.5 gap-y-3 text-right">
        <label className="text-[var(--color-muted-3)]">Login</label>
        <input className="w-full rounded-md border border-[var(--color-border)] px-3 py-2 outline-none focus:border-[var(--color-accent)]" />
        <label className="text-[var(--color-muted-3)]">Senha</label>
        <input
          type="password"
          className="w-full rounded-md border border-[var(--color-border)] px-3 py-2 outline-none focus:border-[var(--color-accent)]"
        />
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
