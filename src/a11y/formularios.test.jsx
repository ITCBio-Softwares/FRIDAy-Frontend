// Acessibilidade — FORMULÁRIOS DE CADASTRO.
//
// Todas as telas /{recurso}/novo e /{recurso}/:id/editar são geradas a partir de FORM_SPECS
// (src/forms/formSpecs.js) por PaginaFormulario.jsx. Como são geradas, uma regressão num campo novo atinge todos
// os formulários de uma vez, e por isso os testes percorrem a lista inteira de FORM_SPECS em vez de um formulário só.
//
// O que é conferido:
//   - o <form> tem NOME ACESSÍVEL (o título da tela), então aparece na lista de regiões do leitor de tela;
//   - TODO controle (campo de texto, número, data, lista, caixa de marcação) e todo botão tem nome acessível,
//     vindo de um <label> ligado ao campo ou de aria-label. Placeholder não é nome;
//   - campos obrigatórios são marcados para tecnologia assistiva (aria-required), e não só pelo asterisco visual;
//   - a mensagem de erro de um campo fica ligada a ele por aria-describedby, então o leitor lê o erro junto do campo;
//   - a lista suspensa de status (vários valores) abre, marca várias opções e fecha com Esc, como um menu.
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { FORM_SPECS } from '../forms/formSpecs'
import { renderizarNaRota } from '../suporte-testes/utilitarios'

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

describe('todos os formulários (percorre FORM_SPECS)', () => {
  it('nenhum campo ou botão fica sem nome acessível', () => {
    for (const [chave, spec] of Object.entries(FORM_SPECS)) {
      const { unmount } = renderizarNaRota([], `/${spec.recurso}/novo`)
      const form = screen.getByRole('form', { name: spec.titulo })
      // inputs escondidos (type=hidden) não são lidos; todo o resto precisa de nome
      const controles = form.querySelectorAll('input:not([type="hidden"]), select, textarea, button')
      expect(controles.length, chave).toBeGreaterThan(0)
      for (const controle of controles) expect(controle, `${chave}: ${controle.outerHTML.slice(0, 80)}`).toHaveAccessibleName()
      unmount()
    }
  })

  it('todo campo marcado como obrigatório no FORM_SPECS tem aria-required (formulário de projeto)', () => {
    renderizarNaRota([], '/projetos/novo')
    const form = screen.getByRole('form', { name: 'Novo Projeto' })
    const obrigatorios = FORM_SPECS.projeto.campos.filter((c) => c.obrigatorio && ['texto', 'float', 'data', 'int'].includes(c.tipo))
    expect(obrigatorios.length).toBeGreaterThan(0)
    for (const campo of obrigatorios) {
      const rotulo = new RegExp(campo.rotulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      expect(within(form).getByLabelText(rotulo), campo.chave).toBeRequired()
    }
  })

  it('o asterisco de obrigatório é decorativo (aria-hidden): o leitor usa aria-required, sem ler "asterisco"', () => {
    renderizarNaRota([], '/financiadores/novo')
    const asteriscos = screen.getByRole('form', { name: 'Novo Financiador' }).querySelectorAll('span[aria-hidden="true"]')
    expect([...asteriscos].some((a) => a.textContent.includes('*'))).toBe(true)
  })

  it('formulário de conta: financiador e nome são obrigatórios e a lista de financiadores tem nome', async () => {
    renderizarNaRota([], '/contas/novo')
    const form = await screen.findByRole('form', { name: FORM_SPECS.conta.titulo })
    expect(within(form).getByRole('textbox', { name: /Nome/ })).toBeRequired()
    expect(await within(form).findByRole('combobox', { name: /Financiador/ })).toBeRequired()
  })
})

