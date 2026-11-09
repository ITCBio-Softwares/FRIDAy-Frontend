import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { AlertasPeek } from '../../components/AlertasModal'
import NotificacoesAoEntrar from '../../components/NotificacoesAoEntrar'
import { destinoDoAlerta, lerAdiadas } from '../../data/notificacoes'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// "Ir para o item": do alerta (janela de resumo ou central) direto ao projeto, rubrica ou cronograma. Fixtures: n1 é do
// projeto p1 (limiar l2) e n2 é da Meta 2 do mesmo projeto (limiar l5, escopo META).
const rotaDestino = <Route key="p" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />

describe('Ir para o item', () => {
  describe('central de alertas', () => {
    const rotas = [<Route key="a" path="/" element={<AlertasPeek />} />, rotaDestino]

    it('cada cartão leva ao lugar certo: o projeto, ou o Cronograma quando o alvo é uma meta', async () => {
      renderizarNaRota(rotas, '/')
      const cartoes = within(await screen.findByRole('list', { name: 'Notificações entregues' })).getAllByRole('listitem')
      expect(within(cartoes[0]).getByRole('link', { name: /Ir para o item: meta/ })).toHaveAttribute('href', '/projetos/p1?aba=plano')
      expect(within(cartoes[1]).getByRole('link', { name: /Ir para o item: projeto/ })).toHaveAttribute('href', '/projetos/p1')
    })

    it('clicar abre o projeto', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      const cartoes = within(await screen.findByRole('list', { name: 'Notificações entregues' })).getAllByRole('listitem')
      await usuario.click(within(cartoes[1]).getByRole('link', { name: /Ir para o item/ }))
      expect(await screen.findByText('Detalhe do projeto')).toBeInTheDocument()
      expect(localAtual()).toBe('/projetos/p1')
    })
  })

  describe('janela de resumo ao entrar', () => {
    const rotas = [<Route key="n" path="/" element={<NotificacoesAoEntrar />} />, rotaDestino]

    it('cada alerta tem o seu "Ir para o item"', async () => {
      renderizarNaRota(rotas, '/')
      const resumo = await screen.findByRole('alertdialog')
      expect(await within(resumo).findByRole('link', { name: /Ir para o item: meta/ })).toHaveAttribute('href', '/projetos/p1?aba=plano')
      expect(within(resumo).getByRole('link', { name: /Ir para o item: projeto/ })).toHaveAttribute('href', '/projetos/p1')
    })

    it('clicar abre o item e deixa os alertas na central (não dá ciência de nenhum)', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      const resumo = await screen.findByRole('alertdialog')
      await usuario.click(await within(resumo).findByRole('link', { name: /Ir para o item: projeto/ }))
      expect(await screen.findByText('Detalhe do projeto')).toBeInTheDocument()
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      await waitFor(() => expect(lerAdiadas().sort()).toEqual(['n1', 'n2']))
    })
  })
})

describe('destinoDoAlerta', () => {
  const dados = {
    projetos: [{ id: 'p1' }],
    rubricas: [{ id: 'r1' }],
    metas: [{ id: 'm1' }],
    etapas: [{ id: 'e1' }],
    produtos: [{ id: 'pr1' }],
    deducoes: [{ id: 'd1', rubricaId: 'r1' }],
  }
  const destino = (escopo, escopoId, projetoId = 'p1') => destinoDoAlerta({ projetoId, escopo, escopoId }, dados)

  it('abre a aba e o elemento certos de cada escopo', () => {
    expect(destino('PROJETO', null)).toBe('/projetos/p1')
    expect(destino('RUBRICA', 'r1')).toBe('/projetos/p1?aba=financeiro&rubrica=r1')
    expect(destino('DEDUCAO', 'd1')).toBe('/projetos/p1?aba=financeiro&rubrica=r1') // o lançamento abre a rubrica dele
    expect(destino('META', 'm1')).toBe('/projetos/p1?aba=plano')
    expect(destino('ETAPA', 'e1')).toBe('/projetos/p1?aba=plano')
    expect(destino('PRODUTO', 'pr1')).toBe('/projetos/p1?aba=plano')
  })

  it('elemento que não existe mais leva ao projeto; projeto que não existe não tem destino', () => {
    expect(destino('RUBRICA', 'sumiu')).toBe('/projetos/p1')
    expect(destino('DEDUCAO', 'sumiu')).toBe('/projetos/p1')
    expect(destino('META', 'sumiu')).toBe('/projetos/p1')
    expect(destino('PROJETO', null, 'p-removido')).toBeNull()
  })
})
