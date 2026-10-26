import logoCompleto from '../assets/logo/friday-logo.webp'

// Moldura das telas fora do sistema (login, primeiro acesso, redefinição de senha). O título é opcional: o login
// só mostra a logo.
export default function CartaoAutenticacao({ titulo, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-app-bg)] p-6">
      <div className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <img src={logoCompleto} alt="FRIDAy" className="h-auto w-[160px]" />
        </div>
        {titulo && <h1 className="mb-4 text-center font-serif text-lg font-semibold">{titulo}</h1>}
        {children}
      </div>
    </div>
  )
}
