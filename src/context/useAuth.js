import { createContext, useContext } from 'react'

// Mesmo padrão de useUi.js: o contexto e o hook ficam fora de AuthContext.jsx (que só exporta o
// provedor), pro recarregamento rápido do Vite não reclamar de um arquivo com mais de um export.
export const AuthContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}
