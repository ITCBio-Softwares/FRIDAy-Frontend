import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Dashboard from './Dashboard'
import { servicos } from '../api/servicos'
import { localAtual, renderizarNaRota } from '../testes/utilitarios'

const rotas = [<Route key="d" path="/dashboard" element={<Dashboard />} />]
const cartaoProjetos = () => screen.getByRole('heading', { name: 'Projetos' }).closest('section')
const abas = () => screen.getAllByRole('button', { pressed: undefined }).filter((b) => b.hasAttribute('aria-pressed'))

describe('Dashboard: abas de escopo vindas do banco', () => {
  it('mostra "Todos" e uma aba por escopo cadastrado', async () => {
    renderizarNaRota(rotas, '/dashboard')
    await screen.findByRole('button', { name: 'UFPE' })
    expect(abas().map((b) => b.textContent)).toEqual(['Todos', 'UFPE', 'INTERNO ITCBIO'])
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('trocar de aba filtra a prévia de projetos pelo escopo', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await waitFor(() => expect(within(cartaoProjetos()).getByText('PROJ-03')).toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-01')).toBeInTheDocument()

    await usuario.click(await screen.findByRole('button', { name: 'UFPE' }))
    await waitFor(() => expect(within(cartaoProjetos()).queryByText('PROJ-03')).not.toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-01')).toBeInTheDocument()
    expect(within(cartaoProjetos()).getByText('PROJ-02')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'UFPE' })).toHaveAttribute('aria-pressed', 'true')

    await usuario.click(screen.getByRole('button', { name: 'INTERNO ITCBIO' }))
    await waitFor(() => expect(within(cartaoProjetos()).queryByText('PROJ-01')).not.toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-03')).toBeInTheDocument()
  })

  it('os números vêm do servidor por escopo', async () => {
    expect((await servicos.dashboard()).totalOrcado).toBe(2450000)
    expect((await servicos.dashboard('s1')).totalOrcado).toBe(2000000)
    expect((await servicos.dashboard('s2')).totalOrcado).toBe(450000)
  })

  it('o gráfico de orçamento por financiador tem legenda com nome e valor', async () => {
    renderizarNaRota(rotas, '/dashboard')
    const legenda = await screen.findByRole('list', { name: 'Legenda: orçamento por financiador' })
    const itens = within(legenda).getAllByRole('listitem')
    expect(itens.length).toBeGreaterThan(0)
    expect(itens[0]).toHaveTextContent(/R\$/)
  })

  it('há atalhos para criar um escopo e editar o da aba', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await screen.findByRole('button', { name: 'UFPE' })
    expect(screen.queryByRole('button', { name: /Editar o escopo/ })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'UFPE' }))
    await usuario.click(screen.getByRole('button', { name: 'Editar o escopo UFPE' }))
    expect(localAtual()).toBe('/escopos/s1/editar')
  })

  it('o botão + abre o cadastro de novo escopo', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await usuario.click(await screen.findByRole('button', { name: 'Novo escopo' }))
    expect(localAtual()).toBe('/escopos/novo')
  })

  it('sem escopos cadastrados não há abas e a prévia mostra todos os projetos', async () => {
    for (const e of await servicos.escopos.listar()) await servicos.escopos.remover(e.id)
    renderizarNaRota(rotas, '/dashboard')
    await waitFor(() => expect(within(cartaoProjetos()).getByText('PROJ-03')).toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-01')).toBeInTheDocument()
    expect(abas()).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Novo escopo' })).toBeInTheDocument()
  })

  it('mostra os alertas com a criticidade', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(await screen.findByText('PROJ-03: limiar crítico de orçamento')).toBeInTheDocument()
  })
})
