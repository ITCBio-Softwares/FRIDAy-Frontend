// Interruptor (switch) pequeno, no mesmo estilo do de ativar/inativar usuário (pages/Usuarios.jsx), só menor.
// É um <button role="switch">: o nome acessível vem de `aria-label` ou de um <label> ao redor.
export default function Interruptor({ ligado, aoMudar, disabled = false, ...resto }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={() => aoMudar(!ligado)}
      disabled={disabled}
      className="relative h-4 w-7 shrink-0 rounded-full transition-colors disabled:opacity-50"
      style={{ background: ligado ? 'var(--color-ok)' : 'var(--color-border)' }}
      {...resto}
    >
      <span
        aria-hidden="true"
        className="absolute top-0.5 block h-3 w-3 rounded-full bg-white shadow transition-transform"
        style={{ transform: ligado ? 'translateX(14px)' : 'translateX(2px)' }}
      />
    </button>
  )
}
