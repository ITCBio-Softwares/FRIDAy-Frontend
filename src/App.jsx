import { lazy } from 'react'
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider, useLocation } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './api/queryClient'
import { UiProvider } from './context/UiContext'
import { AuthProvider } from './context/AuthContext'
import { PreferenciasProvider } from './context/PreferenciasContext'
import AppLayout from './layouts/AppLayout'
import ExigeLogin from './components/ExigeLogin'
import ErrorBoundary from './components/ErrorBoundary'
import NaoEncontrado from './pages/NaoEncontrado'
import { FORM_SPECS } from './forms/formSpecs'
import { RECURSOS } from './config/recursos'

// Cada página vira um pedaço separado do bundle, baixado só quando a rota é aberta.
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard'))
const Projetos = lazy(() => import('./pages/Projetos'))
const ProjetoDetalhe = lazy(() => import('./pages/projeto/ProjetoDetalhe'))
const Financiadores = lazy(() => import('./pages/Financiadores'))
const Contas = lazy(() => import('./pages/Contas'))
const ConsultaFinanceira = lazy(() => import('./pages/consulta/ConsultaFinanceira'))
const ConsultaDeducoes = lazy(() => import('./pages/consulta/ConsultaDeducoes'))
const ConsultaRubricas = lazy(() => import('./pages/consulta/ConsultaRubricas'))
const Cronograma = lazy(() => import('./pages/Cronograma'))
const NovoElemento = lazy(() => import('./pages/NovoElemento'))
const Historico = lazy(() => import('./pages/Historico'))
const Usuarios = lazy(() => import('./pages/Usuarios'))
const Responsaveis = lazy(() => import('./pages/Responsaveis'))
const PaginaFormulario = lazy(() => import('./pages/PaginaFormulario'))
const Login = lazy(() => import('./pages/Login'))
const RedefinirSenha = lazy(() => import('./pages/RedefinirSenha'))
const PrimeiroAcesso = lazy(() => import('./pages/PrimeiroAcesso'))

// A URL antiga da consulta de deduções (/deducoes?...) leva à nova, mantendo os filtros da URL.
function RedirecionaDeducoes() {
  const { search } = useLocation()
  return <Navigate to={`/consulta-financeira/deducoes${search}`} replace />
}

// UiProvider usa useNavigate/useLocation: precisa estar dentro do roteador, não em volta dele.
// Um "roteador de dados" (createBrowserRouter) é o que o useBlocker exige, para avisar antes de sair
// de um formulário sujo também pela barra lateral ou pelo botão voltar (não só pelo Cancelar/fechar aba).
function Raiz() {
  return (
    <AuthProvider>
      <PreferenciasProvider>
        <UiProvider>
          <Outlet />
        </UiProvider>
      </PreferenciasProvider>
    </AuthProvider>
  )
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Raiz />}>
      <Route path="/login" element={<Login />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      <Route path="/primeiro-acesso" element={<PrimeiroAcesso />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/responsaveis" element={<Responsaveis />} />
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
        {/* Histórico de atividades: só com VITE_RECURSO_HISTORICO (hoje, .env.mock) */}
        <Route path="/historico" element={RECURSOS.historico ? <Historico /> : <Navigate to="/dashboard" replace />} />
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
      <Route
        path="*"
        element={
          <ExigeLogin>
            <NaoEncontrado />
          </ExigeLogin>
        }
      />
    </Route>
  )
)

// Autenticação (login/token) foi retirada por enquanto e será implementada depois:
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
