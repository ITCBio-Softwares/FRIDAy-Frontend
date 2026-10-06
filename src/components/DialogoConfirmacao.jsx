import { useModalAcessivel } from '../hooks/useModalAcessivel'

// Confirmação em diálogo (no lugar do window.confirm): usada para excluir e para descartar alterações.
export default function DialogoConfirmacao({
  titulo,
  mensagem,
  rotuloConfirmar = 'Confirmar',
  rotuloCancelar = 'Cancelar',
  perigo = false,
  ocupado = false,
  erro = '',
  aoConfirmar,
  aoCancelar,
}) {
  const ref = useModalAcessivel(true)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && !ocupado && aoCancelar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !ocupado) {
          e.stopPropagation()
          aoCancelar()
        }
      }}
    >
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-confirmacao"
        aria-describedby="mensagem-confirmacao"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="titulo-confirmacao" className="mb-2 text-lg font-semibold">
          {titulo}
        </h2>
        <p id="mensagem-confirmacao" className="text-sm text-[var(--color-muted-2)]">
          {mensagem}
        </p>
        {erro && (
          <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
            {erro}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={aoCancelar}
            disabled={ocupado}
            className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)] disabled:opacity-50"
          >
            {rotuloCancelar}
          </button>
          <button
            type="button"
            onClick={aoConfirmar}
            disabled={ocupado}
            className={`rounded-md px-5 py-2 text-sm font-medium text-white disabled:opacity-60 ${
              perigo
                ? 'bg-[var(--color-critical)] hover:opacity-90'
                : 'bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)]'
            }`}
          >
            {ocupado ? 'Aguarde…' : rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}
