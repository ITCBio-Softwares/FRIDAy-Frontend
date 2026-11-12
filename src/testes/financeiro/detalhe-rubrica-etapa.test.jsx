import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { renderizarNaRota } from '../suporte/utilitarios'

// Regressão: um lançamento de uma etapa aparecia (e era sugerido) em outras. O detalhe da rubrica listava os
// lançamentos de todas as etapas, e o "Novo lançamento" dele ignorava a aba aberta. No seed, a rubrica
// "Equipamentos" de prj-exemplo tem um lançamento na Etapa 1 (108.750,00), um na Etapa 2 (20.000,00) e nenhum na 3.
const rotas = [
  <Route key="d" path="/projetos/:id" element={<ProjetoDetalhe />} />,
  <Route key="l" path="/projetos" element={<div>Lista</div>} />,
]

async function abrirDetalheNaAba(nomeDaAba) {
  const { usuario } = renderizarNaRota(rotas, '/projetos/prj-exemplo?aba=financeiro')
  await usuario.click(await screen.findByRole('tab', { name: nomeDaAba }))
  await usuario.click(await screen.findByRole('button', { name: 'Ver detalhes da rubrica Equipamentos' }))
  const detalhe = await screen.findByRole('dialog')
  return { usuario, detalhe }
}

describe('detalhe da rubrica aberto a partir de uma aba de etapa', () => {
  it('na etapa sem lançamentos da rubrica, não mostra os das outras etapas', async () => {
    const { detalhe } = await abrirDetalheNaAba(/^Etapa 3/)
    expect(within(detalhe).getByText('Lançamentos da Etapa 3 (0)')).toBeInTheDocument()
    expect(within(detalhe).getByText('Nenhum lançamento feito.')).toBeInTheDocument()
    expect(within(detalhe).queryByText(/108\.750,00|20\.000,00/)).not.toBeInTheDocument()
  })

  it('mostra só os lançamentos da etapa da aba', async () => {
    const { detalhe } = await abrirDetalheNaAba(/^Etapa 2/)
    expect(within(detalhe).getByText('Lançamentos da Etapa 2 (1)')).toBeInTheDocument()
    expect(within(detalhe).getByText(/20\.000,00/)).toBeInTheDocument()
    expect(within(detalhe).queryByText(/108\.750,00/)).not.toBeInTheDocument()
  })

  it('na aba Total mostra todos, com o número da etapa de cada um', async () => {
    const { detalhe } = await abrirDetalheNaAba(/^Total/)
    expect(within(detalhe).getByText('Lançamentos (2)')).toBeInTheDocument()
    expect(within(detalhe).getByText('Etapa 1')).toBeInTheDocument()
    expect(within(detalhe).getByText('Etapa 2')).toBeInTheDocument()
  })

  it.each([2, 3])('"Novo lançamento" sugere a etapa da aba (Etapa %i), não a etapa de hoje', async (numero) => {
    const { usuario, detalhe } = await abrirDetalheNaAba(new RegExp(`^Etapa ${numero}`))
    await usuario.click(within(detalhe).getByRole('button', { name: 'Novo lançamento' }))
    const campo = await screen.findByLabelText(/Rubrica e etapa/)
    expect(campo.options[campo.selectedIndex].text).toMatch(new RegExp(`^Equipamentos — Etapa ${numero} `))
  })
})
