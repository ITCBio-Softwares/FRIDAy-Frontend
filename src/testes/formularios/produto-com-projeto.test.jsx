import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { renderizarNaRota } from '../suporte/utilitarios'

const destinos = [<Route key="p" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />]

// Fixtures: o projeto p1 tem as metas m1 e m2; o p2 tem a m3.
const rotulosDas = (select) =>
  within(select)
    .getAllByRole('option')
    .map((o) => o.textContent)

describe('novo produto aberto de dentro de um projeto', () => {
  it('novo produto: o projeto já vem escolhido e a lista de metas mostra só as dele', async () => {
    renderizarNaRota(destinos, '/produtos/novo?projetoId=p1')
    const projeto = await screen.findByRole('combobox', { name: /Projeto/ })
    await waitFor(() => expect(projeto).toHaveValue('p1'))
    const metas = screen.getByRole('combobox', { name: /Meta/ })
    await waitFor(() => expect(rotulosDas(metas).length).toBeGreaterThan(1))
    expect(rotulosDas(metas).some((r) => /Escalonamento do processo/.test(r))).toBe(false) // meta do p2
    expect(rotulosDas(metas).some((r) => /Caracterização dos compostos/.test(r))).toBe(true) // meta do p1
  })
})
