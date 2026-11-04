// Acessibilidade — BUSCAS E FILTROS.
//
// Cada tela com lista tem uma área de busca. Para quem usa leitor de tela ou teclado ela precisa ser:
//   - um "landmark" de busca (role="search", ou <form role="search">) com NOME, para dar para pular direto a
//     ela pela lista de regiões da página;
//   - com campos de texto e listas de filtro que tenham nome (o placeholder sozinho NÃO conta como nome);
//   - segura com Enter (o <form> não recarrega a página);
//   - com a contagem de resultados numa região "ao vivo" (aria-live="polite"), para o leitor anunciar
//     "3 de 10 contas" quando a busca muda, sem a pessoa precisar procurar o resultado.
// Telas cobertas: Projetos, Financiadores, Contas e a Consulta Financeira (rubricas e deduções).
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Projetos from '../../pages/Projetos'
import Financiadores from '../../pages/Financiadores'
import Contas from '../../pages/Contas'
import ConsultaRubricas from '../../pages/consulta/ConsultaRubricas'
import ConsultaDeducoes from '../../pages/consulta/ConsultaDeducoes'
import { renderizarNaRota } from '../suporte/utilitarios'

describe('formulários de busca (role search)', () => {
  it('projetos: busca e filtro de financiador estão dentro de um search', async () => {
    renderizarNaRota([<Route key="p" path="/projetos" element={<Projetos />} />], '/projetos')
    const busca = await screen.findByRole('search', { name: 'Filtrar projetos' })
    expect(within(busca).getByRole('searchbox')).toBeInTheDocument()
    expect(within(busca).getByRole('combobox', { name: 'Financiador' })).toBeInTheDocument()
  })

  it('financiadores: a busca é um search e Enter não recarrega a página', async () => {
    const { usuario } = renderizarNaRota([<Route key="f" path="/financiadores" element={<Financiadores />} />], '/financiadores')
    await screen.findAllByRole('article')
    const busca = screen.getByRole('search', { name: 'Buscar financiadores' })
    await usuario.type(within(busca).getByRole('searchbox'), 'bnb{Enter}')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
  })

  it('contas: a busca é um search, o campo tem nome e Enter não recarrega a página', async () => {
    const { usuario } = renderizarNaRota([<Route key="c" path="/contas" element={<Contas />} />], '/contas')
    await screen.findAllByRole('article')
    const busca = screen.getByRole('search', { name: 'Buscar contas' })
    const campo = within(busca).getByRole('searchbox', { name: /Buscar conta por nome/ })
    await usuario.type(campo, 'bnb{Enter}')
    const cartoes = await screen.findAllByRole('article')
    expect(cartoes.length).toBeGreaterThan(0)
    for (const c of cartoes) expect(c).toHaveTextContent(/bnb/i)
  })

  it('consulta de rubricas: o search tem nome e todos os filtros são listas com nome', async () => {
    renderizarNaRota(
      [<Route key="r" path="/consulta-financeira/rubricas" element={<ConsultaRubricas />} />],
      '/consulta-financeira/rubricas'
    )
    const busca = await screen.findByRole('search', { name: 'Buscar e filtrar rubricas' })
    expect(within(busca).getByRole('searchbox', { name: 'Buscar rubrica' })).toBeInTheDocument()
    // o rótulo de cada filtro está ligado à lista (<label> em volta do <select>): sem ele a lista seria "combobox" sem nome
    for (const nome of ['Projeto', 'Financiador', 'Conta', 'Categoria', 'Ordenar por']) {
      expect(within(busca).getByRole('combobox', { name: nome }), nome).toBeInTheDocument()
    }
  })

  it('consulta de deduções: o search tem nome e os filtros são listas com nome', async () => {
    renderizarNaRota(
      [<Route key="d" path="/consulta-financeira/deducoes" element={<ConsultaDeducoes />} />],
      '/consulta-financeira/deducoes'
    )
    const busca = await screen.findByRole('search', { name: 'Buscar e filtrar lançamentos' })
    expect(within(busca).getByRole('searchbox', { name: 'Buscar lançamento' })).toBeInTheDocument()
    for (const combo of within(busca).getAllByRole('combobox')) expect(combo).toHaveAccessibleName()
  })
})

describe('contagem de resultados (região ao vivo)', () => {
  it('contas: "N de M contas" fica numa região polite e muda ao buscar', async () => {
    const { usuario } = renderizarNaRota([<Route key="c" path="/contas" element={<Contas />} />], '/contas')
    await screen.findAllByRole('article')
    const contagem = screen.getByText(/\d+ de \d+ contas/).closest('[aria-live]')
    expect(contagem).toHaveAttribute('aria-live', 'polite')
    const antes = contagem.textContent
    await usuario.type(screen.getByRole('searchbox', { name: /Buscar conta por nome/ }), 'bnb')
    expect(contagem.textContent).not.toBe(antes)
  })

  it('consulta de rubricas: a contagem também é uma região polite', async () => {
    renderizarNaRota(
      [<Route key="r" path="/consulta-financeira/rubricas" element={<ConsultaRubricas />} />],
      '/consulta-financeira/rubricas'
    )
    const contagem = (await screen.findByText(/\d+ de \d+ rubricas/)).closest('[aria-live]')
    expect(contagem).toHaveAttribute('aria-live', 'polite')
  })

  it('o botão de limpar a busca tem nome e aparece só quando há texto', async () => {
    const { usuario } = renderizarNaRota([<Route key="c" path="/contas" element={<Contas />} />], '/contas')
    await screen.findAllByRole('article')
    expect(screen.queryByRole('button', { name: 'Apagar o texto da busca' })).not.toBeInTheDocument()
    await usuario.type(screen.getByRole('searchbox', { name: /Buscar conta por nome/ }), 'x')
    expect(screen.getByRole('button', { name: 'Apagar o texto da busca' })).toBeInTheDocument()
  })
})

describe('trilha de navegação (breadcrumb)', () => {
  it('as consultas têm um nav "Você está em" para voltar à Consulta Financeira', async () => {
    renderizarNaRota(
      [<Route key="r" path="/consulta-financeira/rubricas" element={<ConsultaRubricas />} />],
      '/consulta-financeira/rubricas'
    )
    const nav = await screen.findByRole('navigation', { name: 'Você está em' })
    expect(within(nav).getByRole('link', { name: 'Consulta Financeira' })).toBeInTheDocument()
  })
})
