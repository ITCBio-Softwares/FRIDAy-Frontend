import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import MenuUsuario from '../../components/MenuUsuario'
import { ICONES } from '../../components/icones'
import { servicos } from '../../api/servicos'
import { gravarSessao } from '../../api/sessao'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

const rotas = [<Route key="m" path="/inicio" element={<MenuUsuario />} />, <Route key="l" path="/login" element={<p>Tela de login</p>} />]

// Simula quem já fez login (o AuthProvider lê a sessão do localStorage ao montar).
const logarComo = (usuario) => gravarSessao({ token: `mock-token-${usuario.id}`, usuario })
const GABRIELA = { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' }

async function abrirMenu(usuario) {
  await usuario.click(await screen.findByRole('button', { name: 'Menu do usuário' }))
  return screen.getByRole('group', { name: 'Menu do usuário' })
}

describe('menu do usuário (ícone ao lado do sino)', () => {
  it('é um botão que abre um menu com o tema, "Editar informações" e "Sair", e mostra nome e e-mail de quem está logado', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const botao = await screen.findByRole('button', { name: 'Menu do usuário' })
    expect(botao).toHaveAttribute('aria-expanded', 'false')
    const menu = await abrirMenu(usuario)
    expect(botao).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(menu)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['Tema: Claro', 'Editar informações', 'Sair'])
    expect(menu).toHaveTextContent('Gabriela Lima')
    expect(menu).toHaveTextContent('gabriela@exemplo.org')
  })

  it('fecha com Esc e com o clique fora', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    await abrirMenu(usuario)
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Menu do usuário' })).not.toBeInTheDocument()
    await abrirMenu(usuario)
    await usuario.click(document.body)
    expect(screen.queryByRole('group', { name: 'Menu do usuário' })).not.toBeInTheDocument()
  })

  it('"Sair" apaga a sessão e leva ao login', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const menu = await abrirMenu(usuario)
    await usuario.click(within(menu).getByRole('button', { name: 'Sair' }))
    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
    expect(localAtual()).toBe('/login')
    expect(localStorage.getItem('sigpro_sessao')).toBeNull()
  })

  it('o botão de tema alterna claro e escuro, troca o ícone (sol/lua) e lembra a escolha', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const menu = await abrirMenu(usuario)
    const botao = within(menu).getByRole('button', { name: 'Tema: Claro' })
    expect(botao.querySelector('img')).toHaveAttribute('src', ICONES.sol)
    await usuario.click(botao)
    expect(document.documentElement.dataset.tema).toBe('escuro')
    const escuro = within(menu).getByRole('button', { name: 'Tema: Escuro' })
    expect(escuro.querySelector('img')).toHaveAttribute('src', ICONES.lua)
    expect(localStorage.getItem('sigpro:tema')).toBe('escuro') // cópia local, para a tela de login
    expect(screen.getByRole('group', { name: 'Menu do usuário' })).toBeInTheDocument() // o menu continua aberto
    // quem manda é o Backend (PUT /usuarios/me/preferencias)
    await waitFor(async () => expect((await servicos.preferencias.obter()).tema).toBe('escuro'))
    await usuario.click(escuro)
    expect(document.documentElement.dataset.tema).toBe('claro')
    await waitFor(async () => expect((await servicos.preferencias.obter()).tema).toBe('claro'))
  })

  it('ao entrar, o tema vem da preferência guardada no Backend', async () => {
    logarComo(GABRIELA)
    await servicos.preferencias.atualizar('escuro')
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const menu = await abrirMenu(usuario)
    expect(await within(menu).findByRole('button', { name: 'Tema: Escuro' })).toBeInTheDocument()
    expect(document.documentElement.dataset.tema).toBe('escuro')
  })

  it('"Horas de sessão" começa em 9 e grava um novo valor ao apertar Enter', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const menu = await abrirMenu(usuario)
    const campo = within(menu).getByLabelText('Horas de sessão:')
    await waitFor(() => expect(campo).toHaveValue(9)) // vem de GET /configuracoes/sistema
    await usuario.clear(campo)
    await usuario.type(campo, '24{Enter}')
    expect(await screen.findByRole('status')).toHaveTextContent('Horas de sessão salvas')
    expect((await servicos.configuracoes.sistema()).tokenValidadeHoras).toBe(24) // gravado no Backend (PUT)
  })

  it('"Horas de sessão" recusa valor fora de 1 a 168 e não grava', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const menu = await abrirMenu(usuario)
    const campo = within(menu).getByLabelText('Horas de sessão:')
    await waitFor(() => expect(campo).toHaveValue(9))
    await usuario.clear(campo)
    await usuario.type(campo, '500{Enter}')
    expect(await within(menu).findByText(/O máximo é 168 horas/)).toBeInTheDocument()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect((await servicos.configuracoes.sistema()).tokenValidadeHoras).toBe(9) // nada foi gravado
  })

  it('sem sessão (abriu pela URL), o menu oferece o tema e "Entrar"', async () => {
    gravarSessao(null)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const menu = await abrirMenu(usuario)
    expect(
      within(menu)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['Tema: Claro', 'Entrar'])
    await usuario.click(within(menu).getByRole('button', { name: 'Entrar' }))
    expect(localAtual()).toBe('/login')
  })
})

