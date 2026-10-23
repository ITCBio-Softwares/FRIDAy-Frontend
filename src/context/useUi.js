import { createContext, useContext } from 'react'

// O contexto de interface e o hook que o lê ficam fora de UiContext.jsx (que só exporta o provedor): assim o
// arquivo do provedor exporta apenas um componente, como o recarregamento rápido do Vite exige.
export const UiContext = createContext(null)

export function useUi() {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi deve ser usado dentro de <UiProvider>')
  return ctx
}
