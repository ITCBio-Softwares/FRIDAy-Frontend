import { describe, expect, it } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ConsultaDeducoes from './ConsultaDeducoes'
import { localAtual, renderizarNaRota, textoDaPlanilha } from '../testes/utilitarios'

const rotas = [<Route key="d" path="/deducoes" element={<ConsultaDeducoes />} />]

// Fixtures (src/api/mock/fixtures.js): d1 = Reagentes/PROJ-01/BNB, R$ 48.500, 10/06/2025, "NF 1234".
//                                      d2 = Insumos de fermentação/PROJ-02/FACEPE, R$ 90.000, 15/07/2025, "NF 2210".
describe('Consulta de Deduções', () => {
  it('mostra um cartão por dedução, com rubrica, projeto, financiador e NF; ordenado por mais recente', async () => {
    renderizarNaRota(rotas, '/deducoes')
    const cartoes = await screen.findAllByRole('article')
    expect(cartoes).toHaveLength(2)
    expect(screen.getByText('2 de 2 deduções')).toBeInTheDocument()

    // mais recente (15/07) primeiro
    expect(within(cartoes[0]).getByText(/90\.000,00/)).toBeInTheDocument()
    expect(within(cartoes[0]).getByText(/Insumos de fermentação/)).toBeInTheDocument()
    expect(within(cartoes[0]).getByText('FACEPE')).toBeInTheDocument()
    expect(within(cartoes[0]).getByText('NF: NF 2210')).toBeInTheDocument()

    expect(within(cartoes[1]).getByText(/48\.500,00/)).toBeInTheDocument()
    expect(within(cartoes[1]).getByText(/Reagentes/)).toBeInTheDocument()
    expect(within(cartoes[1]).getByText('BNB')).toBeInTheDocument()
  })

  it('a busca encontra pela nota fiscal, pela rubrica ou pela observação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar dedução' }), 'NF 1234')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('1 de 2 deduções')).toBeInTheDocument()
    expect(localAtual()).toBe('/deducoes?q=NF+1234')
  })

  it('filtra por projeto e por financiador', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')

    await usuario.selectOptions(screen.getByLabelText('Projeto'), 'p1')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText(/Reagentes/)).toBeInTheDocument()

    await usuario.selectOptions(screen.getByLabelText('Projeto'), '')
    await usuario.selectOptions(screen.getByLabelText('Financiador'), 'f2')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText(/Insumos de fermentação/)).toBeInTheDocument()
  })

  it('filtra por status financeiro', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')

    await usuario.selectOptions(screen.getByLabelText('Status'), 'A_PAGAR')
    expect(await screen.findByText('Nenhuma dedução corresponde ao filtro.')).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)

    await usuario.selectOptions(screen.getByLabelText('Status'), 'PAGO')
    expect(await screen.findAllByRole('article')).toHaveLength(2)
  })

  it('filtra por faixa de valor e por período', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')

    await usuario.type(screen.getByLabelText('Valor de (R$)'), '50000')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText(/90\.000,00/)).toBeInTheDocument()
    await usuario.clear(screen.getByLabelText('Valor de (R$)'))

    fireEvent.change(screen.getByLabelText('Data até'), { target: { value: '2025-06-30' } })
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText(/48\.500,00/)).toBeInTheDocument()
  })

  it('ordenar por "Mais antigas" inverte a ordem padrão', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    const cartoes1 = await screen.findAllByRole('article')
    expect(within(cartoes1[0]).getByText(/90\.000,00/)).toBeInTheDocument() // padrão: mais recente primeiro

    await usuario.selectOptions(screen.getByLabelText('Ordenar por'), 'data_asc')
    const cartoes2 = await screen.findAllByRole('article')
    expect(within(cartoes2[0]).getByText(/48\.500,00/)).toBeInTheDocument()
  })

  it('"Limpar filtros" devolve a lista inteira, mas mantém a ordenação escolhida', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')
    await usuario.selectOptions(screen.getByLabelText('Ordenar por'), 'valor_asc')
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar dedução' }), 'NF 1234')
    expect(await screen.findAllByRole('article')).toHaveLength(1)

    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(await screen.findAllByRole('article')).toHaveLength(2)
    expect(screen.getByLabelText('Ordenar por')).toHaveValue('valor_asc')
  })

  it('"Editar" num cartão leva à edição daquela dedução', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')
    await usuario.click(screen.getByRole('button', { name: /Editar dedução de.*90\.000,00/ }))
    expect(localAtual()).toBe('/deducoes/d2/editar')
  })

  it('"Nova dedução" abre o formulário de criação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')
    await usuario.click(screen.getByRole('button', { name: 'Nova dedução' }))
    expect(localAtual()).toBe('/deducoes/novo')
  })

  it('com poucas deduções (menos de 50), a paginação não aparece', async () => {
    renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument()
  })

  it('exportar gera uma planilha só com as deduções filtradas', async () => {
    const { usuario } = renderizarNaRota(rotas, '/deducoes')
    await screen.findAllByRole('article')
    await usuario.selectOptions(screen.getByLabelText('Projeto'), 'p1')
    expect(await screen.findAllByRole('article')).toHaveLength(1)

    const blobs = []
    const original = URL.createObjectURL
    URL.createObjectURL = (b) => {
      blobs.push(b)
      return 'blob:teste'
    }
    try {
      await usuario.click(screen.getByRole('button', { name: 'Exportar deduções filtradas' }))
      await waitFor(() => expect(blobs).toHaveLength(1))
      const texto = await textoDaPlanilha(blobs[0])
      expect(texto).toContain('NF 1234') // d1, da rubrica Reagentes (PROJ-01)
      expect(texto).not.toContain('NF 2210') // d2, do PROJ-02
    } finally {
      URL.createObjectURL = original
    }
  })
})
