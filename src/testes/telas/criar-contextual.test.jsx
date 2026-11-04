import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Financiadores from '../../pages/Financiadores'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// Criar a partir do lugar onde a pessoa já está (o formulário abre com o pai preenchido), sem passar pelo "+" geral.
const rotas = [
  <Route key="f" path="/financiadores" element={<Financiadores />} />,
  <Route key="d" path="/projetos/:id" element={<ProjetoDetalhe />} />,
  <Route key="l" path="/projetos" element={<div>Lista de projetos</div>} />,
]

describe('criar de forma contextual', () => {
  it('o cartão do financiador cria uma conta já com o financiador escolhido', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores')
    await usuario.click(await screen.findByRole('button', { name: 'Nova conta de BNB' }))
    expect(localAtual()).toBe('/contas/novo?financiadorId=f1')
    const financiador = await screen.findByRole('combobox', { name: /Financiador/ })
    expect(financiador).toHaveValue('f1')
  })

  it('o cartão do financiador cria um projeto já com o financiador escolhido', async () => {
    const { usuario } = renderizarNaRota(rotas, '/financiadores')
    await usuario.click(await screen.findByRole('button', { name: 'Novo projeto de BNB' }))
    expect(localAtual()).toBe('/projetos/novo?financiadorId=f1')
    expect(await screen.findByRole('combobox', { name: /Financiador/ })).toHaveValue('f1')
  })

  it('financiador inativo não oferece criar a partir dele', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Parado', sigla: 'PARADO' })
    await servicos.financiadores.remover(criado.id)
    renderizarNaRota(rotas, '/financiadores?inativos=1')
    expect(await screen.findByText('Fomento Parado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nova conta de PARADO' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nova conta de BNB' })).toBeInTheDocument()
  })

  it('a Visão Geral do projeto cria uma rubrica já com o projeto', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    const cabecalho = (await screen.findByText('Rubricas')).parentElement
    await usuario.click(within(cabecalho).getByRole('button', { name: 'Nova rubrica' }))
    expect(localAtual()).toBe('/rubricas/novo?projetoId=p1')
    expect(await screen.findByRole('combobox', { name: /Projeto/ })).toHaveValue('p1')
  })
})
