import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../suporte/utilitarios'

const destinos = [
  <Route key="p" path="/projetos" element={<div>Tela de projetos</div>} />,
  <Route key="pd" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />,
]
const num = (v) => Number(v)

// Preenche início e término (a validação exige as duas datas em toda etapa adicionada).
async function preencherVigencia(usuario, n, inicio, fim) {
  await usuario.type(screen.getByLabelText(`Início da etapa ${n}`), inicio)
  await usuario.type(screen.getByLabelText(`Término da etapa ${n}`), fim)
}

describe('projeto: etapas financeiras no formulário', () => {
  it('ao editar, as etapas existentes voltam para o campo; só a Etapa Única automática fica de fora', async () => {
    renderizarNaRota(destinos, '/projetos/p1/editar')
    expect(await screen.findByText(/única "Etapa Única"/)).toBeInTheDocument()
  })

  it('projeto com várias etapas mostra uma linha por etapa, e a encerrada vem avisada', async () => {
    renderizarNaRota(destinos, '/projetos/prj-exemplo/editar')
    expect(await screen.findByRole('textbox', { name: 'Valor distribuído na etapa 1' })).toHaveValue('950.000,00')
    expect(screen.getByRole('textbox', { name: 'Valor distribuído na etapa 3' })).toHaveValue('725.000,00')
    expect(screen.getByText(/Etapa encerrada/)).toBeInTheDocument()
  })

  it('cadastrar etapas reais num projeto que só tinha a Etapa Única redistribui as rubricas dele', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/p1/editar')
    await screen.findByText(/única "Etapa Única"/)
    await usuario.click(screen.getByRole('button', { name: '+ Adicionar etapa' }))
    await usuario.click(screen.getByRole('button', { name: '+ Adicionar etapa' }))
    await preencherVigencia(usuario, 1, '2025-03-01', '2025-12-31')
    await preencherVigencia(usuario, 2, '2026-01-01', '2027-02-28')
    await usuario.type(screen.getByRole('textbox', { name: 'Valor distribuído na etapa 1' }), '700000')
    await usuario.type(screen.getByRole('textbox', { name: 'Valor distribuído na etapa 2' }), '500000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText(/Tela de projetos|Detalhe do projeto/)).toBeInTheDocument()

    const etapas = (await servicos.etapasFinanceiro.porProjeto('p1')).sort((a, b) => a.numero - b.numero)
    expect(etapas.map((e) => num(e.valorDistribuido))).toEqual([700000, 500000])
    expect(etapas[0].id).toBe('efu-p1') // a Etapa Única virou a Etapa 1 (mesmo registro, valor novo)
    // Equipamentos (400.000) agora tem uma fatia por etapa, proporcional: 58,33% e 41,67%
    const fatias = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'r1')
    expect(fatias).toHaveLength(2)
    expect(fatias.map((re) => num(re.valorBase)).sort((a, b) => a - b)).toEqual([166666.67, 233333.33])
    expect(fatias.reduce((s, re) => s + num(re.valorBase), 0)).toBeCloseTo(400000, 2)
  })

  it('a soma das etapas precisa fechar com o valor aprovado do projeto', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/p1/editar')
    await screen.findByText(/única "Etapa Única"/)
    await usuario.click(screen.getByRole('button', { name: '+ Adicionar etapa' }))
    await preencherVigencia(usuario, 1, '2025-03-01', '2027-02-28')
    await usuario.type(screen.getByRole('textbox', { name: 'Valor distribuído na etapa 1' }), '700000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText(/A soma das etapas .* precisa ser igual ao valor aprovado/)).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('alterar os valores com etapa já encerrada pede confirmação explícita (aviso no diálogo)', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/prj-exemplo/editar')
    const etapa2 = await screen.findByRole('textbox', { name: 'Valor distribuído na etapa 2' })
    await usuario.clear(etapa2)
    await usuario.type(etapa2, '300000')
    const etapa3 = screen.getByRole('textbox', { name: 'Valor distribuído na etapa 3' })
    await usuario.clear(etapa3)
    await usuario.type(etapa3, '750000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo).toHaveTextContent(/Etapa 1 já foi encerrada/)
    expect(dialogo).toHaveTextContent(/redistribui as rubricas de todo o projeto/)
  })
})

