import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import MenuUsuario from '../../components/MenuUsuario'
import { servicos } from '../../api/servicos'
import { gravarSessao } from '../../api/sessao'
import { renderizarNaRota } from '../suporte/utilitarios'

const destinos = [<Route key="u" path="/usuarios" element={<p>Tela de usuários</p>} />]
const rotasMenu = [<Route key="m" path="/inicio" element={<MenuUsuario />} />]
const GABRIELA = { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' }
const logar = () => gravarSessao({ token: `mock-token-${GABRIELA.id}`, usuario: GABRIELA })

describe('alertas por e-mail: cadastro de usuário', () => {
  it('o formulário de criação tem a opção, desligada por padrão, e a envia ao criar', async () => {
    const { usuario } = renderizarNaRota(destinos, '/usuarios/novo')
    const opcao = screen.getByRole('checkbox', { name: /Receber alertas por e-mail/ })
    expect(opcao).not.toBeChecked()
    await usuario.type(screen.getByRole('textbox', { name: /Nome/ }), 'Pessoa Alertada')
    await usuario.type(screen.getByRole('textbox', { name: /E-mail/ }), 'alertada@exemplo.org')
    await usuario.type(screen.getByLabelText(/Senha/), 'SenhaForte1')
    await usuario.click(opcao)
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Tela de usuários')
    const criado = (await servicos.usuarios.listar()).find((u) => u.email === 'alertada@exemplo.org')
    expect(criado.receberAlertasEmail).toBe(true)
  })

  it('sem marcar, o usuário nasce sem receber alertas', async () => {
    const criado = await servicos.usuarios.criar({ nome: 'Sem Alerta', email: 'semalerta@exemplo.org', senha: 'SenhaForte1' })
    expect(criado.receberAlertasEmail).toBe(false)
  })

  it('na edição a opção não aparece, e o PUT do cadastro não altera o recebimento de ninguém', async () => {
    const criado = await servicos.usuarios.criar({
      nome: 'Edição',
      email: 'edicao@exemplo.org',
      senha: 'SenhaForte1',
      receberAlertasEmail: true,
    })
    renderizarNaRota(destinos, `/usuarios/${criado.id}/editar`)
    await screen.findByRole('textbox', { name: /Nome/ })
    expect(screen.queryByRole('checkbox', { name: /Receber alertas por e-mail/ })).not.toBeInTheDocument()
    const depois = await servicos.usuarios.atualizar(criado.id, { receberAlertasEmail: false })
    expect(depois.receberAlertasEmail).toBe(true)
  })
})

describe('alertas: menu do usuário (canais)', () => {
  const abrir = async (usuario) => {
    await usuario.click(await screen.findByRole('button', { name: 'Menu do usuário' }))
    return {
      email: await screen.findByRole('switch', { name: /Por e-mail/ }),
      sistema: await screen.findByRole('switch', { name: /No sistema/ }),
    }
  }

  it('mostra o e-mail do login; começa só com o sistema ligado e a própria pessoa liga e desliga cada canal', async () => {
    logar()
    const { usuario } = renderizarNaRota(rotasMenu, '/inicio')
    const { email, sistema } = await abrir(usuario)
    expect(email).not.toBeChecked()
    expect(sistema).toBeChecked()
    expect(
      within(screen.getByRole('group', { name: 'Menu do usuário' })).getByText('gabriela@exemplo.org', { selector: 'span' })
    ).toBeInTheDocument()
    expect(screen.queryByText(/Enviados para/)).not.toBeInTheDocument()

    await usuario.click(email) // e-mail e sistema
    await waitFor(() => expect(email).toBeChecked())
    expect(sistema).toBeChecked()
    await usuario.click(sistema) // só e-mail
    await waitFor(() => expect(sistema).not.toBeChecked())
    expect(await servicos.preferencias.obter()).toMatchObject({ receberAlertasEmail: true, receberAlertasSistema: false })
    await usuario.click(email) // nenhum
    await waitFor(() => expect(email).not.toBeChecked())
    expect(await servicos.preferencias.obter()).toMatchObject({ receberAlertasEmail: false, receberAlertasSistema: false })
    expect(screen.queryByRole('switch', { name: /Receber de todos os projetos/ })).not.toBeInTheDocument()
  })

  it('desligar o canal sistema esvazia a lista de alertas; religar traz de volta', async () => {
    logar()
    const antes = await servicos.notificacoes.listar()
    expect(antes.length).toBeGreaterThan(0)
    await servicos.preferencias.atualizar({ receberAlertasSistema: false })
    expect(await servicos.notificacoes.listar()).toEqual([])
    expect(await servicos.notificacoes.listarEntregues()).toEqual([])
    await servicos.preferencias.atualizar({ receberAlertasSistema: true })
    expect((await servicos.notificacoes.listar()).length).toBe(antes.length)
  })

  it('ligar os alertas não muda o tema', async () => {
    logar()
    await servicos.preferencias.atualizar('escuro')
    await servicos.preferencias.atualizar({ receberAlertasEmail: true })
    expect(await servicos.preferencias.obter()).toMatchObject({ tema: 'escuro', receberAlertasEmail: true, receberAlertasSistema: true })
  })
})