describe('Editar informações', () => {
  async function abrirPerfil(usuario) {
    const menu = await abrirMenu(usuario)
    await usuario.click(within(menu).getByRole('button', { name: 'Editar informações' }))
    return screen.findByRole('dialog', { name: 'Editar informações' })
  }

  it('abre um formulário pequeno com nome e e-mail preenchidos e o campo de mudar a senha vazio', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(within(dialogo).getByLabelText('Nome')).toHaveValue('Gabriela Lima')
    expect(within(dialogo).getByLabelText('E-mail')).toHaveValue('gabriela@exemplo.org')
    const senha = within(dialogo).getByLabelText(/Mudar a senha/)
    expect(senha).toHaveValue('')
    expect(senha).toHaveAttribute('type', 'password')
  })

  it('salva nome e e-mail pela rota de usuários e atualiza a sessão sem pedir login de novo', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    const nome = within(dialogo).getByLabelText('Nome')
    await usuario.clear(nome)
    await usuario.type(nome, 'Gabriela L. Souza')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Informações atualizadas')
    expect(screen.queryByRole('dialog', { name: 'Editar informações' })).not.toBeInTheDocument()
    expect((await servicos.usuarios.listar()).find((u) => u.id === 'u1').nome).toBe('Gabriela L. Souza')
    expect(JSON.parse(localStorage.getItem('sigpro_sessao')).usuario.nome).toBe('Gabriela L. Souza')
  })

  it('senha em branco mantém a senha atual', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    await usuario.type(within(dialogo).getByLabelText('Nome'), ' Jr')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    await screen.findByRole('status')
    expect((await servicos.auth.login('gabriela@exemplo.org', 'SenhaForte1')).usuario.id).toBe('u1')
  })

  it('aplica a regra de senha do backend e diz o que falta', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    const senha = within(dialogo).getByLabelText(/Mudar a senha/)
    await usuario.type(senha, 'abc')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    const erro = await within(dialogo).findByText(/A senha precisa ter/)
    expect(erro).toHaveTextContent(/8\+ caracteres/)
    expect(erro).toHaveTextContent(/maiúscula/)
    expect(erro).toHaveTextContent(/número/)
    expect(erro).not.toHaveTextContent(/minúscula/) // "abc" já tem minúscula
    expect(senha).toHaveAttribute('aria-invalid', 'true')
    // nada foi gravado: a senha antiga continua valendo e o diálogo segue aberto
    expect((await servicos.auth.login('gabriela@exemplo.org', 'SenhaForte1')).usuario.id).toBe('u1')
    expect(screen.getByRole('dialog', { name: 'Editar informações' })).toBeInTheDocument()
  })

  it('com uma senha válida, troca: a nova entra e a antiga deixa de funcionar', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    await usuario.type(within(dialogo).getByLabelText(/Mudar a senha/), 'NovaSenha7')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    await screen.findByRole('status')
    expect((await servicos.auth.login('gabriela@exemplo.org', 'NovaSenha7')).usuario.id).toBe('u1')
    await expect(servicos.auth.login('gabriela@exemplo.org', 'SenhaForte1')).rejects.toMatchObject({ status: 401 })
  })

  it('valida nome e e-mail como o formulário de usuário', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    await usuario.clear(within(dialogo).getByLabelText('Nome'))
    await usuario.clear(within(dialogo).getByLabelText('E-mail'))
    await usuario.type(within(dialogo).getByLabelText('E-mail'), 'sem-arroba')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await within(dialogo).findByText('Campo obrigatório')).toBeInTheDocument()
    expect(within(dialogo).getByText('Informe um e-mail válido')).toBeInTheDocument()
  })

  it('e-mail já usado por outra pessoa: o erro do servidor aparece e nada muda', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    const dialogo = await abrirPerfil(usuario)
    const email = within(dialogo).getByLabelText('E-mail')
    await usuario.clear(email)
    await usuario.type(email, 'rafael@exemplo.org')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await within(dialogo).findByRole('alert')).toBeInTheDocument()
    expect((await servicos.usuarios.listar()).find((u) => u.id === 'u1').email).toBe('gabriela@exemplo.org')
  })

  it('Cancelar e Esc fecham sem gravar', async () => {
    logarComo(GABRIELA)
    const { usuario } = renderizarNaRota(rotas, '/inicio')
    let dialogo = await abrirPerfil(usuario)
    await usuario.type(within(dialogo).getByLabelText('Nome'), ' X')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog', { name: 'Editar informações' })).not.toBeInTheDocument()
    dialogo = await abrirPerfil(usuario)
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar informações' })).not.toBeInTheDocument())
    expect((await servicos.usuarios.listar()).find((u) => u.id === 'u1').nome).toBe('Gabriela Lima')
  })
})