describe('dedução: fatia de etapa encerrada', () => {
  // EXEMPLO-3ETAPAS: Etapa 1 encerrada, Etapa 2 aberta. rub-equip-e1/rub-equip-e2 são as fatias de
  // Equipamentos em cada uma.
  it('lançamento novo não oferece fatia de etapa já encerrada', async () => {
    renderizarNaRota(destinos, '/deducoes/novo')
    const campo = await screen.findByRole('combobox', { name: 'Rubrica e etapa' })
    // As opções só ficam completas depois que rubricas/etapasFinanceiro/rubricasEtapa carregam.
    await waitFor(() => expect([...campo.options].some((o) => o.textContent.includes('Equipamentos'))).toBe(true))
    const opcoes = [...campo.options].map((o) => o.textContent)
    expect(opcoes.some((o) => o.includes('Equipamentos') && o.includes('Etapa 1'))).toBe(false)
    expect(opcoes.some((o) => o.includes('Equipamentos') && o.includes('Etapa 2'))).toBe(true)
  })

  it('editar um lançamento já numa etapa encerrada continua mostrando a fatia dele (campo travado)', async () => {
    renderizarNaRota(destinos, '/deducoes/ded-001/editar')
    const campo = await screen.findByRole('combobox', { name: 'Rubrica e etapa' })
    expect(campo).toBeDisabled()
    expect(campo).toHaveValue('rub-equip-e1')
  })
})

describe('rubrica: editar o valor total', () => {
  it('avisa, sem bloquear, quais etapas ficam com saldo negativo', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/rub-equip/editar')
    const valor = await screen.findByRole('textbox', { name: /Valor total da rubrica/ })
    await usuario.clear(valor)
    await usuario.type(valor, '40000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo).toHaveTextContent(/ficam com saldo negativo/)
    expect(dialogo).toHaveTextContent(/Etapa 1 \(.*89\.750,00\)/)
    expect(dialogo).toHaveTextContent(/Etapa 2/)
    expect(dialogo).not.toHaveTextContent(/Etapa 3/)
    expect(within(dialogo).getByRole('button', { name: 'Salvar' })).toBeEnabled()
  })

  it('sem etapa no negativo, não avisa', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/rub-equip/editar')
    const valor = await screen.findByRole('textbox', { name: /Valor total da rubrica/ })
    await usuario.clear(valor)
    await usuario.type(valor, '300000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo).not.toHaveTextContent(/saldo negativo/)
  })

  it('salvar recalcula a divisão entre as etapas', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/rub-equip/editar')
    const valor = await screen.findByRole('textbox', { name: /Valor total da rubrica/ })
    await usuario.clear(valor)
    await usuario.type(valor, '300000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const e1 = (await servicos.rubricasEtapa.listar()).find((re) => re.id === 'rub-equip-e1')
      expect(num(e1.valorBase)).toBe(142500) // 300.000 × 47,5%
    })
  })

  it('a redistribuição automática não marca as fatias como ajustadas à mão', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/rub-equip/editar')
    const valor = await screen.findByRole('textbox', { name: /Valor total da rubrica/ })
    await usuario.clear(valor)
    await usuario.type(valor, '300000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const fatias = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'rub-equip')
      expect(fatias.every((re) => num(re.valorBase) > 0)).toBe(true)
      expect(num(fatias.find((re) => re.id === 'rub-equip-e1').valorBase)).toBe(142500)
      for (const re of fatias) expect(re.ajustadoManualmente, re.id).toBe(false)
    })
  })
})
