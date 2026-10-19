import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Financiadores from './Financiadores'
import Projetos from './Projetos'
import { localAtual, renderizarNaRota, textoDaPlanilha } from '../suporte-testes/utilitarios'

const rotas = [
  <Route key="f" path="/financiadores" element={<Financiadores />} />,
  <Route key="p" path="/projetos" element={<Projetos />} />,
]

describe('Financiadores', () => {
  // 5 financiadores agora (3 originais + ITCBio/EPESA do seed_financeiro_mock, ver
  // src/api/mock/fixtures.js); BNB ganha mais 2 projetos (EXEMPLO-3ETAPAS, CARCINI-POLOS).
  it('mostra um cartão por financiador, com contagem de projetos e total orçado', async () => {
    renderizarNaRota(rotas, '/financiadores')
    const cartoes = await screen.findAllByRole('article')
    expect(cartoes).toHaveLength(5)
    expect(screen.getByText('5 de 5 financiadores')).toBeInTheDocument()
    const bnb = cartoes.find((c) => within(c).queryByText('Banco do Nordeste do Brasil'))
    expect(within(bnb).getByText('3 projetos')).toBeInTheDocument()
    expect(within(bnb).getByText(/4\.400\.000,00 orçados/)).toBeInTheDocument()
  })

  it('a busca filtra por várias palavras, por sigla, e vai para a URL', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores')
    await screen.findAllByRole('article')
    const busca = screen.getByRole('searchbox', { name: /Buscar financiador/ })

    await usuario.type(busca, 'banco nordeste')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('1 de 5 financiadores')).toBeInTheDocument()
    expect(localAtual()).toBe('/financiadores?q=banco+nordeste')

    await usuario.clear(busca)
    await usuario.type(busca, 'facepe')
    expect(await screen.findByText('1 de 5 financiadores')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('sem resultado mostra a mensagem e "Limpar busca" restaura a lista', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores?q=xyz-inexistente')
    expect(await screen.findByText(/Nenhum financiador corresponde/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Limpar busca' }))
    expect(await screen.findAllByRole('article')).toHaveLength(5)
    expect(localAtual()).toBe('/financiadores')
  })

  it('a busca é um formulário de busca acessível (role search)', async () => {
    renderizarNaRota(rotas, '/financiadores')
    await screen.findAllByRole('article')
    expect(screen.getByRole('search', { name: 'Buscar financiadores' })).toBeInTheDocument()
  })

  it('"Ver projetos" abre a listagem já filtrada pelo financiador', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores?q=facepe')
    await screen.findAllByRole('article')
    await usuario.click(screen.getByRole('link', { name: 'Ver projetos' }))
    expect(localAtual()).toMatch(/^\/projetos\?financiador=/)
    expect(await screen.findByText('2 de 8 projetos')).toBeInTheDocument()
  })

  it('o botão de editar leva à tela de edição do financiador', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores')
    await screen.findAllByRole('article')
    await usuario.click(screen.getByRole('button', { name: 'Editar Banco do Nordeste do Brasil' }))
    expect(localAtual()).toBe('/financiadores/f1/editar')
  })

  it('com poucos financiadores (menos de 50), a paginação não aparece', async () => {
    renderizarNaRota(rotas, '/financiadores')
    await screen.findAllByRole('article')
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument()
  })

  it('exportar gera uma planilha só com os financiadores filtrados', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores?q=facepe')
    await screen.findAllByRole('article')
    const blobs = []
    const original = URL.createObjectURL
    URL.createObjectURL = (b) => {
      blobs.push(b)
      return 'blob:teste'
    }
    try {
      await usuario.click(screen.getByRole('button', { name: 'Exportar financiadores filtrados' }))
      await waitFor(() => expect(blobs).toHaveLength(1))
      const texto = await textoDaPlanilha(blobs[0])
      expect(texto).toContain('FACEPE')
      expect(texto).not.toContain('Banco do Nordeste')
      expect(texto).not.toContain('FINEP')
    } finally {
      URL.createObjectURL = original
    }
  })
})
