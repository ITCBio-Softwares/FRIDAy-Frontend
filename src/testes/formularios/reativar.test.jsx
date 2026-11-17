import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Financiadores from '../../pages/Financiadores'
import Contas from '../../pages/Contas'
import Projetos from '../../pages/Projetos'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// "Excluir" só inativa o registro: o botão é "Inativar", a lista tem "Mostrar inativos" e o cartão de um registro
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

// O backend não abre financiador nem projeto inativos (GET/PUT dão 404): a volta é o botão "Reativar" no cartão, que chama
// `POST /recurso/{id}/reativar`. A conta ainda abre inativa, mas também se reativa pelo cartão.
describe('Reativar', () => {
  it('financiador inativo: o cartão tem "Reativar" no lugar do lápis, pede confirmação e o devolve às listas', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Reativável', sigla: 'FIN-RE' })
    await servicos.financiadores.remover(criado.id)
    const { usuario } = renderizarNaRota(rotas, '/financiadores?inativos=1')
    const cartao = (await screen.findByText('Fomento Reativável')).closest('article')
    expect(within(cartao).queryByRole('button', { name: /^Editar/ })).not.toBeInTheDocument()

    await usuario.click(within(cartao).getByRole('button', { name: 'Reativar Fomento Reativável' }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Financiador reativado'))
    expect((await servicos.financiadores.listar()).some((f) => f.id === criado.id)).toBe(true)
    const reaberto = (await screen.findByText('Fomento Reativável')).closest('article')
    expect(within(reaberto).queryByText('Inativo')).not.toBeInTheDocument()
    expect(within(reaberto).getByRole('button', { name: 'Editar Fomento Reativável' })).toBeInTheDocument()
  })

  it('reativar o financiador reativa as contas que caíram junto com ele', async () => {
    const financiador = await servicos.financiadores.criar({ nome: 'Fomento com Contas', sigla: 'FCC' })
    const conta = await servicos.contas.criar({ nome: 'Conta em Cascata', financiadorId: financiador.id })
    await servicos.financiadores.remover(financiador.id)
    expect((await servicos.contas.listar()).some((c) => c.id === conta.id)).toBe(false)
    await servicos.financiadores.reativar(financiador.id)
    expect((await servicos.contas.listar()).some((c) => c.id === conta.id)).toBe(true)
  })

  it('projeto inativo: o cartão tem "Reativar" (sem abrir o detalhe) e reativa também o financiador inativo', async () => {
    const financiador = await servicos.financiadores.criar({ nome: 'Fomento do Projeto', sigla: 'FDP' })
    const projeto = await servicos.projetos.criar({ nome: 'Projeto Reativável', financiadorId: financiador.id, instituicao: 'UFPE' })
    await servicos.projetos.remover(projeto.id)
    await servicos.financiadores.atualizar(financiador.id, { ativo: false }) // `remover` seria barrado: o projeto ainda conta
    const { usuario } = renderizarNaRota(rotas, '/projetos?inativos=1')
    const cartao = await screen.findByRole('button', { name: /Ver detalhes do projeto Projeto Reativável/ })
    expect(within(cartao).queryByRole('button', { name: /^Editar/ })).not.toBeInTheDocument()

    await usuario.click(within(cartao).getByRole('button', { name: 'Reativar Projeto Reativável' }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Projeto reativado'))
    expect(screen.queryByText('Detalhe do projeto')).not.toBeInTheDocument() // o clique não navegou
    expect((await servicos.projetos.listar()).some((p) => p.id === projeto.id)).toBe(true)
    expect((await servicos.financiadores.listar()).some((f) => f.id === financiador.id)).toBe(true)
  })

  it('conta de financiador inativo: o backend recusa e a mensagem aparece em diálogo', async () => {
    const financiador = await servicos.financiadores.criar({ nome: 'Fomento Parado', sigla: 'FPA' })
    const conta = await servicos.contas.criar({ nome: 'Conta Presa', financiadorId: financiador.id })
    await servicos.contas.remover(conta.id)
    await servicos.financiadores.remover(financiador.id)
    const { usuario } = renderizarNaRota(rotas, '/contas?inativos=1')
    const cartao = (await screen.findByText('Conta Presa')).closest('article')
    await usuario.click(within(cartao).getByRole('button', { name: 'Reativar Conta Presa' }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reativar' }))
    const aviso = await screen.findByRole('alertdialog')
    expect(aviso).toHaveTextContent("Você precisa primeiro restaurar o Financiador 'Fomento Parado'")
    await usuario.click(within(aviso).getByRole('button', { name: 'Entendi' }))
    expect(within(cartao).getByText('Inativa')).toBeInTheDocument()
  })

  it('o backend não abre financiador nem projeto inativos: a tela de edição explica e aponta o caminho', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Fechado', sigla: 'FFE' })
    await servicos.financiadores.remover(criado.id)
    renderizarNaRota(rotas, `/financiadores/${criado.id}/editar`)
    expect(await screen.findByText('Registro não encontrado')).toBeInTheDocument()
    expect(screen.getByText(/estar inativo/)).toBeInTheDocument()
  })

  it('a conta inativa ainda abre no formulário, e o "Reativar" dele usa a rota de reativação', async () => {
    const financiador = await servicos.financiadores.criar({ nome: 'Fomento Aberto', sigla: 'FAB' })
    const conta = await servicos.contas.criar({ nome: 'Conta Reabrível', financiadorId: financiador.id })
    await servicos.contas.remover(conta.id)
    const { usuario } = renderizarNaRota(rotas, `/contas/${conta.id}/editar`)
    expect(await screen.findByText(/Este registro está inativo/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Inativar' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Reativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('reativado'))
    expect((await servicos.contas.listar()).some((c) => c.id === conta.id)).toBe(true)
  })

  it('um registro ativo não mostra o aviso nem o "Reativar"', async () => {
    const criado = await servicos.contas.criar({ nome: 'Conta Ativa', financiadorId: 'f1' })
    renderizarNaRota(rotas, `/contas/${criado.id}/editar`)
    expect(await screen.findByRole('button', { name: 'Inativar' })).toBeInTheDocument()
    expect(screen.queryByText(/Este registro está inativo/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reativar' })).not.toBeInTheDocument()
  })
})

describe('diálogo do Reativar', () => {
  it('abre fora do cartão esmaecido (no body), para não herdar a transparência dele', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Fomento Esmaecido', sigla: 'FES' })
    await servicos.financiadores.remover(criado.id)
    const { usuario } = renderizarNaRota(rotas, '/financiadores?inativos=1')
    const cartao = (await screen.findByText('Fomento Esmaecido')).closest('article')
    await usuario.click(within(cartao).getByRole('button', { name: 'Reativar Fomento Esmaecido' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(cartao).not.toContainElement(dialogo)
  })
})
