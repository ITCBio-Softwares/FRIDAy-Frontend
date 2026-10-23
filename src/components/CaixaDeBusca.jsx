const CLASSE_PILULA = 'flex flex-1 items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2'

function Interior({ valor, aoMudar, rotuloInput, placeholder, apagavel }) {
  return (
    <>
      <span aria-hidden="true" className="text-muted-4">
        ⌕
      </span>
      <input
        type="search"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        aria-label={rotuloInput}
        className="flex-1 border-none bg-transparent outline-none"
      />
      {apagavel && valor && (
        <button type="button" onClick={() => aoMudar('')} aria-label="Apagar o texto da busca" className="text-muted-3 hover:text-ink">
          ✕
        </button>
      )}
    </>
  )
}

// Caixa de busca de uma tela de lista: o próprio <form role="search"> é a pílula, com ícone, campo e ✕ para apagar.
export function CaixaDeBusca({ rotuloForm, className = '', ...interior }) {
  return (
    <form role="search" aria-label={rotuloForm} onSubmit={(e) => e.preventDefault()} className={`${CLASSE_PILULA} ${className}`}>
      <Interior {...interior} apagavel />
    </form>
  )
}

// Só a pílula, sem o <form>: para as consultas que têm outros filtros dentro do mesmo <form role="search">.
export function CampoDeBusca({ className = '', ...interior }) {
  return (
    <div className={`${CLASSE_PILULA} ${className}`}>
      <Interior {...interior} />
    </div>
  )
}
