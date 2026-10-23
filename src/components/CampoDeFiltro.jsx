// Pílula padrão de um controle de filtro (select, data ou número) nas telas de lista/consulta.
export const CLASSE_FILTRO = 'rounded-full border border-border bg-white px-3.5 py-2 text-sm'

// Rótulo pequeno em cima do controle de um filtro (ex.: Consulta Financeira, Alertas).
export function CampoDeFiltro({ rotulo, children }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-2">
      {rotulo}
      {children}
    </label>
  )
}

// <select> de filtro já com a pílula padrão; `children` são as <option>.
export function SelectDeFiltro({ className = '', ...resto }) {
  return <select {...resto} className={`${CLASSE_FILTRO} ${className}`} />
}
