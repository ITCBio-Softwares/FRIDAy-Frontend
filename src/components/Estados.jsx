// Estados padrão de uma tela que depende de dados da API.
// Uso: if (q.isPending) return <Carregando />; if (q.isError) return <ErroCarga erro={q.error} aoTentarNovamente={q.refetch} />

export function Carregando({ texto = 'Carregando…' }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2.5 p-4 text-sm text-[var(--color-muted-3)]">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-accent)]"
      />
      {texto}
    </div>
  )
}

export function ErroCarga({ erro, aoTentarNovamente }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2.5 rounded-xl border border-[var(--color-border)] bg-white p-4">
      <p className="text-sm text-[var(--color-critical)]">
        {erro?.message || 'Não foi possível carregar os dados.'}
      </p>
      {aoTentarNovamente && (
        <button
          type="button"
          onClick={() => aoTentarNovamente()}
          className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)]"
        >
          Tentar novamente
        </button>
      )}
    </div>
  )
}
