import { lazy, Suspense } from 'react'
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UiProvider } from './context/UiContext'
import { AuthProvider } from './context/AuthContext'
import AppLayout from './layouts/AppLayout'
import ErrorBoundary from './components/ErrorBoundary'
import ExigeLogin from './components/ExigeLogin'
import { Carregando } from './components/Estados'
import NaoEncontrado from './pages/NaoEncontrado'
import { FORM_SPECS } from './forms/formSpecs'
import { RECURSOS } from './config/recursos'

// Cada página vira um pedaço separado do bundle, baixado só quando a rota é aberta.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Projetos = lazy(() => import('./pages/Projetos'))
const ProjetoDetalhe = lazy(() => import('./pages/ProjetoDetalhe'))
const Financiadores = lazy(() => import('./pages/Financiadores'))
const Contas = lazy(() => import('./pages/Contas'))
const ConsultaFinanceira = lazy(() => import('./pages/ConsultaFinanceira'))
const ConsultaDeducoes = lazy(() => import('./pages/ConsultaDeducoes'))
const ConsultaRubricas = lazy(() => import('./pages/ConsultaRubricas'))
const Cronograma = lazy(() => import('./pages/Cronograma'))
const NovoElemento = lazy(() => import('./pages/NovoElemento'))
const Usuarios = lazy(() => import('./pages/Usuarios'))
const PaginaFormulario = lazy(() => import('./pages/PaginaFormulario'))
const Login = lazy(() => import('./pages/Login'))

// A URL antiga da consulta de deduções (/deducoes?...) leva à nova, mantendo os filtros da URL.
function RedirecionaDeducoes() {
  const { search } = useLocation()
  return <Navigate to={`/consulta-financeira/deducoes${search}`} replace />
}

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
    <AuthProvider>
      <UiProvider>
        <Suspense fallback={<Carregando />}>
          <Outlet />
        </Suspense>
      </UiProvider>
    </AuthProvider>
  )
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Raiz />}>
      <Route path="/login" element={<Login />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/financiadores" element={<Financiadores />} />
        <Route path="/contas" element={<Contas />} />
        <Route path="/projetos" element={<Projetos />} />
        <Route path="/projetos/:id" element={<ProjetoDetalhe />} />
        {/* Consulta Financeira: primeiro se escolhe entre deduções e rubricas. /deducoes (URL antiga) redireciona. */}
        <Route path="/consulta-financeira" element={<ConsultaFinanceira />} />
        <Route path="/consulta-financeira/deducoes" element={<ConsultaDeducoes />} />
        <Route path="/consulta-financeira/rubricas" element={<ConsultaRubricas />} />
        <Route path="/deducoes" element={<RedirecionaDeducoes />} />
        {/* Gantt escondido por enquanto (src/config/recursos.js): a URL redireciona para o Dashboard */}
        <Route path="/cronograma" element={RECURSOS.gantt ? <Cronograma /> : <Navigate to="/dashboard" replace />} />
        <Route path="/novo" element={<NovoElemento />} />

        {/* Duas telas por formulário: /{recurso}/novo e /{recurso}/:id/editar (rotas estáticas
            têm prioridade sobre /projetos/:id) */}
        {Object.entries(FORM_SPECS).flatMap(([chave, spec]) => [
          <Route key={`${chave}-novo`} path={`/${spec.recurso}/novo`} element={<PaginaFormulario formKey={chave} />} />,
          <Route key={`${chave}-editar`} path={`/${spec.recurso}/:id/editar`} element={<PaginaFormulario formKey={chave} />} />,
        ])}
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      {/* URL desconhecida: sem login, vai para /login como as demais; com login, mostra o 404 */}
      <Route path="*" element={<ExigeLogin><NaoEncontrado /></ExigeLogin>} />
    </Route>
  )
)

// A primeira tela é o login: qualquer rota, inclusive `/` e as desconhecidas, exige sessão (ExigeLogin) e sem ela
// leva a /login. O Backend ainda não valida token, então isto só controla o que o front mostra.
export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
