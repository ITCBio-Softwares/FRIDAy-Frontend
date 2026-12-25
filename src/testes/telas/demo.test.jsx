import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Login from '../../pages/Login'
import AvisoDemo from '../../components/AvisoDemo'
import ExigeLogin from '../../components/ExigeLogin'
import MenuUsuario from '../../components/MenuUsuario'
import NotificacoesAoEntrar from '../../components/NotificacoesAoEntrar'
import { gravarSessao, lerSessao } from '../../api/sessao'
import { usuarios as usuariosDemo } from '../../api/mock/fixturesDemo'
import { demoPublica, SESSAO_DEMO } from '../../config/demo'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// Demonstração pública (npm run build:demo): abre já logada como visitante, sem tela de login, com faixa de aviso.
beforeEach(() => gravarSessao(null))
afterEach(() => vi.unstubAllEnvs())

const ligarDemo = () => vi.stubEnv('VITE_DEMO_PUBLICA', 'true')

const rotas = [
  <Route key="l" path="/login" element={<Login />} />,
  <Route
    key="d"
    path="/dashboard"
    element={
      <ExigeLogin>
        <AvisoDemo />
        <p>Painel de teste</p>
        <MenuUsuario />
      </ExigeLogin>
    }
  />,
]

describe('Demonstração pública', () => {
  it('só liga com o backend falso: VITE_DEMO_PUBLICA sozinha não basta', () => {
    ligarDemo()
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    expect(demoPublica()).toBe(false)
    vi.stubEnv('VITE_USE_MOCKS', 'true')
    expect(demoPublica()).toBe(true)
  })

  it('fora da demo, sem sessão, continua indo para o login e sem faixa de aviso', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(await screen.findByRole('form', { name: 'Entrar' })).toBeInTheDocument()
    expect(localAtual()).toBe('/login')
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('na demo, abre direto a tela pedida, logada como visitante e com a faixa de aviso', async () => {
    ligarDemo()
    renderizarNaRota(rotas, '/dashboard')
    expect(await screen.findByText('Painel de teste')).toBeInTheDocument()
    expect(localAtual()).toBe('/dashboard')
    expect(screen.getByRole('note')).toHaveTextContent(/dados são fictícios/)
    expect(lerSessao()).toMatchObject({ token: SESSAO_DEMO.token, usuario: { id: 'u-visitante' } })
  })

  it('na demo, quem abre /login vai para o dashboard', async () => {
    ligarDemo()
    renderizarNaRota(rotas, '/login')
    expect(await screen.findByText('Painel de teste')).toBeInTheDocument()
    expect(localAtual()).toBe('/dashboard')
  })

  it('na demo, o menu do usuário não tem "Sair"', async () => {
    ligarDemo()
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await usuario.click(await screen.findByRole('button', { name: 'Menu do usuário' }))
    const menu = screen.getByRole('group', { name: 'Menu do usuário' })
    expect(within(menu).getByRole('button', { name: 'Editar informações' })).toBeInTheDocument()
    expect(within(menu).queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('na demo, a janela de alertas não abre sozinha ao entrar (fora dela, abre: ver alertas.test.jsx)', async () => {
    gravarSessao({ token: 'mock-token-u1', usuario: { id: 'u1', nome: 'Gabriela Lima', ultimoLoginEm: '2026-09-01T10:00:00' } })
    const rotasAlertas = [<Route key="n" path="/" element={<NotificacoesAoEntrar />} />]
    const { unmount } = renderizarNaRota(rotasAlertas, '/')
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument() // controle: com os mesmos dados, abre
    unmount()
    ligarDemo()
    renderizarNaRota(rotasAlertas, '/')
    await new Promise((resolver) => setTimeout(resolver, 100))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('a sessão da demo aponta para o visitante da base de demonstração, ativo e sem primeiro acesso', () => {
    const visitante = usuariosDemo.find((u) => u.id === SESSAO_DEMO.usuario.id)
    expect(visitante).toMatchObject({ email: SESSAO_DEMO.usuario.email, status: 'ATIVO' })
    expect(visitante.ultimoLoginEm).toBeTruthy()
    expect(SESSAO_DEMO.token).toBe(`mock-token-${visitante.id}`)
  })
})
