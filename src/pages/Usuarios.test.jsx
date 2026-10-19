import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Usuarios from './Usuarios'
import { servicos } from '../api/servicos'
import { renderizarNaRota } from '../suporte-testes/utilitarios'

const rotas = [<Route key="u" path="/usuarios" element={<Usuarios />} />]

// Fixtures (src/api/mock/fixtures.js): u1 = Gabriela Lima, ATIVO. u3 = Helena Costa, INATIVO.
describe('Usuários: ativar/inativar é um switch direto, sem confirmação', () => {
  it('o switch reflete o status atual de cada usuário', async () => {
    renderizarNaRota(rotas, '/usuarios')
    const linhaAtiva = (await screen.findByRole('rowheader', { name: 'Gabriela Lima' })).closest('tr')
    expect(within(linhaAtiva).getByRole('switch', { name: 'Inativar Gabriela Lima' })).toHaveAttribute('aria-checked', 'true')

    const linhaInativa = screen.getByRole('rowheader', { name: 'Helena Costa' }).closest('tr')
    expect(within(linhaInativa).getByRole('switch', { name: 'Ativar Helena Costa' })).toHaveAttribute('aria-checked', 'false')
  })

  it('clicar no switch de um usuário ativo inativa na hora, sem diálogo de confirmação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/usuarios')
    await usuario.click(await screen.findByRole('switch', { name: 'Inativar Gabriela Lima' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await waitFor(async () => expect((await servicos.usuarios.obter('u1')).status).toBe('INATIVO'))
    expect(await screen.findByRole('status')).toHaveTextContent(/inativado/)
    expect(await screen.findByRole('switch', { name: 'Ativar Gabriela Lima' })).toHaveAttribute('aria-checked', 'false')
  })

  it('clicar no switch de um usuário inativo reativa na hora', async () => {
    const { usuario } = renderizarNaRota(rotas, '/usuarios')
    await usuario.click(await screen.findByRole('switch', { name: 'Ativar Helena Costa' }))
    await waitFor(async () => expect((await servicos.usuarios.obter('u3')).status).toBe('ATIVO'))
    expect(await screen.findByRole('status')).toHaveTextContent(/reativado/)
    expect(await screen.findByRole('switch', { name: 'Inativar Helena Costa' })).toHaveAttribute('aria-checked', 'true')
  })

  it('a ordem (por nome) não muda ao ativar/inativar um usuário', async () => {
    const { usuario } = renderizarNaRota(rotas, '/usuarios')
    const nomes = () => screen.getAllByRole('rowheader').map((th) => th.textContent)
    await waitFor(() => expect(nomes()).toEqual(['Gabriela Lima', 'Helena Costa', 'Rafael Tavares']))

    await usuario.click(screen.getByRole('switch', { name: 'Inativar Gabriela Lima' }))
    await waitFor(async () => expect((await servicos.usuarios.obter('u1')).status).toBe('INATIVO'))
    expect(nomes()).toEqual(['Gabriela Lima', 'Helena Costa', 'Rafael Tavares'])
  })
})
