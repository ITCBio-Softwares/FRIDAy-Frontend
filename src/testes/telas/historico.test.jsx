import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Historico from '../../pages/Historico'
import { renderizarNaRota } from '../suporte/utilitarios'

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

  it('filtra por intervalo de datas (inclusive nas duas pontas)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/historico')
    await screen.findByRole('table')
    const de = screen.getByLabelText('De')
    const ate = screen.getByLabelText('Até')

    await usuario.type(de, '2026-09-03')
    expect(screen.queryByText('Cadastrou o projeto Alfa')).not.toBeInTheDocument()
    expect(screen.getByText('Exportou a relação de usuários')).toBeInTheDocument()

    await usuario.clear(de)
    await usuario.type(ate, '2026-09-02')
    expect(screen.getByText('Cadastrou o projeto Alfa')).toBeInTheDocument()
    expect(screen.queryByText('Exportou a relação de usuários')).not.toBeInTheDocument()
  })
})
