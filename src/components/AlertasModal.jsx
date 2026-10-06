import { useModalAcessivel } from '../hooks/useModalAcessivel'
import AlertasPeek from './AlertasPeek'

export default function AlertasModal({ aoFechar }) {
  const refModal = useModalAcessivel(true)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div
        ref={refModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-peek-alertas"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="titulo-peek-alertas" className="font-serif text-lg font-semibold">
            Alertas
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)]"
          >
            ✕
          </button>
        </div>
        <AlertasPeek />
      </div>
    </div>
  )
}
