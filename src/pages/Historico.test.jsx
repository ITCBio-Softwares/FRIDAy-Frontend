import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Historico from './Historico'
import { renderizarNaRota } from '../suporte-testes/utilitarios'

const rotas = [<Route key="h" path="/historico" element={<Historico />} />]

// Fixtures (src/api/mock/fixtures.js): ativ-1 é de Gabriela Lima (u1), ativ-2 de Helena Costa (u3).
describe('Histórico de atividades', () => {
  it('lista as atividades, das mais recentes para as mais antigas, com o nome do usuário', async () => {
    renderizarNaRota(rotas, '/historico')
    const tabela = await screen.findByRole('table', { name: /histórico de atividades/i })
    const linhas = within(tabela).getAllByRole('row').slice(1)
    expect(linhas).toHaveLength(2)
    expect(linhas[0]).toHaveTextContent('Helena Costa')
    expect(linhas[0]).toHaveTextContent('03/09/2026 14:30')
    expect(linhas[1]).toHaveTextContent('Gabriela Lima')
    expect(linhas[1]).toHaveTextContent('Cadastrou o projeto Alfa')
  })

  it('filtra por usuário e por ação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/historico')
    await screen.findByRole('table')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Filtrar por usuário' }), 'u1')
    expect(screen.queryByText('Exportou a relação de usuários')).not.toBeInTheDocument()
    expect(screen.getByText('Cadastrou o projeto Alfa')).toBeInTheDocument()

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Filtrar por ação' }), 'EXPORTOU')
    expect(await screen.findByText('Nenhuma atividade encontrada.')).toBeInTheDocument()
  })
})
