import { demoPublica } from '../config/demo'

// Faixa no topo de todas as telas da demonstração pública (ver src/config/demo.js). Fora da demo não aparece.
export default function AvisoDemo() {
  if (!demoPublica()) return null
  return (
    <p
      role="note"
      className="border-b border-[var(--color-accent-tint)] bg-[var(--color-accent-soft)] px-6 py-1.5 text-center text-xs text-[var(--color-ink)]"
    >
      <strong className="font-semibold">Demonstração:</strong> todos os dados são fictícios. O que você criar, editar ou excluir vale só
      nesta aba e some ao recarregar a página.
    </p>
  )
}
