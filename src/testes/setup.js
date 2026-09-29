import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { reiniciarMock } from '../api/mock/handler'

// O jsdom não tem ResizeObserver (usado pelo Recharts e pelo carrossel) nem rolagem por script.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof window !== 'undefined') {
  window.HTMLElement.prototype.scrollBy ??= function () {}
  window.HTMLElement.prototype.scrollIntoView ??= function () {}
}

afterEach(() => {
  cleanup()
  if (typeof localStorage !== 'undefined') localStorage.clear()
  reiniciarMock() // cada teste começa com as fixtures originais
})
