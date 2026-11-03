import { beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Login from '../../pages/Login'
import PrimeiroAcesso from '../../pages/PrimeiroAcesso'
import { gravarSessao } from '../../api/sessao'
import { tabelas } from '../../api/mock/crud'
import { CHAVE_TEMA } from '../../data/preferencias'
import { renderizarNaRota } from '../suporte/utilitarios'

// O setup de testes começa com a Gabriela logada: aqui ninguém entrou ainda.
beforeEach(() => gravarSessao(null))

const rotas = [<Route key="l" path="/login" element={<Login />} />, <Route key="d" path="/dashboard" element={<p>Painel de teste</p>} />]

describe('tema na tela de login', () => {
  it('é sempre claro, mesmo que o último tema guardado neste navegador seja o escuro', async () => {
    localStorage.setItem(CHAVE_TEMA, 'escuro')
    document.documentElement.dataset.tema = 'escuro'
    renderizarNaRota(rotas, '/login')
    await screen.findByRole('form', { name: 'Entrar' })
    expect(document.documentElement.dataset.tema).toBe('claro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro') // a cópia do último tema não é apagada
  })

  it('ao entrar, vira o tema da preferência guardada no Backend', async () => {
    tabelas.preferencias.push({ usuarioId: 'u1', tema: 'escuro', atualizadoEm: '2026-09-01T10:00:00' })
    const { usuario } = renderizarNaRota(rotas, '/login')
    await usuario.type(await screen.findByLabelText('E-mail'), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText('Senha'), 'SenhaForte1')
    expect(document.documentElement.dataset.tema).toBe('claro')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByText('Painel de teste')
    await waitFor(() => expect(document.documentElement.dataset.tema).toBe('escuro'))
  })

  it('quem entra sem preferência guardada fica no claro', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await usuario.type(await screen.findByLabelText('E-mail'), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText('Senha'), 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByText('Painel de teste')
    await waitFor(() => expect(document.documentElement.dataset.tema).toBe('claro'))
  })
})

describe('tema no primeiro acesso', () => {
  const rotasPrimeiroAcesso = [
    <Route key="p" path="/primeiro-acesso" element={<PrimeiroAcesso />} />,
    <Route key="d" path="/dashboard" element={<p>Painel de teste</p>} />,
  ]
  const SEM_PRIMEIRO_LOGIN = { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: null }

  it('é sempre claro, como o login, mesmo com a preferência escura; depois de definir a senha vale o tema da pessoa', async () => {
    tabelas.preferencias.push({ usuarioId: 'u1', tema: 'escuro', atualizadoEm: '2026-09-01T10:00:00' })
    tabelas.usuarios.find((u) => u.id === 'u1').ultimoLoginEm = null
    localStorage.setItem(CHAVE_TEMA, 'escuro')
    gravarSessao({ token: 'mock-token-u1', usuario: SEM_PRIMEIRO_LOGIN })
    const { usuario } = renderizarNaRota(rotasPrimeiroAcesso, '/primeiro-acesso')
    await screen.findByRole('form', { name: 'Primeiro acesso' })
    await new Promise((r) => setTimeout(r, 50)) // dá tempo de a preferência chegar do Backend
    expect(document.documentElement.dataset.tema).toBe('claro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro') // a cópia do último tema não é apagada

    await usuario.type(screen.getByLabelText('Nova senha'), 'NovaSenha1')
    await usuario.type(screen.getByLabelText('Confirmar a nova senha'), 'NovaSenha1')
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }))
    await screen.findByText('Painel de teste')
    await waitFor(() => expect(document.documentElement.dataset.tema).toBe('escuro'))
  })
})
