import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { servicos } from '../../api/servicos'
import { tabelas } from '../../api/mock/crud'
import { renderizarNaRota } from '../suporte/utilitarios'

const destinos = [<Route key="projd" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />]

// Projeto com três etapas financeiras abertas (50% / 30% / 20% do valor).
async function projetoComTresEtapas() {
  const projeto = await servicos.projetos.criar({ nome: `Projeto Divisão ${Math.random()}`, instituicao: 'UFPE', valorOrcado: 100000 })
  tabelas.etapasFinanceiro = tabelas.etapasFinanceiro.filter((e) => e.projetoId !== projeto.id)
  ;[50000, 30000, 20000].forEach((valor, i) =>
    tabelas.etapasFinanceiro.push({
      id: `${projeto.id}-e${i + 1}`,
      projetoId: projeto.id,
      numero: i + 1,
      dataInicio: `2026-0${i + 1}-01`,
      dataFim: `2026-0${i + 1}-28`,
      valorDistribuido: valor,
      status: 'aberta',
    })
  )
  return projeto
}

const campos = (n) => ({
  pct: screen.getByRole('textbox', { name: `Porcentagem da rubrica na Etapa ${n}` }),
  valor: screen.getByRole('textbox', { name: `Valor em reais da rubrica na Etapa ${n}` }),
})
const digitar = async (usuario, campo, texto) => {
  await usuario.clear(campo)
  await usuario.type(campo, texto)
}
async function abrirNova(projeto, valor = '1000') {
  const r = renderizarNaRota(destinos, `/rubricas/novo?projetoId=${projeto.id}`)
  await r.usuario.type(await screen.findByRole('textbox', { name: /^Nome/ }), 'Rubrica Dividida')
  await r.usuario.type(screen.getByRole('textbox', { name: /Valor total da rubrica/ }), valor)
  return r
}
const salvar = async (usuario) => {
  await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
  await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
}
const fatiasDe = async (nome) => {
  const rubrica = (await servicos.rubricas.listar()).find((r) => r.nome === nome)
  const lista = (await servicos.rubricasEtapa.listar())
    .filter((f) => f.rubricaId === rubrica.id)
    .sort((a, b) => a.etapaFinanceiroId.localeCompare(b.etapaFinanceiroId))
  return { rubrica, valores: lista.map((f) => Number(f.valorBase)), manuais: lista.map((f) => f.ajustadoManualmente) }
}

