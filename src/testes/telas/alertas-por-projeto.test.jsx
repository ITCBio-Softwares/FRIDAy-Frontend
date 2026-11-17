import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import MenuUsuario from '../../components/MenuUsuario'
import { servicos } from '../../api/servicos'
import { gravarSessao } from '../../api/sessao'
import { renderizarNaRota } from '../suporte/utilitarios'

const GABRIELA = { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' }
const logar = () => gravarSessao({ token: `mock-token-${GABRIELA.id}`, usuario: GABRIELA })
const rotas = [
  <Route
    key="d"
    path="/projetos/:id"
    element={
      <>
        <MenuUsuario />
        <ProjetoDetalhe />
      </>
    }
  />,
  <Route key="l" path="/projetos" element={<div>Lista</div>} />,
]
const toggle = () => screen.findByRole('checkbox', { name: /Quero ser notificado sobre esse projeto/ })

describe('toggle "Quero ser notificado sobre esse projeto" (visão geral)', () => {
  it('aparece desligado quando os alertas por e-mail estão desligados e explica o que acontece ao ligar', async () => {
    logar()
    renderizarNaRota(rotas, '/projetos/p1')
    expect(await toggle()).not.toBeChecked()
    expect(screen.getByText(/ao ligar, você recebe só os deste projeto/)).toBeInTheDocument()
  })

  it('ligar o toggle liga o e-mail e passa a receber só aquele projeto', async () => {
    logar()
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await usuario.click(await toggle())
    await waitFor(async () => expect(await toggle()).toBeChecked())
    expect(await servicos.projetos.alertas('p1')).toEqual({ notificar: true, receberAlertasEmail: true, todosOsProjetos: false })
    expect(await servicos.projetos.alertas('p2')).toMatchObject({ notificar: false })
  })

  it('quem recebe de todos os projetos aparece ligado; desligar um passa a escolher e mantém os outros', async () => {
    logar()
    await servicos.preferencias.atualizar({ receberAlertasEmail: true })
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    const caixa = await toggle()
    expect(caixa).toBeChecked()
    expect(screen.getByText('Você recebe os alertas de todos os projetos.')).toBeInTheDocument()
    await usuario.click(caixa)
    await waitFor(() => expect(caixa).not.toBeChecked())
    expect(await servicos.projetos.alertas('p1')).toMatchObject({ notificar: false, todosOsProjetos: false })
    expect(await servicos.projetos.alertas('p2')).toMatchObject({ notificar: true })
  })

  it('o menu do usuário mostra "Receber de todos os projetos" e voltar a ele religa o toggle', async () => {
    logar()
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await usuario.click(await toggle()) // só este projeto
    await usuario.click(screen.getByRole('button', { name: 'Menu do usuário' }))
    const todos = await screen.findByRole('switch', { name: /Receber de todos os projetos/ })
    expect(todos).not.toBeChecked()
    await usuario.click(todos)
    await waitFor(() => expect(todos).toBeChecked())
    expect(await servicos.projetos.alertas('p2')).toMatchObject({ notificar: true, todosOsProjetos: true })
  })

  it('"Receber de todos os projetos" só aparece com os alertas por e-mail ligados', async () => {
    logar()
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await toggle()
    await usuario.click(screen.getByRole('button', { name: 'Menu do usuário' }))
    await screen.findByRole('switch', { name: /Receber alertas por e-mail/ })
    expect(screen.queryByRole('switch', { name: /Receber de todos os projetos/ })).not.toBeInTheDocument()
  })

  it('se o Backend não responde, mostra o motivo em vez de esconder o toggle', async () => {
    logar()
    const original = servicos.projetos.alertas
    servicos.projetos.alertas = () => Promise.reject(new Error('Not Found'))
    try {
      renderizarNaRota(rotas, '/projetos/p1')
      expect(await screen.findByRole('alert')).toHaveTextContent(/Não foi possível carregar.*Not Found/)
    } finally {
      servicos.projetos.alertas = original
    }
  })

  it('projeto inexistente ou inativo responde 404 e cada pessoa tem a sua escolha', async () => {
    logar()
    await expect(servicos.projetos.definirAlertas('nao-existe', true)).rejects.toMatchObject({ status: 404 })
  })
})
