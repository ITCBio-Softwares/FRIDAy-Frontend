import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Login from '../../pages/Login'
import AvisoDemo from '../../components/AvisoDemo'
import { gravarSessao } from '../../api/sessao'
import { hashSenha } from '../../api/mock/senhas'
import { usuarios as usuariosDemo } from '../../api/mock/fixturesDemo'
import { CONTA_DEMO, demoPublica } from '../../config/demo'
import { renderizarNaRota } from '../suporte/utilitarios'

// Demonstração pública (npm run build:demo): cartão com a conta de visitante no login e faixa de aviso.
beforeEach(() => gravarSessao(null))
afterEach(() => vi.unstubAllEnvs())

const rotas = [<Route key="l" path="/login" element={<Login />} />, <Route key="d" path="/dashboard" element={<AvisoDemo />} />]

describe('Demonstração pública', () => {
  it('fora da demo, o login não mostra a conta de visitante', async () => {
    renderizarNaRota(rotas, '/login')
    await screen.findByRole('form', { name: 'Entrar' })
    expect(screen.queryByRole('region', { name: 'Demonstração' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Entrar como visitante' })).not.toBeInTheDocument()
  })

  it('só liga com o backend falso: VITE_DEMO_PUBLICA sozinha não basta', () => {
    vi.stubEnv('VITE_DEMO_PUBLICA', 'true')
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    expect(demoPublica()).toBe(false)
    vi.stubEnv('VITE_USE_MOCKS', 'true')
    expect(demoPublica()).toBe(true)
  })

  it('na demo, o login mostra o e-mail, a senha e o botão Entrar como visitante', async () => {
    vi.stubEnv('VITE_DEMO_PUBLICA', 'true')
    renderizarNaRota(rotas, '/login')
    const cartao = await screen.findByRole('region', { name: 'Demonstração' })
    expect(cartao).toHaveTextContent(CONTA_DEMO.email)
    expect(cartao).toHaveTextContent(CONTA_DEMO.senha)
    expect(screen.getByRole('button', { name: 'Entrar como visitante' })).toBeEnabled()
  })

  it('a faixa de aviso aparece só na demo', async () => {
    gravarSessao({ token: 'mock-token-u1', usuario: { id: 'u1', nome: 'Gabriela Lima' } })
    const { unmount } = renderizarNaRota(rotas, '/dashboard')
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    unmount()
    vi.stubEnv('VITE_DEMO_PUBLICA', 'true')
    renderizarNaRota(rotas, '/dashboard')
    expect(await screen.findByRole('note')).toHaveTextContent(/dados são fictícios/)
  })

  it('a conta de visitante existe na base de demonstração, ativa, sem primeiro acesso, com a senha mostrada', async () => {
    const visitante = usuariosDemo.find((u) => u.email === CONTA_DEMO.email)
    expect(visitante).toMatchObject({ status: 'ATIVO' })
    expect(visitante.ultimoLoginEm).toBeTruthy()
    expect(visitante.senhaHash).toBe(await hashSenha(CONTA_DEMO.senha))
  })
})
