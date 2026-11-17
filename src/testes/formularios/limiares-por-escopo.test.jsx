import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../suporte/utilitarios'

// Os formulários de rubrica, meta, etapa, produto e lançamento têm o campo "Limiares de alerta": o limiar novo vai para o
// backend com o escopo e o alvo do próprio registro, e cada escopo só oferece os caráteres que o backend avalia.
const destinos = [<Route key="projd" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />]

const preencherLimiar = async (usuario, { valor, nome }) => {
  await usuario.type(screen.getByRole('textbox', { name: 'Valor do limiar 1' }), valor)
  await usuario.type(screen.getByRole('textbox', { name: 'Nome do limiar 1' }), nome)
  await usuario.click(within(screen.getByRole('radiogroup', { name: 'Cor do limiar 1' })).getAllByRole('radio')[0])
}

const salvar = async (usuario) => {
  await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
  await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
}

const opcoesDoCarater = () =>
  within(screen.getByRole('combobox', { name: 'Caráter do limiar 1' }))
    .getAllByRole('option')
    .map((o) => o.textContent)
    .filter((t) => !t.startsWith('Selecione'))

describe('limiares nos formulários por escopo', () => {
  it('meta: só oferece Cronograma e grava o limiar com escopo META e o id da meta', async () => {
    const { usuario } = renderizarNaRota(destinos, '/metas/m1/editar')
    await screen.findByRole('heading', { name: /Meta/ })
    await usuario.click(await screen.findByRole('button', { name: '+ Adicionar limiar' }))
    expect(opcoesDoCarater()).toEqual(['Cronograma'])
    expect(screen.getByRole('combobox', { name: 'Caráter do limiar 1' })).toHaveValue('CRONOGRAMA')

    await preencherLimiar(usuario, { valor: '9', nome: 'Prazo da meta 1' })
    await salvar(usuario)
    await waitFor(async () => {
      const limiares = await servicos.limiares.porProjeto('p1')
      expect(limiares.find((l) => l.nome === 'Prazo da meta 1')).toMatchObject({ escopo: 'META', escopoId: 'm1', carater: 'CRONOGRAMA' })
    })
  })

  it('rubrica: oferece Orçamento e Pagamento', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/r1/editar')
    await usuario.click(await screen.findByRole('button', { name: '+ Adicionar limiar' }))
    expect(opcoesDoCarater()).toEqual(['Orçamento', 'Pagamento'])
  })

  it('lançamento: só Pagamento, em dias de antecedência', async () => {
    const { usuario } = renderizarNaRota(destinos, '/deducoes/d1/editar')
    await usuario.click(await screen.findByRole('button', { name: '+ Adicionar limiar' }))
    expect(opcoesDoCarater()).toEqual(['Pagamento'])
    expect(screen.getByRole('textbox', { name: 'Valor do limiar 1' })).toHaveAttribute('placeholder', 'Dias')

    await preencherLimiar(usuario, { valor: '3', nome: 'Pagar em 3 dias' })
    await salvar(usuario)
    await waitFor(async () => {
      const limiares = await servicos.limiares.porProjeto('p1')
      expect(limiares.find((l) => l.nome === 'Pagar em 3 dias')).toMatchObject({ escopo: 'DEDUCAO', escopoId: 'd1', carater: 'PAGAMENTO' })
    })
  })

  it('etapa e produto só oferecem Cronograma', async () => {
    const etapa = renderizarNaRota(destinos, '/etapas/e1/editar')
    await etapa.usuario.click(await screen.findByRole('button', { name: '+ Adicionar limiar' }))
    expect(opcoesDoCarater()).toEqual(['Cronograma'])
    etapa.unmount()

    const produto = renderizarNaRota(destinos, '/produtos/pr1/editar')
    await produto.usuario.click(await screen.findByRole('button', { name: '+ Adicionar limiar' }))
    expect(opcoesDoCarater()).toEqual(['Cronograma'])
  })
})
