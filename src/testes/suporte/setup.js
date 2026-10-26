import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { reiniciarMock } from '../../api/mock/handler'
import { queryClient } from '../../api/queryClient'
import { gravarSessao } from '../../api/sessao'

// O jsdom não tem ResizeObserver (usado pelo Recharts) nem rolagem por script.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof window !== 'undefined') {
  window.HTMLElement.prototype.scrollBy ??= function () {}
  window.HTMLElement.prototype.scrollIntoView ??= function () {}
}

// O jsdom também não implementa criação de URL de blob nem navegação: usados por src/data/planilha.js
// (telas de exportar planilha) ao baixar o arquivo.
globalThis.URL.createObjectURL ??= () => 'blob:jsdom-fake-url'
globalThis.URL.revokeObjectURL ??= () => {}
if (typeof window !== 'undefined') {
  window.HTMLAnchorElement.prototype.click ??= function () {}
}

// O cliente do React Query é um só no app (api/queryClient.js) e os testes usam o mesmo: a camada de API
// também lê dele (colecaoCrua). Nos testes, nada de nova tentativa nem de tempo de vida (como antes, com um
// cliente novo por teste).
beforeEach(() => {
  queryClient.setDefaultOptions({ queries: { retry: false } })
  // Como no backend real, toda rota (menos o login) exige o token: os testes começam com a Gabriela (u1) logada. Os
  // testes de login e de acesso sem sessão limpam isto com `gravarSessao(null)`.
  gravarSessao({
    token: 'mock-token-u1',
    usuario: { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' },
  })
})

afterEach(() => {
  cleanup()
  queryClient.clear()
  if (typeof localStorage !== 'undefined') localStorage.clear()
  reiniciarMock() // cada teste começa com as fixtures originais
})
