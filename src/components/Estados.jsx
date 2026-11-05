// Estados padrão de uma tela que depende de dados da API.
// Uso: if (q.isPending) return <Carregando forma="cartoes" />; if (q.isError) return <ErroCarga erro={q.error} aoTentarNovamente={q.refetch} />

// Esqueletos: blocos cinza com a forma do que vai aparecer, no lugar do "Carregando…" em texto. O texto continua para
// leitor de tela (`sr-only`), e a animação só roda para quem não pediu menos movimento.
const Bloco = ({ className = '' }) => <div aria-hidden="true" className={`rounded-md bg-border motion-safe:animate-pulse ${className}`} />

function EsqueletoDeCartoes() {
  return (
    <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 p-1">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="rounded-xl border border-border p-4">
          <Bloco className="mb-3 h-5 w-2/3" />
          <Bloco className="mb-2 h-3 w-1/3" />
          <Bloco className="mb-4 h-3 w-5/6" />
          <Bloco className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

function EsqueletoDeLista() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5 p-1">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-3">
          <Bloco className="h-8 w-8 shrink-0 rounded-full" />
          <div className="flex-1">
            <Bloco className="mb-2 h-3.5 w-1/3" />
            <Bloco className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EsqueletoDeFormulario() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5 rounded-xl border border-border p-6">
      {[0, 1, 2, 3].map((i) => (
        <div key={i}>
          <Bloco className="mb-2 h-3 w-1/4" />
          <Bloco className="h-9 w-full" />
        </div>
      ))}
    </div>
  )
}

function EsqueletoDeBloco() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 p-4">
      <Bloco className="h-5 w-1/3" />
      <Bloco className="h-3.5 w-full" />
      <Bloco className="h-3.5 w-5/6" />
      <Bloco className="h-3.5 w-2/3" />
    </div>
  )
}

const ESQUELETOS = { cartoes: EsqueletoDeCartoes, lista: EsqueletoDeLista, formulario: EsqueletoDeFormulario, bloco: EsqueletoDeBloco }

// `forma`: o esqueleto que combina com a tela — 'cartoes' (grade de cartões), 'lista' (linhas), 'formulario' ou 'bloco'
// (o padrão, para o resto).
export function Carregando({ texto = 'Carregando…', forma = 'bloco' }) {
  const Esqueleto = ESQUELETOS[forma] ?? EsqueletoDeBloco
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{texto}</span>
      <Esqueleto />
    </div>
  )
}

export function ErroCarga({ erro, aoTentarNovamente }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2.5 rounded-xl border border-border bg-white p-4">
      <p className="text-sm text-critical">{erro?.message || 'Não foi possível carregar os dados.'}</p>
      {aoTentarNovamente && (
        <button
          type="button"
          onClick={() => aoTentarNovamente()}
          className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-accent hover:bg-app-bg"
        >
          Tentar novamente
        </button>
      )}
    </div>
  )
}
