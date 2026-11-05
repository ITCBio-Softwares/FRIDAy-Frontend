import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Financiadores from '../../pages/Financiadores'
import Contas from '../../pages/Contas'
import Projetos from '../../pages/Projetos'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// "Excluir" só inativa o registro: o botão é "Inativar", a lista tem "Mostrar inativos" e o formulário de um registro
// inativo tem "Reativar".
const rotas = [
  <Route key="f" path="/financiadores" element={<Financiadores />} />,
  <Route key="c" path="/contas" element={<Contas />} />,
  <Route key="p" path="/projetos" element={<Projetos />} />,
  <Route key="pd" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />,
]

describe('Mostrar inativos', () => {
  it('financiadores: inativos ficam escondidos e voltam com o filtro, com o selo "Inativo"', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Inativável', sigla: 'FIN-IN' })
    await servicos.financiadores.remover(criado.id)
    const { usuario } = renderizarNaRota(rotas, '/financiadores')
    await screen.findAllByRole('article')
    expect(screen.queryByText('Fomento Inativável')).not.toBeInTheDocument()

    await usuario.click(screen.getByRole('checkbox', { name: 'Mostrar inativos' }))
    const cartao = (await screen.findByText('Fomento Inativável')).closest('article')
    expect(within(cartao).getByText('Inativo')).toBeInTheDocument()
    expect(localAtual()).toContain('inativos=1')

    await usuario.click(screen.getByRole('checkbox', { name: 'Mostrar inativos' }))
    await waitFor(() => expect(screen.queryByText('Fomento Inativável')).not.toBeInTheDocument())
  })

  it('contas: o filtro traz as contas inativas', async () => {
    const conta = await servicos.contas.criar({ nome: 'Conta Inativável', financiadorId: 'f1' })
    await servicos.contas.remover(conta.id)
    const { usuario } = renderizarNaRota(rotas, '/contas')
    await screen.findAllByRole('article')
    expect(screen.queryByText('Conta Inativável')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('checkbox', { name: 'Mostrar inativos' }))
    const cartao = (await screen.findByText('Conta Inativável')).closest('article')
    expect(within(cartao).getByText('Inativa')).toBeInTheDocument()
  })

  it('projetos: o filtro traz os projetos inativos, com o selo', async () => {
    const projeto = await servicos.projetos.criar({ nome: 'Projeto Inativável', instituicao: 'UFPE' })
    await servicos.projetos.remover(projeto.id)
    const { usuario } = renderizarNaRota(rotas, '/projetos')
    await screen.findAllByRole('button', { name: /Ver detalhes do projeto/ })
    expect(screen.queryByText('Projeto Inativável')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('checkbox', { name: 'Mostrar inativos' }))
    const cartao = await screen.findByRole('button', { name: /Ver detalhes do projeto Projeto Inativável/ })
    expect(within(cartao).getByText('Inativo')).toBeInTheDocument()
  })
})

describe('Reativar', () => {
  it('o formulário de um registro inativo avisa e tem "Reativar" no lugar de "Inativar"; reativar o devolve às listas', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Reativável', sigla: 'FIN-RE' })
    await servicos.financiadores.remover(criado.id)
    const { usuario } = renderizarNaRota(rotas, `/financiadores/${criado.id}/editar`)
    expect(await screen.findByText(/Este registro está inativo/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Inativar' })).not.toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Reativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('reativado'))
    expect((await servicos.financiadores.listar()).some((f) => f.id === criado.id)).toBe(true)
  })

  it('um registro ativo não mostra o aviso nem o "Reativar"', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Ativo', sigla: 'FIN-AT' })
    renderizarNaRota(rotas, `/financiadores/${criado.id}/editar`)
    expect(await screen.findByRole('button', { name: 'Inativar' })).toBeInTheDocument()
    expect(screen.queryByText(/Este registro está inativo/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reativar' })).not.toBeInTheDocument()
  })
})
