// Acessibilidade — DIÁLOGOS (janelas por cima da tela).
//
// O app abre janelas modais em center peek: o detalhe da rubrica (DetalheRubrica), as confirmações e avisos
// (DialogoConfirmacao, DialogoAviso), os alertas, o seletor de status. Quem usa teclado ou leitor de tela
// depende de quatro garantias, que vêm do hook useModalAcessivel (src/hooks/useModalAcessivel.js) e dos atributos
// de cada diálogo, e estes testes as travam:
//   1. o diálogo tem role="dialog" (ou "alertdialog", para confirmações) + aria-modal e um NOME (o título), e as
//      confirmações têm também DESCRIÇÃO (a mensagem);
//   2. ao abrir, o foco vai para dentro do diálogo, e não fica no conteúdo escondido por trás;
//   3. o Tab fica PRESO dentro dele (do último controle volta ao primeiro, e o contrário com Shift+Tab);
//   4. Esc (ou clicar fora) fecha, e o foco VOLTA ao elemento que abriu o diálogo.
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { renderizarNaRota } from '../suporte/utilitarios'

const rotasProjeto = [<Route key="p" path="/projetos/:id" element={<ProjetoDetalhe />} />]

async function abrirPeekDaRubrica() {
  const resultado = renderizarNaRota(rotasProjeto, '/projetos/p1?aba=financeiro')
  const cartao = await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' })
  await resultado.usuario.click(cartao)
  const dialogo = await screen.findByRole('dialog', { name: 'Reagentes' })
  return { ...resultado, cartao, dialogo }
}

describe('peek da rubrica (role dialog)', () => {
  it('é um diálogo modal com o nome da rubrica', async () => {
    const { dialogo } = await abrirPeekDaRubrica()
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(dialogo).toHaveAccessibleName('Reagentes')
  })

  it('ao abrir, o foco vai para dentro do diálogo', async () => {
    const { dialogo } = await abrirPeekDaRubrica()
    expect(dialogo).toContainElement(document.activeElement)
  })

  it('o Tab fica preso: do último controle volta ao primeiro, e Shift+Tab faz o inverso', async () => {
    const { usuario, dialogo } = await abrirPeekDaRubrica()
    const botoes = within(dialogo).getAllByRole('button')
    const primeiro = botoes[0]
    const ultimo = botoes[botoes.length - 1]
    ultimo.focus()
    await usuario.tab()
    expect(document.activeElement).toBe(primeiro)
    await usuario.tab({ shift: true })
    expect(document.activeElement).toBe(ultimo)
  })

  it('Esc fecha o diálogo e o foco volta ao cartão que o abriu', async () => {
    const { usuario, cartao } = await abrirPeekDaRubrica()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Reagentes' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(cartao)
  })

  it('o botão Fechar também fecha', async () => {
    const { usuario, dialogo } = await abrirPeekDaRubrica()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog', { name: 'Reagentes' })).not.toBeInTheDocument()
  })

  it('a lista de deduções do diálogo tem botões com nome que diz de qual dedução são', async () => {
    const { dialogo } = await abrirPeekDaRubrica()
    expect(within(dialogo).getByRole('button', { name: 'Novo lançamento' })).toBeInTheDocument()
    for (const b of within(dialogo).getAllByRole('button', { name: /Editar lançamento de/ })) expect(b).toHaveAccessibleName(/em Reagentes$/)
  })
})

describe('confirmação de exclusão (role alertdialog)', () => {
  async function abrirConfirmacao() {
    const resultado = renderizarNaRota([], '/financiadores/f1/editar')
    const inativar = await screen.findByRole('button', { name: 'Inativar' })
    await resultado.usuario.click(inativar)
    const dialogo = await screen.findByRole('alertdialog')
    return { ...resultado, inativar, dialogo }
  }

  it('é um alertdialog modal com nome (título) e descrição (mensagem)', async () => {
    const { dialogo } = await abrirConfirmacao()
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(dialogo).toHaveAccessibleName()
    expect(dialogo).toHaveAccessibleDescription()
  })

  it('o foco entra no diálogo e o Tab não escapa dele', async () => {
    const { usuario, dialogo } = await abrirConfirmacao()
    expect(dialogo).toContainElement(document.activeElement)
    for (let i = 0; i < 6; i++) {
      await usuario.tab()
      expect(dialogo, `Tab ${i + 1}`).toContainElement(document.activeElement)
    }
  })

  it('Esc cancela e o foco volta ao botão Inativar, sem inativar nada', async () => {
    const { usuario, inativar } = await abrirConfirmacao()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(document.activeElement).toBe(inativar)
    // continua na tela de edição, com o formulário intacto
    expect(screen.getByRole('form', { name: 'Editar Financiador' })).toBeInTheDocument()
  })
})
