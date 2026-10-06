import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Dashboard from './Dashboard'
import { renderizarNaRota } from '../testes/utilitarios'

const rotas = [<Route key="d" path="/dashboard" element={<Dashboard />} />]
const cartaoProjetos = () => screen.getByRole('heading', { name: 'Projetos' }).closest('section')
const secaoDoGrafico = (titulo) => screen.getByText(titulo).closest('section')
const abas = () => screen.getAllByRole('button', { pressed: undefined }).filter((b) => b.hasAttribute('aria-pressed'))

describe('Dashboard: abas por instituição executora', () => {
  it('mostra "Todos", ITCBIO e UFPE (fixas, vindas do enum do backend)', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(abas().map((b) => b.textContent)).toEqual(['Todos', 'ITCBIO', 'UFPE'])
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('trocar de aba filtra a prévia de projetos pela instituição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await waitFor(() => expect(within(cartaoProjetos()).getByText('PROJ-03')).toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-01')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'UFPE' }))
    await waitFor(() => expect(within(cartaoProjetos()).queryByText('PROJ-03')).not.toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-01')).toBeInTheDocument()
    expect(within(cartaoProjetos()).getByText('PROJ-02')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'UFPE' })).toHaveAttribute('aria-pressed', 'true')

    await usuario.click(screen.getByRole('button', { name: 'ITCBIO' }))
    await waitFor(() => expect(within(cartaoProjetos()).queryByText('PROJ-01')).not.toBeInTheDocument())
    expect(within(cartaoProjetos()).getByText('PROJ-03')).toBeInTheDocument()
  })

  it('Orçado vs. Executado mostra o gráfico (um grupo de barras por projeto), não o aviso de vazio', async () => {
    renderizarNaRota(rotas, '/dashboard')
    await waitFor(() => expect(within(cartaoProjetos()).getByText('PROJ-03')).toBeInTheDocument())
    await waitFor(() => expect(within(secaoDoGrafico('Orçado vs. Executado')).queryByText(/Sem dados suficientes/)).not.toBeInTheDocument())
  })

  it('os números da aba são calculados só com os projetos da instituição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    const valorDe = (rotulo) => screen.getByText(rotulo).previousElementSibling
    // geral: orçado 2.450.000 - executado 150.500 (gasto anterior 12.000 + deduções 48.500 e 90.000)
    await waitFor(() => expect(valorDe('Saldo global')).toHaveTextContent(/2\.299\.500/))
    expect(valorDe('Total executado')).toHaveTextContent(/150\.500/)
    await usuario.click(screen.getByRole('button', { name: 'ITCBIO' }))
    await waitFor(() => expect(valorDe('Saldo global')).toHaveTextContent(/450\.000/))
    expect(valorDe('Total executado')).toHaveTextContent(/0,00/)
  })

  it('o gráfico de orçamento por financiador tem legenda com nome e valor', async () => {
    renderizarNaRota(rotas, '/dashboard')
    const legenda = await screen.findByRole('list', { name: 'Legenda: orçamento por financiador' })
    const itens = within(legenda).getAllByRole('listitem')
    expect(itens.length).toBeGreaterThan(0)
    expect(itens[0]).toHaveTextContent(/R\$/)
  })

  it('as instituições são fixas: não há botão para criar nem para editar abas', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(screen.queryByRole('button', { name: /Novo escopo|Nova instituição/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Editar o escopo/ })).not.toBeInTheDocument()
  })
  it('as prévias de projetos e de alertas rolam dentro do cartão e mostram todos os itens', async () => {
    renderizarNaRota(rotas, '/dashboard')
    const projetos = await screen.findByRole('region', { name: 'Prévia dos projetos' })
    const alertas = await screen.findByRole('region', { name: 'Prévia dos alertas' })
    for (const area of [projetos, alertas]) {
      expect(area).toHaveClass('overflow-y-auto')
      expect(area).toHaveClass('max-h-[250px]')
    }
    expect(within(alertas).getAllByText(/^(Crítico|Atenção|Aviso)/i).length).toBe(4) // os 4 alertas de exemplo, sem corte em 3
  })

  it('mostra os alertas com a criticidade', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(await screen.findByText('PROJ-03: limiar crítico de orçamento')).toBeInTheDocument()
  })

  it('Evolução Financeira mostra as deduções por mês, empilhadas por natureza, com um convite a clicar', async () => {
    renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Evolução Financeira')
    const secao = secaoDoGrafico('Evolução Financeira')
    // d1 (10/06/2025) e d2 (15/07/2025) são da mesma natureza (Insumos Laboratoriais) em meses diferentes
    expect(within(secao).getByText('Insumos Laboratoriais')).toBeInTheDocument()
    expect(within(secao).getByText('Clique num mês para ver as deduções daquele período.')).toBeInTheDocument()
  })

  it('o gráfico de barras empilhadas mostra uma cor por natureza da despesa e filtra por instituição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Projetos x Natureza das Rubricas')
    const secao = () => secaoDoGrafico('Projetos x Natureza das Rubricas')
    // "Todos": PROJ-01 (Equipamento, Insumos Laboratoriais, Análises), PROJ-02 (Insumos, Diárias), PROJ-03 (Insumos)
    for (const rotulo of ['Equipamento', 'Insumos Laboratoriais', 'Análises', 'Diárias']) {
      expect(within(secao()).getByText(rotulo)).toBeInTheDocument()
    }

    // ITCBIO só tem o PROJ-03 (rubrica de Insumos Laboratoriais): some Equipamento, Análises e Diárias da legenda
    await usuario.click(screen.getByRole('button', { name: 'ITCBIO' }))
    await waitFor(() => expect(within(secao()).queryByText('Equipamento')).not.toBeInTheDocument())
    expect(within(secao()).queryByText('Análises')).not.toBeInTheDocument()
    expect(within(secao()).queryByText('Diárias')).not.toBeInTheDocument()
    expect(within(secao()).getByText('Insumos Laboratoriais')).toBeInTheDocument()
  })
})
