import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Configuracoes from './Configuracoes'
import { CHAVE_HORAS_TOKEN, CHAVE_TEMA } from '../data/preferencias'
import { CHAVE_RESPONSAVEIS, lerResponsaveis } from '../data/responsaveis'
import { renderizarNaRota } from '../suporte-testes/utilitarios'

const rotas = [<Route key="c" path="/configuracoes" element={<Configuracoes />} />]

describe('Configurações: aparência', () => {
  it('troca o tema, aplica na página e lembra a escolha', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    const grupo = await screen.findByRole('radiogroup', { name: 'Tema do sistema' })
    expect(within(grupo).getByRole('radio', { name: 'Claro' })).toHaveAttribute('aria-checked', 'true')

    await usuario.click(within(grupo).getByRole('radio', { name: 'Escuro' }))
    expect(within(grupo).getByRole('radio', { name: 'Escuro' })).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.tema).toBe('escuro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro')
  })
})

describe('Configurações: validade do token', () => {
  it('começa em 9 horas e salva um novo valor', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    const campo = await screen.findByLabelText('Validade do token (horas)')
    expect(campo).toHaveValue(9)
    await usuario.clear(campo)
    await usuario.type(campo, '24')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Validade do token salva')
    expect(localStorage.getItem(CHAVE_HORAS_TOKEN)).toBe('24')
  })

  it('recusa valor fora do intervalo e não grava', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    const campo = await screen.findByLabelText('Validade do token (horas)')
    await usuario.clear(campo)
    await usuario.type(campo, '500')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText(/O máximo é 168 horas/)).toBeInTheDocument()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(localStorage.getItem(CHAVE_HORAS_TOKEN)).toBeNull()
  })
})

describe('Configurações: tabela de responsáveis', () => {
  const adicionar = async (usuario, nome, email = '') => {
    await usuario.type(screen.getByLabelText('Nome do novo responsável'), nome)
    if (email) await usuario.type(screen.getByLabelText('E-mail do novo responsável'), email)
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))
  }

  it('começa vazia', async () => {
    renderizarNaRota(rotas, '/configuracoes')
    expect(await screen.findByText('Nenhum responsável cadastrado ainda.')).toBeInTheDocument()
  })

  it('adiciona uma pessoa, mostra na tabela e guarda no navegador', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    await screen.findByText('Nenhum responsável cadastrado ainda.')
    await adicionar(usuario, 'Marina Albuquerque', 'marina@itcbio.org')

    const tabela = await screen.findByRole('table', { name: 'Responsáveis cadastrados' })
    const linha = within(tabela).getByRole('rowheader', { name: 'Marina Albuquerque' }).closest('tr')
    expect(within(linha).getByText('marina@itcbio.org')).toBeInTheDocument()
    expect(screen.getByLabelText('Nome do novo responsável')).toHaveValue('')
    expect(lerResponsaveis().map((r) => r.nome)).toEqual(['Marina Albuquerque'])
  })

  it('mantém a ordem alfabética e aceita pessoa sem e-mail', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    await screen.findByText('Nenhum responsável cadastrado ainda.')
    await adicionar(usuario, 'Zélia Prado')
    await adicionar(usuario, 'Ana Souza', 'ana@itcbio.org')
    const nomes = within(await screen.findByRole('table')).getAllByRole('rowheader').map((c) => c.textContent)
    expect(nomes).toEqual(['Ana Souza', 'Zélia Prado'])
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('não adiciona sem nome, com e-mail inválido ou e-mail repetido', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    await screen.findByText('Nenhum responsável cadastrado ainda.')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(await screen.findByText('Informe o nome')).toBeInTheDocument()

    await adicionar(usuario, 'Bruno', 'sem-arroba')
    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(lerResponsaveis()).toEqual([])

    await usuario.clear(screen.getByLabelText('E-mail do novo responsável'))
    await usuario.type(screen.getByLabelText('E-mail do novo responsável'), 'bruno@itcbio.org')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar' }))
    await screen.findByRole('rowheader', { name: 'Bruno' })

    await adicionar(usuario, 'Outro Bruno', 'BRUNO@itcbio.org')
    expect(await screen.findByText('Este e-mail já está cadastrado')).toBeInTheDocument()
    expect(lerResponsaveis()).toHaveLength(1)
  })

  it('edita nome e e-mail de uma pessoa', async () => {
    localStorage.setItem(CHAVE_RESPONSAVEIS, JSON.stringify([{ id: 'r1', nome: 'Ana Souza', email: 'ana@itcbio.org' }]))
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    await usuario.click(await screen.findByRole('button', { name: 'Editar Ana Souza' }))
    const nome = screen.getByLabelText('Nome de Ana Souza')
    expect(nome).toHaveValue('Ana Souza')
    await usuario.clear(nome)
    await usuario.type(nome, 'Ana Souza Lima')
    const email = screen.getByLabelText('E-mail de Ana Souza')
    await usuario.clear(email)
    await usuario.type(email, 'ana.lima@itcbio.org')
    await usuario.click(screen.getByRole('button', { name: 'Salvar Ana Souza' }))

    const linha = (await screen.findByRole('rowheader', { name: 'Ana Souza Lima' })).closest('tr')
    expect(within(linha).getByText('ana.lima@itcbio.org')).toBeInTheDocument()
    expect(lerResponsaveis()).toEqual([{ id: 'r1', nome: 'Ana Souza Lima', email: 'ana.lima@itcbio.org' }])
  })

  it('cancelar a edição descarta o que foi digitado', async () => {
    localStorage.setItem(CHAVE_RESPONSAVEIS, JSON.stringify([{ id: 'r1', nome: 'Ana Souza', email: '' }]))
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    await usuario.click(await screen.findByRole('button', { name: 'Editar Ana Souza' }))
    await usuario.type(screen.getByLabelText('Nome de Ana Souza'), ' XYZ')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar edição de Ana Souza' }))
    expect(await screen.findByRole('rowheader', { name: 'Ana Souza' })).toBeInTheDocument()
  })

  it('remove só depois de confirmar', async () => {
    localStorage.setItem(CHAVE_RESPONSAVEIS, JSON.stringify([{ id: 'r1', nome: 'Ana Souza', email: '' }]))
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    await usuario.click(await screen.findByRole('button', { name: 'Remover Ana Souza' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('rowheader', { name: 'Ana Souza' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Remover Ana Souza' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remover' }))
    expect(await screen.findByText('Nenhum responsável cadastrado ainda.')).toBeInTheDocument()
    expect(lerResponsaveis()).toEqual([])
  })
})
