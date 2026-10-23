// Acessibilidade — TECLADO E ABAS.
//
// Quem não usa mouse precisa chegar com Tab a tudo o que é clicável e acionar com Enter ou Espaço. As listas do
// app são cartões clicáveis (projetos, rubricas) e há abas (projeto e etapas financeiras). Cartão clicável é um
// <div>, e por isso precisa receber role="button", tabindex="0" e tratar Enter/Espaço na mão (um <button> faria
// isso sozinho). Estes testes garantem que:
//   - todo cartão clicável é focável (tabindex 0) e abre com Enter e com Espaço, não só com o clique;
//   - os botões DENTRO do cartão (editar) funcionam sozinhos e não disparam o clique do cartão por baixo;
//   - as abas seguem o padrão ARIA: um tablist com nome, cada aba com role="tab" e aria-selected correto, para o
//     leitor de tela dizer "Orçamento, aba, 3 de 3, selecionada" em vez de "botão".
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Projetos from '../../pages/Projetos'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

const rotas = [
  <Route key="lista" path="/projetos" element={<Projetos />} />,
  <Route key="detalhe" path="/projetos/:id" element={<ProjetoDetalhe />} />,
]

describe('cartões de projeto clicáveis', () => {
  it('são focáveis e abrem com Enter', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    const cartao = await screen.findByRole('button', { name: 'Ver detalhes do projeto PROJ-01' })
    expect(cartao).toHaveAttribute('tabindex', '0')
    cartao.focus()
    await usuario.keyboard('{Enter}')
    expect(localAtual()).toBe('/projetos/p1')
  })

  it('abrem com Espaço', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    const cartao = await screen.findByRole('button', { name: 'Ver detalhes do projeto PROJ-01' })
    cartao.focus()
    await usuario.keyboard(' ')
    expect(localAtual()).toBe('/projetos/p1')
  })

  it('o botão Editar do cartão leva à edição e não abre o detalhe por baixo', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    const cartao = await screen.findByRole('button', { name: 'Ver detalhes do projeto PROJ-01' })
    await usuario.click(within(cartao).getByRole('button', { name: 'Editar PROJ-01' }))
    expect(localAtual()).toBe('/projetos/p1/editar')
  })
})

describe('cartões de rubrica clicáveis (aba Orçamento)', () => {
  it('abrem o detalhe com Enter e com Espaço', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    const cartao = await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' })
    expect(cartao).toHaveAttribute('tabindex', '0')
    cartao.focus()
    await usuario.keyboard('{Enter}')
    expect(await screen.findByRole('dialog', { name: 'Reagentes' })).toBeInTheDocument()
    await usuario.keyboard('{Escape}')
    cartao.focus()
    await usuario.keyboard(' ')
    expect(await screen.findByRole('dialog', { name: 'Reagentes' })).toBeInTheDocument()
  })

  it('apertar Enter num botão de dentro do cartão não abre o detalhe', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    const editar = await screen.findByRole('button', { name: 'Editar Reagentes' })
    editar.focus()
    await usuario.keyboard('{Enter}')
    expect(screen.queryByRole('dialog', { name: 'Reagentes' })).not.toBeInTheDocument()
    expect(localAtual()).toBe('/rubricas/r2/editar')
  })
})

describe('abas (role tablist / tab)', () => {
  it('as seções do projeto são um tablist com nome e a aba atual está selecionada', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    const lista = await screen.findByRole('tablist', { name: 'Seções do projeto' })
    const abas = within(lista).getAllByRole('tab')
    expect(abas.map((a) => a.textContent)).toEqual(['Visão Geral', 'Cronograma', 'Orçamento'])
    expect(within(lista).getByRole('tab', { name: 'Visão Geral' })).toHaveAttribute('aria-selected', 'true')
    await usuario.click(within(lista).getByRole('tab', { name: 'Orçamento' }))
    expect(within(lista).getByRole('tab', { name: 'Orçamento' })).toHaveAttribute('aria-selected', 'true')
    expect(within(lista).getByRole('tab', { name: 'Visão Geral' })).toHaveAttribute('aria-selected', 'false')
  })

  it('as etapas financeiras (Total, Etapa 1, 2, 3…) são abas com a selecionada marcada', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/prj-exemplo?aba=financeiro')
    const lista = await screen.findByRole('tablist', { name: 'Etapa financeira' })
    const total = within(lista).getByRole('tab', { name: 'Total' })
    expect(total).toHaveAttribute('aria-selected', 'true')
    const etapa2 = within(lista).getByRole('tab', { name: /^Etapa 2/ })
    expect(etapa2).toHaveAttribute('aria-selected', 'false')
    await usuario.click(etapa2)
    expect(etapa2).toHaveAttribute('aria-selected', 'true')
    expect(total).toHaveAttribute('aria-selected', 'false')
  })
})
