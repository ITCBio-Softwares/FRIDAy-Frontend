import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../suporte/utilitarios'

const destinos = [<Route key="p" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />]

// Fixtures: o projeto p1 tem as metas m1 e m2; o p2 tem a m3.
const rotulosDas = (select) =>
  within(select)
    .getAllByRole('option')
    .map((o) => o.textContent)

describe('nova etapa aberta de dentro de um projeto', () => {
  it('nova etapa: o projeto já vem escolhido e só aparecem as metas dele', async () => {
    renderizarNaRota(destinos, '/etapas/novo?projetoId=p1')
    const projeto = await screen.findByRole('combobox', { name: /Projeto/ })
    await waitFor(() => expect(projeto).toHaveValue('p1'))
    const metas = screen.getByRole('combobox', { name: 'Meta' })
    await waitFor(() => expect(rotulosDas(metas).length).toBeGreaterThan(1))
    expect(rotulosDas(metas).some((r) => /Escalonamento do processo/.test(r))).toBe(false)
    expect(rotulosDas(metas).some((r) => /Caracterização dos compostos/.test(r))).toBe(true)
  })

  it('nova etapa sem projeto escolhido continua listando as metas de todos os projetos', async () => {
    renderizarNaRota(destinos, '/etapas/novo')
    const metas = await screen.findByRole('combobox', { name: 'Meta' })
    await waitFor(() => expect(rotulosDas(metas).some((r) => /Escalonamento do processo/.test(r))).toBe(true))
    expect(rotulosDas(metas).some((r) => /Caracterização dos compostos/.test(r))).toBe(true)
  })

  it('o projeto é só um filtro: ao salvar a etapa, vai a meta e o projeto não é gravado na etapa', async () => {
    const { usuario } = renderizarNaRota(destinos, '/etapas/novo?projetoId=p1')
    const metas = await screen.findByRole('combobox', { name: 'Meta' })
    await waitFor(() => expect(rotulosDas(metas).length).toBeGreaterThan(1))
    await usuario.selectOptions(metas, 'm2')
    await usuario.type(screen.getByRole('textbox', { name: /Título/ }), 'Etapa criada de dentro do projeto')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const criada = (await servicos.etapas.listar()).find((e) => e.titulo === 'Etapa criada de dentro do projeto')
      expect(criada).toMatchObject({ metaId: 'm2' })
      expect(criada).not.toHaveProperty('projetoId')
    })
  })

  it('ao editar uma etapa, o projeto vem da meta dela e não muda', async () => {
    renderizarNaRota(destinos, '/etapas/e1/editar') // a etapa e1 é da meta m1, do projeto p1
    const projeto = await screen.findByRole('combobox', { name: /Projeto/ })
    await waitFor(() => expect(projeto).toHaveValue('p1'))
    expect(projeto).toBeDisabled()
  })
})
