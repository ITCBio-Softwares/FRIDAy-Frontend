import { createContext, useContext } from 'react'

// Como em useUi.js: o contexto e o hook ficam fora do arquivo do provedor (que só exporta um componente).
export const PreferenciasContext = createContext(null)

export function usePreferencias() {
  const ctx = useContext(PreferenciasContext)
  if (!ctx) throw new Error('usePreferencias deve ser usado dentro de <PreferenciasProvider>')
  return ctx
}
