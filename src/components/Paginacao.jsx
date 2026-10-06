// Navegação entre páginas de uma listagem (50 itens por página; ver src/data/paginacao.js). Some sozinha
// quando cabe tudo numa página só.
export default function Paginacao({ pagina, totalPaginas, aoMudar }) {
  if (totalPaginas <= 1) return null

  return (
    <nav aria-label="Paginação" className="mt-5 flex items-center justify-center gap-3">
      <button
        type="button"
        onClick={() => aoMudar(pagina - 1)}
        disabled={pagina <= 1}
        aria-label="Página anterior"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
      >
        ‹
      </button>
      <span className="text-sm text-[var(--color-muted-2)]">
        Página {pagina} de {totalPaginas}
      </span>
      <button
        type="button"
        onClick={() => aoMudar(pagina + 1)}
        disabled={pagina >= totalPaginas}
        aria-label="Próxima página"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
      >
        ›
      </button>
    </nav>
  )
}
