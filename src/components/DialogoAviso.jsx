import { useModalAcessivel } from '../hooks/useModalAcessivel'

// Aviso em diálogo (alert) com um botão só: para dizer que o servidor recusou uma ação e por quê
// (ex.: "não é possível excluir o financiador: existem projetos vinculados"). Esc, clique fora ou o botão fecham.
export default function DialogoAviso({ titulo, mensagem, rotuloFechar = 'Entendi', aoFechar }) {
  const ref = useModalAcessivel(true)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-aviso"
        aria-describedby="mensagem-aviso"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="titulo-aviso" className="mb-2 flex items-center gap-2 text-lg font-semibold text-[var(--color-critical)]">
          <span aria-hidden="true">⚠</span>
          {titulo}
        </h2>
        <p id="mensagem-aviso" className="text-sm text-[var(--color-ink)]">
          {mensagem}
        </p>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={aoFechar}
            className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
          >
            {rotuloFechar}
          </button>
        </div>
      </div>
    </div>
  )
}
