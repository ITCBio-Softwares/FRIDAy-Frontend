import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from '../ProjetoDetalhe'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../../suporte-testes/utilitarios'

const rotas = [<Route key="d" path="/projetos/:id" element={<ProjetoDetalhe />} />, <Route key="l" path="/projetos" element={<div>Lista</div>} />]
const abrirOrcamento = () => renderizarNaRota(rotas, '/projetos/prj-exemplo?aba=financeiro')
const abaEtapa = (n) => screen.findByRole('tab', { name: new RegExp(`^Etapa ${n}`) })
// decimais voltam como texto ("42937.50"), como no backend
const sobraDaFatia = async (id) => Number((await servicos.rubricasEtapa.listar()).find((re) => re.id === id).sobraRecebida)
const etapaDe = async (id) => {
  const e = (await servicos.etapasFinanceiro.listar()).find((x) => x.id === id)
  return { ...e, sobraRepassada: Number(e.sobraRepassada) }
}

describe('Aba Orçamento: etapas financeiras', () => {
  it('cada etapa mostra o status pela data: encerrada depois do fim da vigência, atual dentro dela, aberta antes', async () => {
    abrirOrcamento()
    expect(await abaEtapa(1)).toHaveTextContent('encerrada')
    expect(await abaEtapa(2)).toHaveTextContent(/atual|aberta/)
    expect(await abaEtapa(3)).toHaveTextContent('aberta')
  })

  it('só a primeira etapa ainda aberta pode ser encerrada (em ordem)', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(3))
    expect(await screen.findByText('Saldo da etapa')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Encerrar etapa 3/i })).not.toBeInTheDocument()
    await usuario.click(await abaEtapa(2))
    expect(await screen.findByRole('button', { name: /Encerrar etapa 2/i })).toBeInTheDocument()
  })

  it('encerrar mostra o saldo restante e repassa igualmente entre as rubricas', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    await usuario.click(await screen.findByRole('button', { name: /Encerrar etapa 2/i }))

    const modal = await screen.findByRole('alertdialog', { name: /Encerrar etapa 2/i })
    expect(modal).toHaveTextContent(/171\.750,00/) // saldo restante da etapa
    expect(within(modal).getByRole('radio', { name: /Sim, repassar/ })).toBeChecked()
    expect(within(modal).getByRole('radio', { name: /Igualmente/ })).toBeChecked()
    // 171.750 / 4 rubricas = 42.937,50 cada
    expect(within(modal).getAllByText(/42\.937,50/).length).toBeGreaterThanOrEqual(4)

    await usuario.click(within(modal).getByRole('button', { name: 'Encerrar etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await sobraDaFatia('rub-equip-e3')).toBe(42937.5)
    expect(await sobraDaFatia('rub-mat-e3')).toBe(42937.5)
    expect((await etapaDe('prj-exemplo-e2'))).toMatchObject({ status: 'encerrada', sobraRepassada: 171750 })
  })

  it('distribuição manual: a soma precisa fechar com o saldo, senão não deixa encerrar', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    await usuario.click(await screen.findByRole('button', { name: /Encerrar etapa 2/i }))
    const modal = await screen.findByRole('alertdialog')

    await usuario.click(within(modal).getByRole('radio', { name: /manualmente/ }))
    const equip = within(modal).getByRole('spinbutton', { name: 'Repasse para Equipamentos' })
    await usuario.clear(equip)
    await usuario.type(equip, '50000') // 7.062,50 a mais que os 42.937,50 de antes
    expect(within(modal).getByRole('alert')).toHaveTextContent(/passou .*7\.062,50/)
    expect(within(modal).getByRole('button', { name: 'Encerrar etapa' })).toBeDisabled()

    const bolsas = within(modal).getByRole('spinbutton', { name: 'Repasse para Bolsas de Pesquisa' })
    await usuario.clear(bolsas)
    await usuario.type(bolsas, '35875') // 42.937,50 − 7.062,50
    expect(within(modal).queryByRole('alert')).not.toBeInTheDocument()
    await usuario.click(within(modal).getByRole('button', { name: 'Encerrar etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await sobraDaFatia('rub-equip-e3')).toBe(50000)
    expect(await sobraDaFatia('rub-bolsas-e3')).toBe(35875)
  })

  it('"Não repassar" encerra sem mexer na etapa seguinte', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    await usuario.click(await screen.findByRole('button', { name: /Encerrar etapa 2/i }))
    const modal = await screen.findByRole('alertdialog')
    await usuario.click(within(modal).getByRole('radio', { name: /Não repassar/ }))
    expect(within(modal).queryByRole('radio', { name: /Igualmente/ })).not.toBeInTheDocument()
    await usuario.click(within(modal).getByRole('button', { name: 'Encerrar etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await sobraDaFatia('rub-equip-e3')).toBe(0)
    expect((await etapaDe('prj-exemplo-e2'))).toMatchObject({ status: 'encerrada', sobraRepassada: 0 })
  })

  it('última etapa: não há para onde repassar, encerrar só marca como concluída', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', { repassar: false })
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(3))
    await usuario.click(await screen.findByRole('button', { name: /Encerrar etapa 3/i }))
    const modal = await screen.findByRole('alertdialog')
    expect(modal).toHaveTextContent(/última etapa/)
    expect(within(modal).queryByRole('radio')).not.toBeInTheDocument()
    await usuario.click(within(modal).getByRole('button', { name: 'Encerrar etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect((await etapaDe('prj-exemplo-e3'))).toMatchObject({ status: 'encerrada', sobraRepassada: 0 })
  })
})

describe('Reabrir etapa', () => {
  it('desfaz o repasse feito à etapa seguinte', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', {})
    expect(await sobraDaFatia('rub-equip-e3')).toBe(30625)
    await servicos.etapasFinanceiro.reabrir('prj-exemplo-e2')
    expect(await sobraDaFatia('rub-equip-e3')).toBe(0)
    expect((await etapaDe('prj-exemplo-e2'))).toMatchObject({ status: 'aberta', sobraRepassada: 0 })
  })

  it('só reabre se a etapa seguinte não tiver deduções: a etapa 1 não reabre com a 2 já em uso', async () => {
    await expect(servicos.etapasFinanceiro.reabrir('prj-exemplo-e1')).rejects.toThrow(/já tem deduções/)
  })

  it('com a etapa seguinte encerrada, só reabre junto com ela (cascata)', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', { repassar: false })
    await expect(servicos.etapasFinanceiro.reabrir('prj-exemplo-e1')).rejects.toThrow(/reabra as etapas seguintes/)
  })

  it('com cascata, reabre as etapas seguintes encerradas e desfaz os repasses de todas', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', {})
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e3', {})
    await servicos.etapasFinanceiro.reabrir('prj-exemplo-e2', { cascata: true })
    expect((await etapaDe('prj-exemplo-e2')).status).toBe('aberta')
    expect((await etapaDe('prj-exemplo-e3')).status).toBe('aberta')
    expect(await sobraDaFatia('rub-equip-e3')).toBe(0)
  })

  it('pela tela: o diálogo avisa quais etapas seguintes também serão reabertas', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', {})
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    await usuario.click(await screen.findByRole('button', { name: 'Reabrir etapa' }))
    const dialogo = await screen.findByRole('alertdialog')
    // a etapa 3 está aberta e sem deduções: reabrir a 2 não arrasta mais nada
    expect(dialogo).not.toHaveTextContent(/também serão reabertas/)
    await usuario.click(within(dialogo).getByRole('button', { name: 'Reabrir etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await sobraDaFatia('rub-equip-e3')).toBe(0)
  })
})
