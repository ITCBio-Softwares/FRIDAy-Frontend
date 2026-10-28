import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Responsaveis from '../../pages/Responsaveis'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../suporte/utilitarios'
import { logarComoGabriela } from '../suporte/sessao'

const rotas = [<Route key="r" path="/responsaveis" element={<Responsaveis />} />]

// Fixtures (src/api/mock/fixtures.js): r1 Marina Albuquerque, r2 Dr. André Santos (sem e-mail), r3 Rafael Tavares,
// r4 Helena Costa e r5 Paulo Antigo (inativo). r1 coordena o projeto p1 e atua na etapa e1.
const abrir = async () => {
  logarComoGabriela()
  const ctx = renderizarNaRota(rotas, '/responsaveis')
  const tabela = await screen.findByRole('table', { name: 'Responsáveis cadastrados' })
  return { ...ctx, tabela }
}

describe('Responsáveis: tabela ligada ao Backend (/responsaveis)', () => {
  it('lista os ativos em ordem alfabética, com "—" para quem não tem e-mail, e esconde os inativos', async () => {
    const { tabela } = await abrir()
    const nomes = within(tabela)
      .getAllByRole('rowheader')
      .map((c) => c.textContent)
    expect(nomes).toEqual(['Dr. André Santos', 'Helena Costa', 'Marina Albuquerque', 'Rafael Tavares'])
    const linha = within(tabela).getByRole('rowheader', { name: 'Dr. André Santos' }).closest('tr')
    expect(within(linha).getByText('—')).toBeInTheDocument()
    expect(within(tabela).queryByRole('rowheader', { name: /Paulo Antigo/ })).not.toBeInTheDocument()
  })

  it('"Mostrar inativos" junta os inativos à lista, marcados', async () => {
    const { usuario, tabela } = await abrir()
    await usuario.click(screen.getByRole('checkbox', { name: 'Mostrar inativos' }))
    const linha = (await within(tabela).findByRole('rowheader', { name: /Paulo Antigo/ })).closest('tr')
    expect(within(linha).getByText('Inativo')).toBeInTheDocument()
    expect(within(linha).getByRole('button', { name: 'Reativar Paulo Antigo' })).toBeInTheDocument()
  })

  it('adiciona uma pessoa (POST), que aparece na tabela e fica gravada no Backend', async () => {
    const { usuario, tabela } = await abrir()
    await usuario.type(screen.getByLabelText('Nome do novo responsável'), 'Ana Souza')
    await usuario.type(screen.getByLabelText('E-mail do novo responsável'), 'Ana.Souza@UFPE.br')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))

    const linha = (await within(tabela).findByRole('rowheader', { name: 'Ana Souza' })).closest('tr')
    expect(within(linha).getByText('ana.souza@ufpe.br')).toBeInTheDocument() // o Backend grava o e-mail em minúsculas
    expect(screen.getByLabelText('Nome do novo responsável')).toHaveValue('')
    expect((await servicos.responsaveis.listar()).map((r) => r.nome)).toContain('Ana Souza')
  })

  it('não adiciona sem nome nem com e-mail inválido; e-mail repetido é recusado pelo Backend (400)', async () => {
    const { usuario } = await abrir()
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(await screen.findByText('Informe o nome')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nome do novo responsável'), 'Bruno')
    await usuario.type(screen.getByLabelText('E-mail do novo responsável'), 'sem-arroba')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()

    // inativo (não está na lista da tela): só o Backend sabe que o e-mail já existe
    await usuario.clear(screen.getByLabelText('E-mail do novo responsável'))
    await usuario.type(screen.getByLabelText('E-mail do novo responsável'), 'paulo.antigo@itcbio.org')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(await screen.findByText(/Já existe responsável cadastrado com o e-mail 'paulo.antigo@itcbio.org'/)).toBeInTheDocument()
    expect((await servicos.responsaveis.listar()).map((r) => r.nome)).not.toContain('Bruno')
  })

  it('edita nome e e-mail (PUT) e o nome novo vira o do coordenador dos projetos dele', async () => {
    const { usuario } = await abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Editar Marina Albuquerque' }))
    const nome = screen.getByLabelText('Nome de Marina Albuquerque')
    expect(nome).toHaveValue('Marina Albuquerque')
    await usuario.clear(nome)
    await usuario.type(nome, 'Marina Albuquerque Lima')
    await usuario.click(screen.getByRole('button', { name: 'Salvar Marina Albuquerque' }))

    const linha = (await screen.findByRole('rowheader', { name: 'Marina Albuquerque Lima' })).closest('tr')
    expect(within(linha).getByText('marina.albuquerque@itcbio.org')).toBeInTheDocument()
    expect((await servicos.projetos.obter('p1')).coordenador).toBe('Marina Albuquerque Lima') // propagado pelo Backend
  })

  it('cancelar a edição descarta o que foi digitado', async () => {
    const { usuario } = await abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Editar Rafael Tavares' }))
    await usuario.type(screen.getByLabelText('Nome de Rafael Tavares'), ' XYZ')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar edição de Rafael Tavares' }))
    expect(await screen.findByRole('rowheader', { name: 'Rafael Tavares' })).toBeInTheDocument()
  })

  it('"Inativar" tira a pessoa da lista (PUT ativo=false) e "Reativar" a traz de volta', async () => {
    const { usuario, tabela } = await abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Inativar Rafael Tavares' }))
    await waitFor(() => expect(within(tabela).queryByRole('rowheader', { name: 'Rafael Tavares' })).not.toBeInTheDocument())
    expect((await servicos.responsaveis.listarInativos()).map((r) => r.nome)).toContain('Rafael Tavares')

    await usuario.click(screen.getByRole('checkbox', { name: 'Mostrar inativos' }))
    await usuario.click(await screen.findByRole('button', { name: 'Reativar Rafael Tavares' }))
    await waitFor(async () => expect((await servicos.responsaveis.listar()).map((r) => r.nome)).toContain('Rafael Tavares'))
  })

  it('remove só depois de confirmar (DELETE) e desfaz as ligações com etapas e projetos', async () => {
    const { usuario, tabela } = await abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Remover Marina Albuquerque' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    expect(within(tabela).getByRole('rowheader', { name: 'Marina Albuquerque' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Remover Marina Albuquerque' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remover' }))
    await waitFor(() => expect(within(tabela).queryByRole('rowheader', { name: 'Marina Albuquerque' })).not.toBeInTheDocument())
    expect((await servicos.etapas.obter('e1')).responsaveis.map((r) => r.nome)).toEqual(['Dr. André Santos'])
    expect((await servicos.projetos.obter('p1')).coordenadorId).toBeNull()
  })
})
