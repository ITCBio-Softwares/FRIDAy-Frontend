import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Produtos from './Produtos'
import Usuarios from './Usuarios'
import { servicos } from '../api/servicos'
import { renderizarNaRota } from '../testes/utilitarios'

const statusDoProduto = async (id) => (await servicos.produtos.listar()).find((p) => p.id === id).status
const prioridadeDoProduto = async (id) => (await servicos.produtos.listar()).find((p) => p.id === id).prioridade

describe('Produtos: troca de status com confirmação', () => {
  const rotas = [<Route key="p" path="/produtos" element={<Produtos />} />]

  async function abrirMenuDeStatus(usuario) {
    await screen.findByText('Relatório de bioprospecção')
    await usuario.click(screen.getByRole('button', { name: 'Real' }))
    await usuario.click(screen.getByRole('button', { name: 'Alterar status de Relatório de bioprospecção' }))
  }
  // as opções ficam num center peek (dialog) e cada uma tem o ícone; a atual traz o texto "atual"
  const opcao = (nome) => within(screen.getByRole('dialog')).getByRole('button', { name: new RegExp(`^${nome}`) })

  it('a escolha abre num center peek com um ícone em cada opção e o valor atual marcado', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    const peek = screen.getByRole('dialog')
    expect(within(peek).getByText('Alterar status')).toBeInTheDocument()
    expect(within(peek).getByText('Relatório de bioprospecção')).toBeInTheDocument()
    const opcoes = within(peek).getAllByRole('button').filter((b) => b.textContent !== 'Cancelar')
    expect(opcoes).toHaveLength(5)
    for (const o of opcoes) expect(o.querySelector('span[aria-hidden="true"]')).not.toBeNull() // ícone da opção
    expect(opcao('Em Andamento')).toHaveAttribute('aria-current', 'true')
    await usuario.click(within(peek).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Esc fecha o center peek sem escolher', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('escolher um status abre o diálogo e NÃO grava antes de confirmar', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    await usuario.click(opcao('Entregue'))

    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Alterar o status?')).toBeInTheDocument()
    expect(within(dialogo).getByText(/passará de Em Andamento para Entregue/)).toBeInTheDocument()
    expect(await statusDoProduto('pr1')).toBe('EM_ANDAMENTO')
  })

  it('cancelar fecha o diálogo e não altera nada', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    await usuario.click(opcao('Entregue'))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await statusDoProduto('pr1')).toBe('EM_ANDAMENTO')
  })

  it('confirmar grava o novo status e avisa', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    await usuario.click(opcao('Entregue'))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirmar alteração' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await statusDoProduto('pr1')).toBe('ENTREGUE')
    expect(await screen.findByRole('status')).toHaveTextContent(/atualizado/)
  })

  it('escolher o valor atual não abre diálogo', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    await usuario.click(opcao('Em Andamento'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('a prioridade (aba Planejado) também pede confirmação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await screen.findByText('Relatório de bioprospecção')
    await usuario.click(screen.getByRole('button', { name: 'Alterar prioridade de Relatório de bioprospecção' }))
    await usuario.click(opcao('Baixa'))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Alterar a prioridade?')).toBeInTheDocument()
    expect(await prioridadeDoProduto('pr1')).toBe('ALTA')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar alteração' }))
    await waitFor(async () => expect(await prioridadeDoProduto('pr1')).toBe('BAIXA'))
  })

  it('Esc fecha o diálogo sem gravar', async () => {
    const { usuario } = renderizarNaRota(rotas, '/produtos')
    await abrirMenuDeStatus(usuario)
    await usuario.click(opcao('Entregue'))
    await screen.findByRole('alertdialog')
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await statusDoProduto('pr1')).toBe('EM_ANDAMENTO')
  })
})

describe('Usuários: inativar e reativar com confirmação', () => {
  const rotas = [<Route key="u" path="/usuarios" element={<Usuarios />} />]

  it('inativar pede confirmação e só grava ao confirmar', async () => {
    const { usuario } = renderizarNaRota(rotas, '/usuarios')
    await usuario.click(await screen.findByRole('button', { name: 'Alterar status de Gabriela Lima' }))
    const peek = screen.getByRole('dialog')
    expect(within(peek).getByRole('button', { name: /^Ativo/ })).toHaveAttribute('aria-current', 'true')
    await usuario.click(within(peek).getByRole('button', { name: /^Inativo/ }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Inativar usuário?')).toBeInTheDocument()
    expect(within(dialogo).getByText(/perderá o acesso/)).toBeInTheDocument()
    expect((await servicos.usuarios.obter('u1')).status).toBe('ATIVO')

    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect((await servicos.usuarios.obter('u1')).status).toBe('ATIVO')

    await usuario.click(screen.getByRole('button', { name: 'Alterar status de Gabriela Lima' }))
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Inativo/ }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Inativar' }))
    await waitFor(async () => expect((await servicos.usuarios.obter('u1')).status).toBe('INATIVO'))
  })

  it('reativar também pede confirmação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/usuarios')
    await usuario.click(await screen.findByRole('button', { name: 'Alterar status de Helena Costa' }))
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Ativo/ }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Reativar usuário?')).toBeInTheDocument()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Reativar' }))
    await waitFor(async () => expect((await servicos.usuarios.obter('u3')).status).toBe('ATIVO'))
  })

  it('escolher o status atual não abre confirmação', async () => {
    const { usuario } = renderizarNaRota(rotas, '/usuarios')
    await usuario.click(await screen.findByRole('button', { name: 'Alterar status de Gabriela Lima' }))
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Ativo/ }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
