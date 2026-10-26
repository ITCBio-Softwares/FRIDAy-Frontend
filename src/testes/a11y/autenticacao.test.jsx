// Acessibilidade — LOGIN, MENU DO USUÁRIO E EDITAR INFORMAÇÕES.
//
// O login é a primeira tela que muita gente vê, e o menu do usuário e o formulário de perfil mexem em dados
// pessoais e senha, então valem uma checagem própria (as demais telas estão nos outros arquivos desta pasta):
//   - o login é um <form> com nome, campos com rótulo ligado (não só placeholder), tipos certos (e-mail e
//     senha, para o navegador e o gerenciador de senhas ajudarem) e erro num alerta que o leitor anuncia;
//   - o ícone do menu do usuário é um botão com nome, que diz se está aberto (aria-expanded) e fecha com Esc;
//   - o formulário de perfil é um diálogo modal com nome, foco que entra e Tab que não escapa, campos com
//     rótulo, erros ligados ao campo (aria-invalid) e botões com nome.
import { beforeEach, describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Login from '../../pages/Login'
import Topbar from '../../components/Topbar'
import { gravarSessao } from '../../api/sessao'
import { renderizarNaRota } from '../suporte/utilitarios'

const rotasLogin = [<Route key="l" path="/login" element={<Login />} />, <Route key="d" path="/dashboard" element={<p>Painel</p>} />]
const rotasTopo = [<Route key="t" path="/dashboard" element={<Topbar />} />]
const logarComoGabriela = () =>
  gravarSessao({
    token: 'mock-token-u1',
    usuario: { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' },
  })

describe('login', () => {
  beforeEach(() => gravarSessao(null))

  it('é um formulário com nome, campos rotulados, tipos certos e autocomplete', async () => {
    renderizarNaRota(rotasLogin, '/login')
    const form = await screen.findByRole('form', { name: 'Entrar' })
    const email = within(form).getByLabelText('E-mail')
    const senha = within(form).getByLabelText('Senha')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')
    expect(email).toBeRequired()
    expect(senha).toHaveAttribute('type', 'password')
    expect(senha).toHaveAttribute('autocomplete', 'current-password')
    expect(senha).toBeRequired()
  })

  it('todo botão e a imagem da logo têm nome ou texto alternativo', async () => {
    const { container } = renderizarNaRota(rotasLogin, '/login')
    const form = await screen.findByRole('form', { name: 'Entrar' })
    for (const b of within(form).getAllByRole('button')) expect(b).toHaveAccessibleName()
    for (const img of container.querySelectorAll('img')) expect(img).toHaveAttribute('alt')
  })

  it('o erro de login aparece num alerta (role=alert), que o leitor de tela anuncia sozinho', async () => {
    const { usuario } = renderizarNaRota(rotasLogin, '/login')
    await usuario.type(await screen.findByLabelText('E-mail'), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText('Senha'), 'SenhaErrada9')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('o pedido de "Esqueci a senha" é um diálogo modal com nome, campo rotulado e o foco entra nele', async () => {
    const { usuario } = renderizarNaRota(rotasLogin, '/login')
    await usuario.click(await screen.findByRole('button', { name: 'Esqueci a senha' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Esqueci a senha' })
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(within(dialogo).getByLabelText('E-mail')).toHaveAttribute('type', 'email')
    for (const b of within(dialogo).getAllByRole('button')) expect(b).toHaveAccessibleName()
    expect(dialogo).toContainElement(document.activeElement)
  })
})

describe('menu do usuário na barra superior', () => {
  it('fica ao lado do sino de alertas, e o botão diz se o menu está aberto', async () => {
    logarComoGabriela()
    const { usuario } = renderizarNaRota(rotasTopo, '/dashboard')
    const sino = await screen.findByRole('button', { name: 'Alertas' })
    const menu = screen.getByRole('button', { name: 'Menu do usuário' })
    expect(sino.parentElement).toBe(menu.parentElement.parentElement)
    expect(menu).toHaveAttribute('aria-haspopup', 'true')
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    await usuario.keyboard('{Escape}')
    expect(menu).toHaveAttribute('aria-expanded', 'false')
  })

  it('o ícone é decorativo (aria-hidden): o nome vem do aria-label do botão', async () => {
    logarComoGabriela()
    renderizarNaRota(rotasTopo, '/dashboard')
    const menu = await screen.findByRole('button', { name: 'Menu do usuário' })
    expect(menu.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('formulário Editar informações', () => {
  async function abrir() {
    logarComoGabriela()
    const resultado = renderizarNaRota(rotasTopo, '/dashboard')
    await resultado.usuario.click(await screen.findByRole('button', { name: 'Menu do usuário' }))
    await resultado.usuario.click(screen.getByRole('button', { name: 'Editar informações' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar informações' })
    return { ...resultado, dialogo }
  }

  it('é um diálogo modal com nome, e o foco entra nele', async () => {
    const { dialogo } = await abrir()
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(dialogo).toContainElement(document.activeElement)
  })

  it('todo campo e botão tem nome acessível, e a senha é do tipo password com autocomplete new-password', async () => {
    const { dialogo } = await abrir()
    for (const c of dialogo.querySelectorAll('input, button')) expect(c).toHaveAccessibleName()
    const senha = within(dialogo).getByLabelText(/Mudar a senha/)
    expect(senha).toHaveAttribute('type', 'password')
    expect(senha).toHaveAttribute('autocomplete', 'new-password')
  })

  it('o Tab fica preso dentro do diálogo', async () => {
    const { usuario, dialogo } = await abrir()
    for (let i = 0; i < 8; i++) {
      await usuario.tab()
      expect(dialogo, `Tab ${i + 1}`).toContainElement(document.activeElement)
    }
  })

  it('campo inválido é marcado com aria-invalid', async () => {
    const { usuario, dialogo } = await abrir()
    await usuario.type(within(dialogo).getByLabelText(/Mudar a senha/), 'abc')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await within(dialogo).findByText(/A senha precisa ter/)).toBeInTheDocument()
    expect(within(dialogo).getByLabelText(/Mudar a senha/)).toHaveAttribute('aria-invalid', 'true')
    expect(within(dialogo).getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'false')
  })
})
