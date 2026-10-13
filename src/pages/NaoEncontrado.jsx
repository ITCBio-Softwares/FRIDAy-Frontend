import { Link } from 'react-router-dom'

export default function NaoEncontrado() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[var(--color-app-bg)] p-6 text-center">
      <div className="font-mono text-sm text-[var(--color-muted-4)]">404</div>
      <h1 className="font-serif text-2xl font-semibold">Página não encontrada</h1>
      <p className="text-[var(--color-muted-2)]">O endereço acessado não existe.</p>
      <Link to="/dashboard" className="font-medium text-[var(--color-accent)] hover:underline">
        Ir para o Dashboard
      </Link>
    </div>
  )
}
