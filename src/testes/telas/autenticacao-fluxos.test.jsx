import { beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import RedefinirSenha from '../../pages/RedefinirSenha'
import PrimeiroAcesso from '../../pages/PrimeiroAcesso'
import ExigeLogin from '../../components/ExigeLogin'
import { gravarSessao, lerSessao } from '../../api/sessao'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// Ana ainda não fez o primeiro acesso: a fixture u1 ganha `ultimoLoginEm` vazio na sessão e no mock.
const PRIMEIRO_ACESSO = { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: null }

const rotas = [
  <Route key="r" path="/redefinir-senha" element={<RedefinirSenha />} />,
  <Route key="p" path="/primeiro-acesso" element={<PrimeiroAcesso />} />,
  <Route key="l" path="/login" element={<p>Tela de login</p>} />,
  <Route key="d" path="/dashboard" element={<ExigeLogin><p>Painel de teste</p></ExigeLogin>} />,
]

const preencherSenhas = async (usuario, senha, confirmacao = senha) => {
  await usuario.type(screen.getByLabelText('Nova senha'), senha)
  await usuario.type(screen.getByLabelText('Confirmar a nova senha'), confirmacao)
}

describe('Redefinir senha (link do e-mail)', () => {
  beforeEach(() => gravarSessao(null))

  it('sem token na URL, avisa que o link está incompleto', async () => {
    renderizarNaRota(rotas, '/redefinir-senha')
    expect(await screen.findByRole('alert')).toHaveTextContent(/incompleto/)
    expect(screen.getByRole('link', { name: 'Ir para o login' })).toHaveAttribute('href', '/login')
  })

  it('senha fora da regra do backend ou diferente da confirmação não chega a ser enviada', async () => {
    const { usuario } = renderizarNaRota(rotas, '/redefinir-senha?token=mock-redefinir-u1')
    await screen.findByRole('form', { name: 'Redefinir a senha' })
    await preencherSenhas(usuario, 'fraca')
    await usuario.click(screen.getByRole('button', { name: 'Redefinir senha' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/A senha precisa ter/)

    await usuario.clear(screen.getByLabelText('Nova senha'))
    await usuario.clear(screen.getByLabelText('Confirmar a nova senha'))
    await preencherSenhas(usuario, 'NovaSenha1', 'NovaSenha2')
    await usuario.click(screen.getByRole('button', { name: 'Redefinir senha' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('As senhas não são iguais.')
  })

  it('com token válido, troca a senha, mostra a mensagem do backend e a nova senha passa a entrar', async () => {
    const { usuario } = renderizarNaRota(rotas, '/redefinir-senha?token=mock-redefinir-u1')
    await screen.findByRole('form', { name: 'Redefinir a senha' })
    await preencherSenhas(usuario, 'NovaSenha1')
    await usuario.click(screen.getByRole('button', { name: 'Redefinir senha' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Senha alterada com sucesso')
    expect(screen.getByRole('link', { name: 'Ir para o login' })).toBeInTheDocument()
    expect((await servicos.auth.login('gabriela@exemplo.org', 'NovaSenha1')).usuario.id).toBe('u1')
  })

  it('token inválido ou vencido mostra o erro do backend (400)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/redefinir-senha?token=lixo')
    await screen.findByRole('form', { name: 'Redefinir a senha' })
    await preencherSenhas(usuario, 'NovaSenha1')
    await usuario.click(screen.getByRole('button', { name: 'Redefinir senha' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Link de redefinição de senha inválido ou expirado.')
  })
})

describe('Primeiro acesso', () => {
  beforeEach(async () => {
    // O mock guarda o usuário com `ultimoLoginEm` preenchido; aqui ele volta a ser "recém-criado".
    const { tabelas } = await import('../../api/mock/crud')
    tabelas.usuarios.find((u) => u.id === 'u1').ultimoLoginEm = null
    gravarSessao({ token: 'mock-token-u1', usuario: PRIMEIRO_ACESSO })
  })

  it('quem nunca acessou é levado do sistema para /primeiro-acesso, e depois de definir a senha volta à tela pedida', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await screen.findByRole('form', { name: 'Primeiro acesso' })
    expect(localAtual()).toBe('/primeiro-acesso')
    expect(screen.queryByText('Painel de teste')).not.toBeInTheDocument()

    await preencherSenhas(usuario, 'MinhaSenha1')
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }))
    expect(await screen.findByText('Painel de teste')).toBeInTheDocument()
    expect(localAtual()).toBe('/dashboard')
    expect(lerSessao().usuario.ultimoLoginEm).toBeTruthy()
  })

  it('a nova senha é a que vale no próximo login', async () => {
    const { usuario } = renderizarNaRota(rotas, '/primeiro-acesso')
    await screen.findByRole('form', { name: 'Primeiro acesso' })
    await preencherSenhas(usuario, 'MinhaSenha1')
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }))
    await waitFor(() => expect(localAtual()).toBe('/dashboard'))
    expect((await servicos.auth.login('gabriela@exemplo.org', 'MinhaSenha1')).usuario.id).toBe('u1')
  })

  it('senha fraca é recusada na tela, com o que falta', async () => {
    const { usuario } = renderizarNaRota(rotas, '/primeiro-acesso')
    await screen.findByRole('form', { name: 'Primeiro acesso' })
    await preencherSenhas(usuario, 'semnumero')
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }))
    const alerta = await screen.findByRole('alert')
    expect(within(alerta.closest('form')).getByRole('alert')).toHaveTextContent(/maiúscula/)
    expect(localAtual()).toBe('/primeiro-acesso')
  })
})

describe('Sessão guardada', () => {
  it('token que o backend não reconhece derruba a sessão ao abrir o app e leva ao login', async () => {
    gravarSessao({
      token: 'token-vencido',
      usuario: { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' },
    })
    renderizarNaRota(rotas, '/dashboard')
    await waitFor(() => expect(localAtual()).toBe('/login'))
    expect(lerSessao()).toBeNull()
  })

  it('usuário desativado depois de entrar perde a sessão na revalidação (403)', async () => {
    const { tabelas } = await import('../../api/mock/crud')
    tabelas.usuarios.find((u) => u.id === 'u1').status = 'INATIVO'
    renderizarNaRota(rotas, '/dashboard')
    await waitFor(() => expect(localAtual()).toBe('/login'))
    expect(lerSessao()).toBeNull()
  })
})
