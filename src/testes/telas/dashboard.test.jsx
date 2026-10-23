import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Dashboard from '../../pages/dashboard/Dashboard'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

const rotas = [
  <Route key="d" path="/dashboard" element={<Dashboard />} />,
  <Route key="f" path="/financiadores" element={<div>Tela de financiadores</div>} />,
]
const secaoDoGrafico = (titulo) => screen.getByText(titulo).closest('section')
const abas = () => screen.getAllByRole('button', { pressed: undefined }).filter((b) => b.hasAttribute('aria-pressed'))

describe('Dashboard: abas por instituição executora', () => {
  it('mostra "Todos", ITCBIO e UFPE (fixas, vindas do enum do backend)', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(abas().map((b) => b.textContent)).toEqual(['Todos', 'ITCBIO', 'UFPE'])
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('os números da aba são calculados só com os projetos da instituição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    const valorDe = (rotulo) => screen.getByText(rotulo).previousElementSibling
    // Inclui os 5 projetos do seed_financeiro_mock (ver src/api/mock/fixtures.js): geral orçado
    // 6.900.000 - executado 2.133.000; ITCBIO (PROJ-03 + EXEMPLO-3ETAPAS + CARCINI-POLOS +
    // TESTE-ARREDONDAMENTO) orçado 3.750.000 - executado 1.473.250.
    await waitFor(() => expect(valorDe('Saldo global')).toHaveTextContent(/4\.767\.000/))
    expect(valorDe('Total executado')).toHaveTextContent(/2\.133\.000/)
    await usuario.click(screen.getByRole('button', { name: 'ITCBIO' }))
    await waitFor(() => expect(valorDe('Saldo global')).toHaveTextContent(/2\.276\.750/))
    expect(valorDe('Total executado')).toHaveTextContent(/1\.473\.250/)
  })

  it('Saldo Restante por Projeto mostra o gráfico (um saldo por projeto), não o aviso de vazio', async () => {
    renderizarNaRota(rotas, '/dashboard')
    await waitFor(() =>
      expect(within(secaoDoGrafico('Saldo Restante por Projeto')).queryByText(/Sem dados suficientes/)).not.toBeInTheDocument()
    )
  })

  it('Saldo Restante por Projeto: o toggle de categoria filtra as barras sem sumir com o gráfico', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    const secao = () => secaoDoGrafico('Saldo Restante por Projeto')
    await waitFor(() => expect(within(secao()).queryByText(/Sem dados suficientes/)).not.toBeInTheDocument())

    const seletor = within(secao()).getByRole('combobox', { name: 'Categoria do gráfico Saldo Restante por Projeto' })
    expect(seletor).toHaveValue('')
    await usuario.selectOptions(seletor, 'Material de Consumo')
    await waitFor(() => expect(within(secao()).queryByText(/Sem dados suficientes/)).not.toBeInTheDocument())

    await usuario.selectOptions(seletor, 'Todas as categorias')
    await waitFor(() => expect(within(secao()).queryByText(/Sem dados suficientes/)).not.toBeInTheDocument())
  })

  it('Saldo Restante por Projeto: uma categoria sem nenhuma rubrica no recorte mostra "sem dados", não o saldo geral', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    const secao = () => secaoDoGrafico('Saldo Restante por Projeto')
    await waitFor(() => expect(within(secao()).queryByText(/Sem dados suficientes/)).not.toBeInTheDocument())

    // Nenhuma rubrica das fixtures é "Outros": a categoria nem aparece em saldoPorCategoria (api/dashboard.js
    // só inclui categorias com ao menos uma rubrica) — escolher "Outros" não pode cair pro saldo geral.
    const seletor = within(secao()).getByRole('combobox', { name: 'Categoria do gráfico Saldo Restante por Projeto' })
    await usuario.selectOptions(seletor, 'Outros')
    await waitFor(() => expect(within(secao()).getByText(/Sem dados suficientes/)).toBeInTheDocument())
  })

  it('o gráfico de orçamento por financiador tem legenda só com o nome (o valor fica no hover)', async () => {
    renderizarNaRota(rotas, '/dashboard')
    const legenda = await screen.findByRole('list', { name: 'Legenda: orçamento por financiador' })
    const itens = within(legenda).getAllByRole('listitem')
    expect(itens.length).toBeGreaterThan(0)
    expect(itens[0]).not.toHaveTextContent(/R\$/)
  })

  it('clicar num financiador do gráfico (fatia ou legenda) abre Financiadores já filtrado pelo nome dele', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    const legenda = await screen.findByRole('list', { name: 'Legenda: orçamento por financiador' })
    // f1 (BNB) é financiador de p1: aparece na legenda como sigla, igual ao rótulo calculado em api/dashboard.js.
    await usuario.click(within(legenda).getByRole('button', { name: 'BNB' }))
    await waitFor(() => expect(localAtual()).toBe('/financiadores?q=BNB'))
  })

  it('"Sem financiador" no gráfico não é clicável (não existe de verdade em Financiadores)', async () => {
    // Projeto sem financiador: só assim o balde "Sem financiador" (api/dashboard.js) aparece no recorte.
    await servicos.projetos.criar({ nome: 'Projeto órfão', instituicao: 'UFPE', valorOrcado: 1000 })
    renderizarNaRota(rotas, '/dashboard')
    const legenda = await screen.findByRole('list', { name: 'Legenda: orçamento por financiador' })
    await waitFor(() => expect(within(legenda).getByText('Sem financiador')).toBeInTheDocument())
    expect(within(legenda).queryByRole('button', { name: 'Sem financiador' })).not.toBeInTheDocument()
    // Os financiadores de verdade continuam clicáveis normalmente.
    expect(within(legenda).getByRole('button', { name: 'BNB' })).toBeInTheDocument()
  })

  it('as instituições são fixas: não há botão para criar nem para editar abas', async () => {
    renderizarNaRota(rotas, '/dashboard')
    expect(screen.queryByRole('button', { name: /Novo escopo|Nova instituição/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Editar o escopo/ })).not.toBeInTheDocument()
  })
  it('Deduções ocorridas por mês mostra uma linha por categoria, com um convite a clicar', async () => {
    renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Deduções ocorridas por mês')
    const secao = () => secaoDoGrafico('Deduções ocorridas por mês')
    await waitFor(() => expect(within(secao()).queryByText(/Sem deduções suficientes/)).not.toBeInTheDocument())
    // d1 (10/06/2025) e d2 (15/07/2025) são da mesma categoria (Material de Consumo) em meses diferentes
    expect(within(secao()).getByText('Material de Consumo')).toBeInTheDocument()
    expect(
      within(secao()).getByText(
        'Passe o mouse num ponto da linha para ver a quebra por natureza; clique em qualquer lugar do mês para ver as deduções daquele período.'
      )
    ).toBeInTheDocument()
  })

  it('Deduções ocorridas por mês: o toggle troca entre a visão geral e um projeto específico', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Deduções ocorridas por mês')
    const secao = () => secaoDoGrafico('Deduções ocorridas por mês')
    const seletor = within(secao()).getByRole('combobox', { name: 'Projeto do gráfico Deduções ocorridas por mês' })
    expect(seletor).toHaveValue('')
    await waitFor(() => expect(within(seletor).getAllByRole('option').length).toBeGreaterThan(1))

    // PROJ-01 (p1) só tem a dedução d1 (Material de Consumo); PROJ-02 (p2) só tem d2 (Material de Consumo também,
    // mas em outro mês) — a visão geral tem as duas, mas o projeto isolado só mostra a categoria dele.
    await usuario.selectOptions(seletor, 'p1')
    expect(within(secao()).getByText('Material de Consumo')).toBeInTheDocument()
  })

  // Com os projetos do seed_financeiro_mock, as 5 naturezas aparecem nas duas instituições (EXEMPLO-3ETAPAS
  // e SOLAR-EPESA têm as mesmas naturezas que PROJ-01): a filtragem por instituição não isola mais naturezas
  // exclusivas, então verifica pelos projetos mostrados no filtro (ver rubricasPorNatureza em
  // src/api/dashboard.js, que só inclui projetos do recorte da instituição atual).
  it('o gráfico de barras empilhadas mostra uma cor por natureza da despesa e filtra por instituição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Natureza das Rubricas de cada Projeto')
    const secao = () => secaoDoGrafico('Natureza das Rubricas de cada Projeto')
    for (const rotulo of ['Equipamento', 'Insumos Laboratoriais', 'Análises', 'Diárias']) {
      await waitFor(() => expect(within(secao()).getByText(rotulo)).toBeInTheDocument())
    }

    await usuario.click(screen.getByRole('button', { name: 'ITCBIO' }))
    await waitFor(() => within(secao()).findByRole('button', { name: 'Filtrar projetos' }))
    await usuario.click(within(secao()).getByRole('button', { name: 'Filtrar projetos' }))
    await waitFor(() => expect(within(secao()).getByRole('checkbox', { name: 'PROJ-03' })).toBeInTheDocument())
    expect(within(secao()).getByRole('checkbox', { name: 'EXEMPLO-3ETAPAS' })).toBeInTheDocument()
    expect(within(secao()).getByRole('checkbox', { name: 'CARCINI-POLOS' })).toBeInTheDocument()
    expect(within(secao()).getByRole('checkbox', { name: 'TESTE-ARREDONDAMENTO' })).toBeInTheDocument()
    expect(within(secao()).queryByRole('checkbox', { name: 'PROJ-01' })).not.toBeInTheDocument()
    expect(within(secao()).queryByRole('checkbox', { name: 'PROJ-02' })).not.toBeInTheDocument()
    expect(within(secao()).queryByRole('checkbox', { name: 'SOLAR-EPESA' })).not.toBeInTheDocument()
  })

  it('Natureza das Rubricas: o filtro de projetos (pop-up pelo ícone) marca/desmarca e "Marcar todos" volta a mostrar tudo', async () => {
    const { usuario } = renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Natureza das Rubricas de cada Projeto')
    const secao = () => secaoDoGrafico('Natureza das Rubricas de cada Projeto')
    await within(secao()).findByRole('button', { name: 'Filtrar projetos' }) // espera os dados carregarem
    const botaoFiltro = () => within(secao()).getByRole('button', { name: 'Filtrar projetos' })

    expect(within(secao()).queryByRole('checkbox')).not.toBeInTheDocument() // fechado por padrão
    await usuario.click(botaoFiltro())
    await waitFor(() => expect(within(secao()).getByRole('checkbox', { name: 'PROJ-01' })).toBeChecked())
    expect(within(secao()).getByRole('checkbox', { name: 'PROJ-02' })).toBeChecked()
    expect(within(secao()).getByRole('checkbox', { name: 'PROJ-03' })).toBeChecked()
    expect(within(secao()).getByRole('button', { name: 'Marcar todos' })).toBeDisabled()

    // Equipamento e Análises só vêm de rubricas do PROJ-01, EXEMPLO-3ETAPAS e SOLAR-EPESA (seed_financeiro_mock):
    // desmarcar os três tira as duas naturezas da legenda, mas Insumos Laboratoriais (também de PROJ-02/03/
    // CARCINI-POLOS/TESTE-ARREDONDAMENTO) e Diárias (de PROJ-02/CARCINI-POLOS) continuam.
    await usuario.click(within(secao()).getByRole('checkbox', { name: 'PROJ-01' }))
    await usuario.click(within(secao()).getByRole('checkbox', { name: 'EXEMPLO-3ETAPAS' }))
    await usuario.click(within(secao()).getByRole('checkbox', { name: 'SOLAR-EPESA' }))
    await waitFor(() => expect(within(secao()).queryByText('Equipamento')).not.toBeInTheDocument())
    expect(within(secao()).queryByText('Análises')).not.toBeInTheDocument()
    expect(within(secao()).getByText('Insumos Laboratoriais')).toBeInTheDocument()
    expect(within(secao()).getByText('Diárias')).toBeInTheDocument()
    expect(botaoFiltro()).toHaveTextContent('3') // emblema: 3 projetos escondidos

    await usuario.click(within(secao()).getByRole('button', { name: 'Marcar todos' }))
    expect(within(secao()).getByRole('checkbox', { name: 'PROJ-01' })).toBeChecked()
    await waitFor(() => expect(within(secao()).getByText('Equipamento')).toBeInTheDocument())
    expect(within(secao()).getByText('Análises')).toBeInTheDocument()

    // Esc fecha o pop-up.
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(within(secao()).queryByRole('checkbox')).not.toBeInTheDocument())
  })
})
