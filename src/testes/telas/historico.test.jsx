import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Historico from '../../pages/Historico'
import { renderizarNaRota } from '../suporte/utilitarios'
import { tabelas } from '../../api/mock/crud'

const rotas = [<Route key="h" path="/historico" element={<Historico />} />]

// Fixtures (src/api/mock/fixtures.js): log-1 é de Gabriela Lima (u1); log-2 é um alerta do sistema, sem usuário.
describe('Histórico de atividades', () => {
  it('lista os logs, dos mais recentes para os mais antigos, com o autor de cada um', async () => {
    renderizarNaRota(rotas, '/historico')
    const tabela = await screen.findByRole('table', { name: /histórico de atividades/i })
    const linhas = within(tabela).getAllByRole('row').slice(1)
    expect(linhas).toHaveLength(2)
    expect(linhas[0]).toHaveTextContent('Sistema')
    expect(linhas[0]).toHaveTextContent('03/09/2026 14:30')
    expect(linhas[0]).toHaveTextContent('Alerta')
    expect(linhas[0]).toHaveTextContent('Notificações')
    expect(linhas[1]).toHaveTextContent('Gabriela Lima')
  })

  it('mostra "Criou projetos: Alfa" no lugar do nome do enum que o decorator do backend deixa na frase', async () => {
    renderizarNaRota(rotas, '/historico')
    expect(await screen.findByText('Criou projetos: Alfa')).toBeInTheDocument()
  })

  it('mostra "lançamentos" no lugar do nome técnico "deducoes" que o backend escreve na descrição', async () => {
    tabelas.logs.push({
      id: 'log-3', ocorridoEm: '2026-09-02T09:00:00', usuarioId: 'u1', usuarioNome: 'Gabriela Lima', acao: 'CRIOU',
      entidade: 'deducoes', entidadeId: null, descricao: 'Acaoauditoria.criou deducoes: Folha de bolsistas', ipOrigem: null,
    })
    renderizarNaRota(rotas, '/historico')
    expect(await screen.findByText('Criou lançamentos: Folha de bolsistas')).toBeInTheDocument()
  })

  it('mostra rótulos legíveis para as ações Reativação e Alerta resolvido (REATIVOU e RESOLVER_ALERTA do backend)', async () => {
    tabelas.logs.push(
      { id: 'log-4', ocorridoEm: '2026-09-04T09:00:00', usuarioId: 'u1', usuarioNome: 'Gabriela Lima', acao: 'REATIVOU', entidade: 'financiadores', entidadeId: null, descricao: 'Reativou financiadores: Fomento X', ipOrigem: null },
      { id: 'log-5', ocorridoEm: '2026-09-05T09:00:00', usuarioId: null, usuarioNome: null, acao: 'RESOLVER_ALERTA', entidade: 'NOTIFICACAO', entidadeId: null, descricao: 'Monitoramento encerrado pela conclusão de ETAPA', ipOrigem: null }
    )
    renderizarNaRota(rotas, '/historico')
    const tabela = await screen.findByRole('table', { name: /histórico de atividades/i })
    const linhas = within(tabela).getAllByRole('row')
    expect(linhas.some((l) => l.textContent.includes('Reativação') && l.textContent.includes('Fomento X'))).toBe(true)
    expect(linhas.some((l) => l.textContent.includes('Alerta resolvido'))).toBe(true)
    expect(within(tabela).queryByText('REATIVOU')).not.toBeInTheDocument()
    expect(within(tabela).queryByText('RESOLVER_ALERTA')).not.toBeInTheDocument()
  })

  it('filtra por usuário e por ação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/historico')
    await screen.findByRole('table')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Filtrar por usuário' }), 'u1')
    expect(screen.queryByText('Alerta disparado')).not.toBeInTheDocument()
    expect(screen.getByText('Criou projetos: Alfa')).toBeInTheDocument()

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Filtrar por ação' }), 'EXPORTOU')
    expect(await screen.findByText('Nenhuma atividade encontrada.')).toBeInTheDocument()
  })

  it('filtra por intervalo de datas (inclusive nas duas pontas)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/historico')
    await screen.findByRole('table')
    const de = screen.getByLabelText('De')
    const ate = screen.getByLabelText('Até')

    await usuario.type(de, '2026-09-03')
    expect(screen.queryByText('Criou projetos: Alfa')).not.toBeInTheDocument()
    expect(screen.getByText('Alerta disparado')).toBeInTheDocument()

    await usuario.clear(de)
    await usuario.type(ate, '2026-09-02')
    expect(screen.getByText('Criou projetos: Alfa')).toBeInTheDocument()
    expect(screen.queryByText('Alerta disparado')).not.toBeInTheDocument()
  })
})
