// Roles de acessibilidade: tabelas de verdade (table) e formulários (form/search) no lugar de div com aparência.
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Usuarios from '../pages/Usuarios'
import Projetos from '../pages/Projetos'
import Financiadores from '../pages/Financiadores'
import { FORM_SPECS } from '../forms/formSpecs'
import { renderizarNaRota } from '../testes/utilitarios'

describe('tabela de usuários (role table)', () => {
  const rotas = [<Route key="u" path="/usuarios" element={<Usuarios />} />]

  it('é uma tabela com legenda, cabeçalhos de coluna e cabeçalho de linha', async () => {
    renderizarNaRota(rotas, '/usuarios')
    const tabela = await screen.findByRole('table', { name: 'Usuários cadastrados' })
    const cabecalhos = within(tabela).getAllByRole('columnheader').map((c) => c.textContent)
    expect(cabecalhos).toEqual(['Nome', 'E-mail', 'Status', 'Ações'])
    expect(within(tabela).getAllByRole('columnheader')[0]).toHaveAttribute('scope', 'col')
    expect(within(tabela).getByRole('rowheader', { name: 'Gabriela Lima' })).toBeInTheDocument()
    // 1 linha de cabeçalho + 3 usuários
    expect(within(tabela).getAllByRole('row')).toHaveLength(4)
  })

  it('cada linha tem as células e os botões de ação dentro dela', async () => {
    renderizarNaRota(rotas, '/usuarios')
    const linha = (await screen.findByRole('rowheader', { name: 'Gabriela Lima' })).closest('tr')
    expect(within(linha).getByRole('cell', { name: 'gabriela@exemplo.org' })).toBeInTheDocument()
    expect(within(linha).getByText('Ativo')).toBeInTheDocument()
    expect(within(linha).getByRole('button', { name: 'Editar Gabriela Lima' })).toBeInTheDocument()
    expect(within(linha).getByRole('button', { name: 'Alterar status de Gabriela Lima' })).toBeInTheDocument()
  })

  it('não há tabela enquanto os dados carregam (só depois que chegam)', async () => {
    renderizarNaRota(rotas, '/usuarios')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    await screen.findByRole('table')
  })
})

describe('formulários de busca (role search)', () => {
  it('projetos: busca e filtro de financiador estão dentro de um search', async () => {
    renderizarNaRota([<Route key="p" path="/projetos" element={<Projetos />} />], '/projetos')
    const busca = await screen.findByRole('search', { name: 'Filtrar projetos' })
    expect(within(busca).getByRole('searchbox')).toBeInTheDocument()
    expect(within(busca).getByRole('combobox', { name: 'Financiador' })).toBeInTheDocument()
  })

  it('financiadores: a busca é um search e Enter não recarrega a página', async () => {
    const { usuario } = renderizarNaRota([<Route key="f" path="/financiadores" element={<Financiadores />} />], '/financiadores')
    await screen.findAllByRole('article')
    const busca = screen.getByRole('search', { name: 'Buscar financiadores' })
    await usuario.type(within(busca).getByRole('searchbox'), 'bnb{Enter}')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
  })
})

describe('formulários de cadastro (role form)', () => {
  it('cada tela de formulário tem um form com o título como nome acessível', () => {
    for (const [chave, spec] of Object.entries(FORM_SPECS)) {
      const { unmount } = renderizarNaRota([], `/${spec.recurso}/novo`)
      expect(screen.getByRole('form', { name: spec.titulo }), chave).toBeInTheDocument()
      unmount()
    }
  })

  it('todo campo tem rótulo associado e os obrigatórios são marcados', () => {
    renderizarNaRota([], '/projetos/novo')
    const form = screen.getByRole('form', { name: 'Novo Projeto' })
    const nome = within(form).getByRole('textbox', { name: /Nome oficial/ })
    expect(nome).toHaveAttribute('aria-required', 'true')
    expect(within(form).getByRole('spinbutton', { name: /Valor orçado/ })).toBeInTheDocument()
    expect(within(form).getByRole('checkbox', { name: 'Projeto ativo' })).toBeChecked()
    // a lista de status é suspensa: fechada, mostra o valor padrão; as opções só aparecem ao clicar
    expect(within(form).getByRole('button', { name: /Status/ })).toHaveTextContent('Em Processo')
    expect(within(form).queryByRole('group', { name: 'Status' })).not.toBeInTheDocument()
  })

  it('a lista suspensa de status abre ao clicar, marca várias opções e fecha com Esc', async () => {
    const { usuario } = renderizarNaRota([], '/projetos/novo')
    const botao = screen.getByRole('button', { name: /Status/ })
    await usuario.click(botao)
    const grupo = screen.getByRole('group', { name: 'Status' })
    expect(within(grupo).getByRole('checkbox', { name: 'Em Processo' })).toBeChecked()
    await usuario.click(within(grupo).getByRole('checkbox', { name: 'Em Execução' }))
    expect(botao).toHaveTextContent('Em Execução')
    expect(botao).toHaveTextContent('Em Processo')
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Status' })).not.toBeInTheDocument()
  })

  it('o erro de um campo fica ligado a ele (aria-describedby)', async () => {
    const { usuario } = renderizarNaRota([], '/financiadores/novo')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const nome = screen.getByRole('textbox', { name: /Nome do financiador/ })
    expect(nome).toHaveAccessibleDescription('Campo obrigatório')
  })
})
