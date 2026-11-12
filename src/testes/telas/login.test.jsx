import { beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Login from '../../pages/Login'
import { gravarSessao } from '../../api/sessao'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// Estas telas são as de quem ainda não entrou (o setup de testes começa com a Gabriela logada).
beforeEach(() => gravarSessao(null))

const rotas = [<Route key="l" path="/login" element={<Login />} />, <Route key="d" path="/dashboard" element={<p>Painel de teste</p>} />]

// Contas do mock de testes (usuarios de src/api/mock/fixtures.js): u1 e u2 ativos, u3 inativo.
const preencher = async (usuario, email, senha) => {
  await usuario.type(screen.getByLabelText('E-mail'), email)
  await usuario.type(screen.getByLabelText('Senha'), senha)
}

describe('Login', () => {
  it('é um formulário "Entrar" só com e-mail e senha, e os botões Entrar e Esqueci a senha', async () => {
    renderizarNaRota(rotas, '/login')
    const form = await screen.findByRole('form', { name: 'Entrar' })
    expect(within(form).getAllByRole('textbox')).toHaveLength(1) // só o e-mail; a senha não é "textbox"
    expect(within(form).getByLabelText('E-mail')).toHaveAttribute('type', 'email')
    expect(within(form).getByLabelText('Senha')).toHaveAttribute('type', 'password')
    expect(within(form).getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(within(form).getByRole('button', { name: 'Esqueci a senha' })).toBeInTheDocument()
  })

  it('com e-mail e senha certos, entra e vai para o dashboard', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'gabriela@exemplo.org', 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Painel de teste')).toBeInTheDocument()
    expect(localAtual()).toBe('/dashboard')
  })

  it('guarda a sessão (token e usuário, sem senha nem hash) para sobreviver ao F5', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'gabriela@exemplo.org', 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByText('Painel de teste')
    const sessao = JSON.parse(localStorage.getItem('friday_sessao'))
    expect(sessao.token).toBeTruthy()
    expect(sessao.usuario).toMatchObject({ id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org' })
    expect(JSON.stringify(sessao)).not.toMatch(/senha/i)
  })

  it('o e-mail não diferencia maiúsculas nem espaços nas pontas', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, '  GABRIELA@exemplo.org ', 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Painel de teste')).toBeInTheDocument()
  })

  it('outro usuário ativo também entra, com a própria senha', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'rafael@exemplo.org', 'SenhaForte2')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(localAtual()).toBe('/dashboard'))
    expect(JSON.parse(localStorage.getItem('friday_sessao')).usuario.id).toBe('u2')
  })

  it('senha errada: mostra o erro num alerta e continua no login, sem guardar sessão', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'gabriela@exemplo.org', 'SenhaErrada9')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
    expect(localAtual()).toBe('/login')
    expect(localStorage.getItem('friday_sessao')).toBeNull()
  })

  it('e-mail que não existe dá a mesma mensagem da senha errada (não revela se o e-mail existe)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'ninguem@exemplo.org', 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('usuário inativo com a senha certa é recusado (403) com mensagem própria', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'helena@exemplo.org', 'SenhaForte3')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/inativo/i)
    expect(localAtual()).toBe('/login')
  })

  it('o botão mostra "Entrando…" e fica desabilitado enquanto envia', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await preencher(usuario, 'gabriela@exemplo.org', 'SenhaForte1')
    const botao = screen.getByRole('button', { name: 'Entrar' })
    const clique = usuario.click(botao)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled())
    await clique
  })
})

describe('Mostrar a senha', () => {
  it('o olho no canto do campo alterna entre senha escondida e visível, e diz o estado', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    const campo = await screen.findByLabelText('Senha')
    await usuario.type(campo, 'SenhaForte1')
    expect(campo).toHaveAttribute('type', 'password')

    const mostrar = screen.getByRole('button', { name: 'Mostrar senha' })
    expect(mostrar).toHaveAttribute('aria-pressed', 'false')
    expect(mostrar).toHaveAttribute('type', 'button') // não envia o formulário
    await usuario.click(mostrar)
    expect(campo).toHaveAttribute('type', 'text')
    expect(campo).toHaveValue('SenhaForte1')
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute('aria-pressed', 'true')

    await usuario.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(campo).toHaveAttribute('type', 'password')
    expect(localAtual()).toBe('/login')
  })
})

describe('Esqueci a senha', () => {
  it('abre o pedido de link, com o e-mail já digitado no login', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await usuario.type(await screen.findByLabelText('E-mail'), 'gabriela@exemplo.org')
    await usuario.click(screen.getByRole('button', { name: 'Esqueci a senha' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Esqueci a senha' })
    expect(within(dialogo).getByLabelText('E-mail')).toHaveValue('gabriela@exemplo.org')
  })

  it('envia o e-mail e mostra a mensagem genérica do backend (a mesma exista a conta ou não)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await usuario.click(await screen.findByRole('button', { name: 'Esqueci a senha' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Esqueci a senha' })
    await usuario.type(within(dialogo).getByLabelText('E-mail'), 'ninguem@exemplo.org')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar link' }))
    expect(await within(dialogo).findByRole('status')).toHaveTextContent('Se este e-mail estiver cadastrado no sistema')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('fecha com Cancelar e com Esc', async () => {
    const { usuario } = renderizarNaRota(rotas, '/login')
    await usuario.click(await screen.findByRole('button', { name: 'Esqueci a senha' }))
    await usuario.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Esqueci a senha' }))
    await screen.findByRole('dialog')
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
