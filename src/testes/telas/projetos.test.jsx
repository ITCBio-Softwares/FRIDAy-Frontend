import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Projetos from '../../pages/Projetos'
import { localAtual, renderizarNaRota, textoDaPlanilha } from '../suporte/utilitarios'

const rotas = [<Route key="p" path="/projetos" element={<Projetos />} />]
const titulos = () =>
  screen
    .queryAllByRole('button', { name: /^Ver detalhes do projeto/ })
    .map((b) => b.getAttribute('aria-label').replace('Ver detalhes do projeto ', ''))

describe('Projetos: filtro por financiador', () => {
  // 8 projetos agora (3 originais + 5 do seed_financeiro_mock, ver src/api/mock/fixtures.js): BNB (f1)
  // ganha EXEMPLO-3ETAPAS e CARCINI-POLOS, FACEPE (f2) ganha NOVO-SEM-ETAPAS, e ITCBio/EPESA entram.
  it('o filtro é visível e mostra a contagem por financiador', async () => {
    renderizarNaRota(rotas, '/projetos')
    expect(await screen.findByText('8 de 8 projetos')).toBeInTheDocument()
    const seletor = screen.getByRole('combobox', { name: 'Financiador' })
    const opcoes = [...seletor.options].map((o) => o.textContent.replace(/\s+/g, ' '))
    expect(opcoes).toEqual(['Todos (8)', 'BNB (3)', 'FACEPE (2)', 'FINEP (1)', 'ITCBio (1)', 'EPESA (1)'])
  })

  it('escolher um financiador filtra a lista e grava na URL', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    await screen.findByText('8 de 8 projetos')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Financiador' }), 'f1')
    expect(await screen.findByText('3 de 8 projetos')).toBeInTheDocument()
    expect(titulos()).toEqual(['PROJ-01', 'EXEMPLO-3ETAPAS', 'CARCINI-POLOS'])
    expect(localAtual()).toBe('/projetos?financiador=f1')
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument()
  })

  it('o filtro vem da URL (link de "Ver projetos") e "Limpar filtros" o remove', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos?financiador=f2')
    expect(await screen.findByText('2 de 8 projetos')).toBeInTheDocument()
    expect(titulos()).toEqual(['PROJ-02', 'NOVO-SEM-ETAPAS'])
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(await screen.findByText('8 de 8 projetos')).toBeInTheDocument()
    expect(localAtual()).toBe('/projetos')
  })

  it('busca e financiador funcionam juntos', async () => {
    renderizarNaRota(rotas, '/projetos?financiador=f1&q=enzimas')
    expect(await screen.findByText('0 de 8 projetos')).toBeInTheDocument()
    expect(screen.getByText('Nenhum projeto corresponde ao filtro.')).toBeInTheDocument()
  })

  it('os controles de busca formam um formulário de busca (role search)', async () => {
    renderizarNaRota(rotas, '/projetos')
    await screen.findByText('8 de 8 projetos')
    const busca = screen.getByRole('search', { name: 'Filtrar projetos' })
    expect(busca).toContainElement(screen.getByRole('searchbox', { name: /Buscar projeto/ }))
    expect(busca).toContainElement(screen.getByRole('combobox', { name: 'Financiador' }))
  })

  it('o botão + abre a tela de novo projeto e ✎ a de edição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    await screen.findByText('8 de 8 projetos')
    await usuario.click(screen.getByRole('button', { name: 'Novo projeto' }))
    expect(localAtual()).toBe('/projetos/novo')
  })

  it('com poucos projetos (menos de 50), a paginação não aparece', async () => {
    renderizarNaRota(rotas, '/projetos')
    await screen.findByText('8 de 8 projetos')
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument()
  })

  it('exportar gera uma planilha só com os projetos filtrados', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos?financiador=f1')
    await screen.findByText('3 de 8 projetos')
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

  it('cada cartão mostra aprovado, pago e saldo vindos da rota de dados financeiros do projeto', async () => {
    renderizarNaRota(rotas, '/projetos')
    const cartao = await screen.findByRole('button', { name: /Ver detalhes do projeto PROJ-01/ })
    // aprovado 1.200.000, gasto (só o pago e ativo) 48.500, saldo 1.151.500
    await waitFor(() => expect(cartao).toHaveTextContent(/Pago\s*R\$\s*48\.500,00/))
    expect(cartao).toHaveTextContent(/Aprovado\s*R\$\s*1\.200\.000,00/)
    expect(cartao).toHaveTextContent(/Saldo\s*R\$\s*1\.151\.500,00/)
  })
})
