import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { renderizarNaRota } from '../suporte/utilitarios'

const destinos = [
  <Route key="proj" path="/projetos" element={<div>Tela de projetos</div>} />,
  <Route key="fin" path="/financiadores" element={<div>Tela de financiadores</div>} />,
]

describe('formulário de projeto em seções', () => {
  it('tem três seções com título e um índice com um botão para cada uma', async () => {
    renderizarNaRota(destinos, '/projetos/novo')
    const indice = await screen.findByRole('navigation', { name: 'Seções do formulário' })
    for (const titulo of ['Dados do projeto', 'Etapas financeiras', 'Limiares de alerta']) {
      expect(within(indice).getByRole('button', { name: titulo })).toBeInTheDocument()
      expect(screen.getByRole('region', { name: titulo })).toBeInTheDocument()
    }
    // os campos ficam dentro da seção certa
    expect(
      within(screen.getByRole('region', { name: 'Dados do projeto' })).getByRole('textbox', { name: /Nome oficial/ })
    ).toBeInTheDocument()
  })

  it('depois de tentar salvar, o índice mostra quantos erros a seção tem', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/novo')
    await screen.findByRole('navigation', { name: 'Seções do formulário' })
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('button', { name: 'Dados do projeto: 1 erro' })).toBeInTheDocument() // só o nome é obrigatório
    expect(screen.getByRole('button', { name: 'Etapas financeiras' })).toBeInTheDocument() // sem erro: nome simples
  })
})

describe('validação ao sair do campo', () => {
  it('o erro aparece quando a pessoa sai do campo, sem esperar o botão Salvar', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    const nome = await screen.findByRole('textbox', { name: /Nome do financiador/ })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await usuario.click(nome)
    await usuario.tab() // sai do campo obrigatório vazio
    await waitFor(() => expect(nome).toHaveAttribute('aria-invalid', 'true'))
  })

  it('o erro some quando o campo passa a ser válido e a pessoa sai dele de novo', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    const nome = await screen.findByRole('textbox', { name: /Nome do financiador/ })
    await usuario.click(nome)
    await usuario.tab()
    await waitFor(() => expect(nome).toHaveAttribute('aria-invalid', 'true'))
    await usuario.type(nome, 'Fomento Novo')
    expect(nome).not.toHaveAttribute('aria-invalid', 'true') // digitar já limpa o erro
  })

  it('sair de um campo não mostra os erros dos outros campos', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    const nome = await screen.findByRole('textbox', { name: /Nome do financiador/ })
    await usuario.type(nome, 'Fomento Novo')
    await usuario.tab()
    expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0)
  })
})
