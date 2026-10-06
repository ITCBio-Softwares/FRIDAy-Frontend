import { lazy, Suspense } from 'react'
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UiProvider } from './context/UiContext'
import AppLayout from './layouts/AppLayout'
import ErrorBoundary from './components/ErrorBoundary'
import { Carregando } from './components/Estados'
import NaoEncontrado from './pages/NaoEncontrado'
import { FORM_SPECS } from './forms/formSpecs'
import { RECURSOS } from './config/recursos'

// Cada página vira um pedaço separado do bundle, baixado só quando a rota é aberta.
const Inicio = lazy(() => import('./pages/Inicio'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Projetos = lazy(() => import('./pages/Projetos'))
const ProjetoDetalhe = lazy(() => import('./pages/ProjetoDetalhe'))
const Financiadores = lazy(() => import('./pages/Financiadores'))
const Produtos = lazy(() => import('./pages/Produtos'))
const ConsultaDeducoes = lazy(() => import('./pages/ConsultaDeducoes'))
const Cronograma = lazy(() => import('./pages/Cronograma'))
const NovoElemento = lazy(() => import('./pages/NovoElemento'))
const Usuarios = lazy(() => import('./pages/Usuarios'))
const PaginaFormulario = lazy(() => import('./pages/PaginaFormulario'))

// Erros 4xx não melhoram tentando de novo; falhas de rede/5xx ganham uma segunda chance.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (tentativas, erro) => !(erro?.status >= 400 && erro?.status < 500) && tentativas < 1,
    },
  },
})

// UiProvider usa useNavigate/useLocation: precisa estar dentro do roteador, não em volta dele.
// Um "roteador de dados" (createBrowserRouter) é o que o useBlocker exige, para avisar antes de sair
// de um formulário sujo também pela barra lateral ou pelo botão voltar (não só pelo Cancelar/fechar aba).
function Raiz() {
  return (
    <UiProvider>
      <Suspense fallback={<Carregando />}>
        <Outlet />
      </Suspense>
    </UiProvider>
  )
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Raiz />}>
      <Route path="/inicio" element={<Inicio />} />

      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/financiadores" element={<Financiadores />} />
        <Route path="/projetos" element={<Projetos />} />
        <Route path="/projetos/:id" element={<ProjetoDetalhe />} />
        <Route path="/produtos" element={<Produtos />} />
        <Route path="/deducoes" element={<ConsultaDeducoes />} />
        {/* Gantt escondido por enquanto (src/config/recursos.js): a URL redireciona para o início */}
        <Route path="/cronograma" element={RECURSOS.gantt ? <Cronograma /> : <Navigate to="/inicio" replace />} />
        <Route path="/novo" element={<NovoElemento />} />

        {/* Duas telas por formulário: /{recurso}/novo e /{recurso}/:id/editar (rotas estáticas
            têm prioridade sobre /projetos/:id) */}
        {Object.entries(FORM_SPECS).flatMap(([chave, spec]) => [
          <Route key={`${chave}-novo`} path={`/${spec.recurso}/novo`} element={<PaginaFormulario formKey={chave} />} />,
          <Route key={`${chave}-editar`} path={`/${spec.recurso}/:id/editar`} element={<PaginaFormulario formKey={chave} />} />,
        ])}
      </Route>

      <Route path="/" element={<Navigate to="/inicio" replace />} />
      <Route path="*" element={<NaoEncontrado />} />
    </Route>
  )
)

// Autenticação (login/token) foi retirada por enquanto e será implementada depois (ver docs/TODO.md):
// hoje todas as rotas são abertas.
export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
