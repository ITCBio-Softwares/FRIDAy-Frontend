// O nome do limiar como texto, junto da cor: quem não distingue as cores (ou imprime em preto e branco) lê o nome. Usada
// nos alertas (janela-resumo e central de alertas).
export function EtiquetaDoLimiar({ nome, cor }) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 14%, var(--color-surface))` }}
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: cor }} />
      <span className="sr-only">Limiar: </span>
      <span className="truncate">{nome}</span>
    </span>
  )
}
