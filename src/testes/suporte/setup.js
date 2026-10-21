import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { reiniciarMock } from '../../api/mock/handler'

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

afterEach(() => {
  cleanup()
  if (typeof localStorage !== 'undefined') localStorage.clear()
  reiniciarMock() // cada teste começa com as fixtures originais
})
