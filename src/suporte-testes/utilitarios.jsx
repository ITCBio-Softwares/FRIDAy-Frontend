import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, createRoutesFromElements, Outlet, Route, RouterProvider } from 'react-router-dom'
import readXlsxFile from 'read-excel-file/node'
import LocalAtual from './LocalAtual'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UiProvider } from '../context/UiContext'
import { PreferenciasProvider } from '../context/PreferenciasContext'
import { FORM_SPECS } from '../forms/formSpecs'
import PaginaFormulario from '../pages/PaginaFormulario'

// Rotas das telas de formulário, iguais às do App.
export const rotasDeFormularios = Object.entries(FORM_SPECS).flatMap(([chave, spec]) => [
  <Route key={`${chave}-novo`} path={`/${spec.recurso}/novo`} element={<PaginaFormulario formKey={chave} />} />,
  <Route key={`${chave}-editar`} path={`/${spec.recurso}/:id/editar`} element={<PaginaFormulario formKey={chave} />} />,
])

// UiProvider usa useNavigate/useLocation: precisa estar dentro do roteador, não em volta dele.
function Raiz() {
  return (
    <PreferenciasProvider>
      <UiProvider>
        <LocalAtual />
        <Outlet />
      </UiProvider>
    </PreferenciasProvider>
  )
}

// Renderiza uma página com roteador, React Query e o UiProvider, como no app.
// `rotas`: elementos <Route> das páginas; `url`: onde começar.
// Roteador "de dados" (createMemoryRouter), igual ao App: PaginaFormulario usa useBlocker, que só
// funciona dentro de um roteador assim (MemoryRouter/Routes simples não serve mais).
export function renderizarNaRota(rotas, url) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const usuario = userEvent.setup()
  const router = createMemoryRouter(
    createRoutesFromElements(
      <Route element={<Raiz />}>
        {rotas}
        {rotasDeFormularios}
      </Route>
    ),
    { initialEntries: [url] }
  )
  const resultado = render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { usuario, cliente, ...resultado }
}

export const localAtual = () => document.querySelector('[data-testid=local]').textContent

// Lê um Blob de planilha (XLSX) gerado pela exportação e devolve todas as células de todas as abas como
// texto, para os testes que checam se os dados certos (e só eles) foram exportados.
export async function textoDaPlanilha(blob) {
  const abas = await readXlsxFile(Buffer.from(await blob.arrayBuffer()))
  return abas.flatMap((a) => a.data).flat().join(' ')
}
