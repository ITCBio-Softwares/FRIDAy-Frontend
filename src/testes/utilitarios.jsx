import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import LocalAtual from './LocalAtual'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UiProvider } from '../context/UiContext'
import { FORM_SPECS } from '../forms/formSpecs'
import PaginaFormulario from '../pages/PaginaFormulario'

// Rotas das telas de formulário, iguais às do App.
export const rotasDeFormularios = Object.entries(FORM_SPECS).flatMap(([chave, spec]) => [
  <Route key={`${chave}-novo`} path={`/${spec.recurso}/novo`} element={<PaginaFormulario formKey={chave} />} />,
  <Route key={`${chave}-editar`} path={`/${spec.recurso}/:id/editar`} element={<PaginaFormulario formKey={chave} />} />,
])

// Renderiza uma página com roteador, React Query e o UiProvider, como no app.
// `rotas`: elementos <Route> das páginas; `url`: onde começar.
export function renderizarNaRota(rotas, url) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const usuario = userEvent.setup()
  const resultado = render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[url]}>
        <UiProvider>
          <LocalAtual />
          <Routes>
            {rotas}
            {rotasDeFormularios}
          </Routes>
        </UiProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { usuario, cliente, ...resultado }
}

export const localAtual = () => document.querySelector('[data-testid=local]').textContent
