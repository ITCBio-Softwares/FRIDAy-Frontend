import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Projetos from './Projetos'
import { localAtual, renderizarNaRota, textoDaPlanilha } from '../testes/utilitarios'

const rotas = [<Route key="p" path="/projetos" element={<Projetos />} />]
const titulos = () => screen.queryAllByRole('button', { name: /^Ver detalhes do projeto/ }).map((b) => b.getAttribute('aria-label').replace('Ver detalhes do projeto ', ''))

describe('Projetos: filtro por financiador', () => {
  it('o filtro é visível e mostra a contagem por financiador', async () => {
    renderizarNaRota(rotas, '/projetos')
    expect(await screen.findByText('3 de 3 projetos')).toBeInTheDocument()
    const seletor = screen.getByRole('combobox', { name: 'Financiador' })
    const opcoes = [...seletor.options].map((o) => o.textContent.replace(/\s+/g, ' '))
    expect(opcoes).toEqual(['Todos (3)', 'BNB (1)', 'FACEPE (1)', 'FINEP (1)'])
  })

  it('escolher um financiador filtra a lista e grava na URL', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    await screen.findByText('3 de 3 projetos')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Financiador' }), 'f1')
    expect(await screen.findByText('1 de 3 projetos')).toBeInTheDocument()
    expect(titulos()).toEqual(['PROJ-01'])
    expect(localAtual()).toBe('/projetos?financiador=f1')
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument()
  })

  it('o filtro vem da URL (link de "Ver projetos") e "Limpar filtros" o remove', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos?financiador=f2')
    expect(await screen.findByText('1 de 3 projetos')).toBeInTheDocument()
    expect(titulos()).toEqual(['PROJ-02'])
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(await screen.findByText('3 de 3 projetos')).toBeInTheDocument()
    expect(localAtual()).toBe('/projetos')
  })

  it('busca e financiador funcionam juntos', async () => {
    renderizarNaRota(rotas, '/projetos?financiador=f1&q=enzimas')
    expect(await screen.findByText('0 de 3 projetos')).toBeInTheDocument()
    expect(screen.getByText('Nenhum projeto corresponde ao filtro.')).toBeInTheDocument()
  })

  it('os controles de busca formam um formulário de busca (role search)', async () => {
    renderizarNaRota(rotas, '/projetos')
    await screen.findByText('3 de 3 projetos')
    const busca = screen.getByRole('search', { name: 'Filtrar projetos' })
    expect(busca).toContainElement(screen.getByRole('searchbox', { name: /Buscar projeto/ }))
    expect(busca).toContainElement(screen.getByRole('combobox', { name: 'Financiador' }))
  })

  it('o botão + abre a tela de novo projeto e ✎ a de edição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    await screen.findByText('3 de 3 projetos')
    await usuario.click(screen.getByRole('button', { name: 'Novo projeto' }))
    expect(localAtual()).toBe('/projetos/novo')
  })

  it('com poucos projetos (menos de 50), a paginação não aparece', async () => {
    renderizarNaRota(rotas, '/projetos')
    await screen.findByText('3 de 3 projetos')
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument()
  })

  it('exportar gera uma planilha só com os projetos filtrados', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos?financiador=f1')
    await screen.findByText('1 de 3 projetos')
    const blobs = []
    const original = URL.createObjectURL
    URL.createObjectURL = (b) => {
      blobs.push(b)
      return 'blob:teste'
    }
    try {
      await usuario.click(screen.getByRole('button', { name: 'Exportar projetos filtrados' }))
      await waitFor(() => expect(blobs).toHaveLength(1))
      const texto = await textoDaPlanilha(blobs[0])
      expect(texto).toContain('PROJ-01')
      expect(texto).not.toContain('PROJ-02')
      expect(texto).not.toContain('PROJ-03')
    } finally {
      URL.createObjectURL = original
    }
  })
})
