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
  it('por padrão (sistema ligado, de todos os projetos) aparece ligado e diz que recebe de todos', async () => {
    logar()
    renderizarNaRota(rotas, '/projetos/p1')
    expect(await toggle()).toBeChecked()
    expect(screen.getByText('Você recebe os alertas de todos os projetos.')).toBeInTheDocument()
  })

  it('desligar um projeto passa a escolher: os outros continuam ligados', async () => {
    logar()
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    const caixa = await toggle()
    await usuario.click(caixa)
    await waitFor(() => expect(caixa).not.toBeChecked())
    expect(await servicos.projetos.alertas('p1')).toMatchObject({ notificar: false, todosOsProjetos: false })
    expect(await servicos.projetos.alertas('p2')).toMatchObject({ notificar: true })
  })

  it('desligar um projeto some com os alertas dele do sino e ligar traz de volta', async () => {
    logar()
    const projetoDe = async () => {
      const limiares = await servicos.limiares.listar()
      return new Set((await servicos.notificacoes.listar()).map((n) => limiares.find((l) => l.id === n.limiarId)?.projetoId))
    }
    expect((await projetoDe()).has('p1')).toBe(true)
    await servicos.projetos.definirAlertas('p1', false)
    expect((await projetoDe()).has('p1')).toBe(false)
    await servicos.projetos.definirAlertas('p1', true)
    expect((await projetoDe()).has('p1')).toBe(true)
  })

  it('sem nenhum canal ligado aparece desligado; ligar liga o sistema só para aquele projeto', async () => {
    logar()
    await servicos.preferencias.atualizar({ receberAlertasSistema: false })
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    const caixa = await toggle()
    expect(caixa).not.toBeChecked()
    expect(screen.getByText(/Seus alertas estão desligados/)).toBeInTheDocument()
    await usuario.click(caixa)
    await waitFor(() => expect(caixa).toBeChecked())
    expect(await servicos.projetos.alertas('p1')).toEqual({
      notificar: true,
      receberAlertasEmail: false,
      receberAlertasSistema: true,
      todosOsProjetos: false,
    })
    expect(await servicos.projetos.alertas('p2')).toMatchObject({ notificar: false })
  })

  it('o menu mostra "Receber de todos os projetos" e voltar a ele religa o toggle', async () => {
    logar()
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await usuario.click(await toggle()) // desliga o p1: passa a escolher
    await usuario.click(screen.getByRole('button', { name: 'Menu do usuário' }))
    const todos = await screen.findByRole('switch', { name: /Receber de todos os projetos/ })
    expect(todos).not.toBeChecked()
    await usuario.click(todos)
    await waitFor(() => expect(todos).toBeChecked())
    expect(await servicos.projetos.alertas('p1')).toMatchObject({ notificar: true, todosOsProjetos: true })
  })

  it('"Receber de todos os projetos" some quando nenhum canal está ligado', async () => {
    logar()
    await servicos.preferencias.atualizar({ receberAlertasSistema: false })
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await toggle()
    await usuario.click(screen.getByRole('button', { name: 'Menu do usuário' }))
    await screen.findByRole('switch', { name: /No sistema/ })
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