describe('distribuição manual da rubrica entre as etapas', () => {
  it('por padrão é automática (proporcional) e só mostra a prévia', async () => {
    const projeto = await projetoComTresEtapas()
    await abrirNova(projeto)
    const tabela = await screen.findByRole('table', { name: /Divisão da rubrica entre as etapas/ })
    expect(screen.getByRole('checkbox', { name: /Distribuir manualmente/ })).not.toBeChecked()
    expect(screen.getByText(/Divisão automática, proporcional/)).toBeInTheDocument()
    expect(within(tabela).getByText('R$ 500,00')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Porcentagem da rubrica/ })).not.toBeInTheDocument()
  })

  it('manual: % e R$ se atualizam entre si, a soma tem que fechar 100% e salva as partes', async () => {
    const projeto = await projetoComTresEtapas()
    const { usuario } = await abrirNova(projeto)
    await usuario.click(await screen.findByRole('checkbox', { name: /Distribuir manualmente/ }))
    expect(campos(1).pct).toHaveValue('50')

    await digitar(usuario, campos(1).pct, '10') // por %
    expect(campos(1).valor).toHaveValue('100')
    await digitar(usuario, campos(2).valor, '200') // por R$
    expect(campos(2).pct).toHaveValue('20')
    // 10% + 20% + 20% = 50%: não fecha
    expect(await screen.findByRole('alert')).toHaveTextContent(/deve somar 100% da rubrica; a soma atual é 50% \(faltam R\$ 500,00\)/)
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument() // não deixa salvar com a soma errada

    await digitar(usuario, campos(3).pct, '70')
    await waitFor(() => expect(screen.queryByText(/deve somar 100%/)).not.toBeInTheDocument())
    await salvar(usuario)
    await screen.findByText('Detalhe do projeto')
    const { valores, manuais } = await fatiasDe('Rubrica Dividida')
    expect(valores).toEqual([100, 200, 700])
    expect(manuais).toEqual([true, true, true])
  })

  it('"Restaurar divisão automática" volta ao proporcional', async () => {
    const projeto = await projetoComTresEtapas()
    const { usuario } = await abrirNova(projeto)
    await usuario.click(await screen.findByRole('checkbox', { name: /Distribuir manualmente/ }))
    await digitar(usuario, campos(1).pct, '10')
    await usuario.click(screen.getByRole('button', { name: 'Restaurar divisão automática' }))
    expect(screen.getByRole('checkbox', { name: /Distribuir manualmente/ })).not.toBeChecked()
    await salvar(usuario)
    await screen.findByText('Detalhe do projeto')
    expect((await fatiasDe('Rubrica Dividida')).valores).toEqual([500, 300, 200])
  })

  it('editar uma rubrica manual abre com a divisão ligada; mudar o valor total mantém os percentuais', async () => {
    const projeto = await projetoComTresEtapas()
    const rubrica = await servicos.rubricas.criar({
      projetoId: projeto.id,
      nome: 'Rubrica Manual',
      valorOrcado: 1000,
      fatias: [
        { etapaFinanceiroId: `${projeto.id}-e1`, percentual: 10 },
        { etapaFinanceiroId: `${projeto.id}-e2`, percentual: 20 },
        { etapaFinanceiroId: `${projeto.id}-e3`, percentual: 70 },
      ],
    })
    const { usuario } = renderizarNaRota(destinos, `/rubricas/${rubrica.id}/editar`)
    expect(await screen.findByRole('checkbox', { name: /Distribuir manualmente/ })).toBeChecked()
    expect(campos(3).pct).toHaveValue('70')

    await digitar(usuario, screen.getByRole('textbox', { name: /Valor total da rubrica/ }), '2000')
    await waitFor(() => expect(campos(3).valor).toHaveValue('1.400'))
    expect(campos(3).pct).toHaveValue('70')
    await salvar(usuario)
    await screen.findByText('Detalhe do projeto')
    expect((await fatiasDe('Rubrica Manual')).valores).toEqual([200, 400, 1400])
  })

  it('etapa encerrada fica travada (🔒) e as abertas dividem o que sobra', async () => {
    const r = renderizarNaRota(destinos, '/rubricas/novo?projetoId=prj-exemplo')
    await r.usuario.type(await screen.findByRole('textbox', { name: /^Nome/ }), 'Rubrica com Encerrada')
    await r.usuario.type(screen.getByRole('textbox', { name: /Valor total da rubrica/ }), '10000')
    await r.usuario.click(await screen.findByRole('checkbox', { name: /Distribuir manualmente/ }))
    expect(screen.getByText(/Encerrada/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Porcentagem da rubrica na Etapa 1' })).not.toBeInTheDocument()
    expect(screen.getByText(/As etapas encerradas ficam como estão/)).toBeInTheDocument()
    expect(campos(2).pct).toBeInTheDocument()
  })

  it('o servidor também recusa a soma errada (422) e etapa encerrada', async () => {
    const projeto = await projetoComTresEtapas()
    const itens = (...p) => p.map((percentual, i) => ({ etapaFinanceiroId: `${projeto.id}-e${i + 1}`, percentual }))
    await expect(
      servicos.rubricas.criar({ projetoId: projeto.id, nome: 'Soma errada', valorOrcado: 1000, fatias: itens(10, 20, 60) })
    ).rejects.toMatchObject({ status: 422 })
    tabelas.etapasFinanceiro.find((e) => e.id === `${projeto.id}-e1`).status = 'encerrada'
    await expect(
      servicos.rubricas.criar({ projetoId: projeto.id, nome: 'Mexe na encerrada', valorOrcado: 1000, fatias: itens(10, 20, 70) })
    ).rejects.toMatchObject({ status: 422 })
  })
})
