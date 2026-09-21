export default function Login() {
  return (
    <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-lg">
      <h1 className="mb-6 text-center text-xl font-semibold text-navy">
        SIGPRO
      </h1>
      <form className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">
            E-mail
          </label>
          <input
            type="email"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            placeholder="voce@exemplo.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Senha
          </label>
          <input
            type="password"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-md bg-navy py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Entrar
        </button>
      </form>
    </div>
  )
}
