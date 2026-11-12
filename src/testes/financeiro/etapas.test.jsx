import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../suporte/utilitarios'

const rotas = [
  <Route key="d" path="/projetos/:id" element={<ProjetoDetalhe />} />,
  <Route key="l" path="/projetos" element={<div>Lista</div>} />,
]
const abrirOrcamento = () => renderizarNaRota(rotas, '/projetos/prj-exemplo?aba=financeiro')
const abaEtapa = (n) => screen.findByRole('tab', { name: new RegExp(`^Etapa ${n}`) })
// decimais voltam como texto ("42937.50"), como no backend
const sobraDaFatia = async (id) => Number((await servicos.rubricasEtapa.listar()).find((re) => re.id === id).sobraRecebida)
const etapaDe = async (id) => {
  const e = (await servicos.etapasFinanceiro.listar()).find((x) => x.id === id)
  return { ...e, sobraRepassada: Number(e.sobraRepassada) }
}

describe('Aba Orçamento: etapas financeiras', () => {
  it('os KPIs da etapa separam o que foi distribuído do que foi recebido da etapa anterior', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    // soma dos valorBase (325.000) e da sobraRecebida (18.750, líquido: a etapa 1 repassou mais do que tirou)
    // das 4 rubricas da etapa 2 — ver fixtures.js.
    expect((await screen.findByText('Distribuído inicialmente')).previousElementSibling).toHaveTextContent('325.000,00')
    expect(screen.getByText('Recebido da etapa anterior').previousElementSibling).toHaveTextContent('18.750,00')
  })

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
    // saldo restante = aprovado − PAGO (o que o backend confere); os 12.000,00 a pagar da etapa não entram
    expect(modal).toHaveTextContent(/183\.750,00/)
    expect(within(modal).getByRole('note')).toHaveTextContent(/12\.000,00 em lançamentos a pagar/)
    expect(within(modal).getByRole('radio', { name: /Sim, repassar/ })).toBeChecked()
    expect(within(modal).getByRole('radio', { name: /Igualmente/ })).toBeChecked()
    // 183.750 / 4 rubricas = 45.937,50 cada
    expect(within(modal).getAllByText(/45\.937,50/).length).toBeGreaterThanOrEqual(4)

    await usuario.click(within(modal).getByRole('button', { name: 'Encerrar etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await sobraDaFatia('rub-equip-e3')).toBe(45937.5)
    expect(await sobraDaFatia('rub-mat-e3')).toBe(45937.5)
    expect(await etapaDe('prj-exemplo-e2')).toMatchObject({ status: 'encerrada', sobraRepassada: 183750 })
  })

  it('distribuição manual: a soma precisa fechar com o saldo, senão não deixa encerrar', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    await usuario.click(await screen.findByRole('button', { name: /Encerrar etapa 2/i }))
    const modal = await screen.findByRole('alertdialog')

    await usuario.click(within(modal).getByRole('radio', { name: /manualmente/ }))
    const equip = within(modal).getByRole('textbox', { name: 'Repasse para Equipamentos' })
    await usuario.clear(equip)
    await usuario.type(equip, '50000') // 4.062,50 a mais que os 45.937,50 de antes
    expect(within(modal).getByRole('alert')).toHaveTextContent(/passou .*4\.062,50/)
    expect(within(modal).getByRole('button', { name: 'Encerrar etapa' })).toBeDisabled()

    const bolsas = within(modal).getByRole('textbox', { name: 'Repasse para Bolsas de Pesquisa' })
    await usuario.clear(bolsas)
    await usuario.type(bolsas, '41875') // 45.937,50 − 4.062,50
    expect(within(modal).queryByRole('alert')).not.toBeInTheDocument()
    await usuario.click(within(modal).getByRole('button', { name: 'Encerrar etapa' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await sobraDaFatia('rub-equip-e3')).toBe(50000)
    expect(await sobraDaFatia('rub-bolsas-e3')).toBe(41875)
  })

  // Regressão: o front calculava o saldo do encerramento somando também os lançamentos a pagar, e o backend (que confere
  // o repasse contra o saldo só dos pagos) recusava com 400 sempre que a etapa tinha algum lançamento a pagar.
  it('o repasse usa o saldo do resumo da etapa (só pagos); somar também os a pagar é recusado', async () => {
    const resumo = await servicos.etapasFinanceiro.resumo('prj-exemplo-e2')
    expect(Number(resumo.totais.saldo)).toBe(183750)
    expect(resumo.rubricas).toHaveLength(4)
    const comAPagar = Number(resumo.totais.saldo) - 12000 // o que as telas chamam de saldo (lançado = pago + a pagar)
    await expect(
      servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', {
        repassar: true,
        distribuicao: resumo.rubricas.map((r) => ({ rubricaId: r.rubricaId, valor: comAPagar / 4 })),
      })
    ).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/não confere com o saldo disponível/) })
  })

  it('a projeção da etapa aberta mostra o mesmo saldo que o encerramento vai conferir', async () => {
    const { usuario } = abrirOrcamento()
    await usuario.click(await abaEtapa(2))
    expect(await screen.findByText(/Projeção da Etapa 3/)).toHaveTextContent(/183\.750,00/)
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
    expect(await etapaDe('prj-exemplo-e2')).toMatchObject({ status: 'encerrada', sobraRepassada: 0 })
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
    expect(await etapaDe('prj-exemplo-e3')).toMatchObject({ status: 'encerrada', sobraRepassada: 0 })
  })
})

describe('Aba Orçamento: visão Total', () => {
  const reais = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  it('os KPIs somam o deduzido de todas as etapas (pago ou não) e mostram também o pago; o saldo geral é aprovado − deduzido', async () => {
    // uma dedução "a pagar": entra no deduzido, mas não no pago
    await servicos.deducoes.criar({
      rubricaEtapaId: 'rub-equip-e2',
      dataLancamento: '2026-02-01',
      competencia: '2026-02',
      situacaoFinanceira: 'A_PAGAR',
      valor: 1000,
      itens: [{ tipo: 'beneficiario', descricao: 'Fulano', valor: 1000 }],
    })
    const rubricas = await servicos.projetos.rubricas('prj-exemplo')
    const idsRubricas = new Set(rubricas.map((r) => r.id))
    const fatias = (await servicos.rubricasEtapa.listar()).filter((f) => idsRubricas.has(f.rubricaId))
    const deduzido = fatias.reduce((s, f) => s + Number(f.deduzido), 0)
    const pago = rubricas.reduce((s, r) => s + Number(r.valorExecutado), 0)
    const orcado = Number((await servicos.projetos.listar()).find((p) => p.id === 'prj-exemplo').valorOrcado)
    expect(deduzido).toBeGreaterThan(pago) // a dedução a pagar faz os dois números diferirem

    abrirOrcamento()
    expect((await screen.findByText('Lançado (todas as etapas)')).previousElementSibling).toHaveTextContent(reais(deduzido))
    expect(screen.getByText('Pago (todas as etapas)').previousElementSibling).toHaveTextContent(reais(pago))
    expect(screen.getByText('Saldo geral').previousElementSibling).toHaveTextContent(reais(orcado - deduzido))
  })

  it('cada cartão de rubrica mostra o deduzido (soma das etapas) e o pago, com o saldo calculado sobre o deduzido', async () => {
    await servicos.deducoes.criar({
      rubricaEtapaId: 'rub-equip-e2',
      dataLancamento: '2026-02-01',
      competencia: '2026-02',
      situacaoFinanceira: 'A_PAGAR',
      valor: 1000,
      itens: [{ tipo: 'beneficiario', descricao: 'Fulano', valor: 1000 }],
    })
    const equip = (await servicos.projetos.rubricas('prj-exemplo')).find((r) => r.id === 'rub-equip')
    const fatias = (await servicos.rubricasEtapa.listar()).filter((f) => f.rubricaId === 'rub-equip')
    const deduzido = fatias.reduce((s, f) => s + Number(f.deduzido), 0)
    abrirOrcamento()
    const cartao = await screen.findByRole('button', { name: /Ver detalhes da rubrica Equipamentos/ })
    await waitFor(() => expect(cartao).toHaveTextContent(new RegExp(`Lançado\\s*R\\$\\s*${reais(deduzido).replace(/\./g, '\\.')}`)))
    expect(cartao).toHaveTextContent(new RegExp(`Pago\\s*R\\$\\s*${reais(Number(equip.valorExecutado)).replace(/\./g, '\\.')}`))
    expect(cartao).toHaveTextContent(new RegExp(`Saldo\\s*R\\$\\s*${reais(Number(equip.valorOrcado) - deduzido).replace(/\./g, '\\.')}`))
  })
  it('os cartões de deduzido e pago têm uma dica que explica a diferença (nos KPIs e nos cartões das rubricas)', async () => {
    abrirOrcamento()
    const kpiDeduzido = (await screen.findByText('Lançado (todas as etapas)')).parentElement
    expect(kpiDeduzido).toHaveAttribute('title', expect.stringMatching(/pago ou ainda a pagar/))
    expect(screen.getByText('Pago (todas as etapas)').parentElement).toHaveAttribute(
      'title',
      expect.stringMatching(/dinheiro que efetivamente saiu/)
    )
    expect(screen.getByText('Saldo geral').parentElement).toHaveAttribute('title', expect.stringMatching(/aprovado menos o lançado/))

    const cartao = await screen.findByRole('button', { name: /Ver detalhes da rubrica Equipamentos/ })
    await waitFor(() =>
      expect(within(cartao).getByText('Lançado')).toHaveAttribute('title', expect.stringMatching(/pago ou ainda a pagar/))
    )
    expect(within(cartao).getByText('Pago')).toHaveAttribute('title', expect.stringMatching(/dinheiro que efetivamente saiu/))
  })
})

describe('Reabrir etapa', () => {
  it('desfaz o repasse feito à etapa seguinte', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', {})
    expect(await sobraDaFatia('rub-equip-e3')).toBe(30625)
    await servicos.etapasFinanceiro.reabrir('prj-exemplo-e2')
    expect(await sobraDaFatia('rub-equip-e3')).toBe(0)
    expect(await etapaDe('prj-exemplo-e2')).toMatchObject({ status: 'aberta', sobraRepassada: 0 })
  })

  // Sem escolha de cascata (o backend real não aceita corpo nem bloqueia por isso): reabrir funciona mesmo
  // que a etapa seguinte já tenha deduções lançadas em cima do repasse — o desfazimento só zera a sobra
  // recebida dela (nunca fica negativo), sem travar.
  it('reabre mesmo com a etapa seguinte já em uso (com deduções lançadas)', async () => {
    await servicos.etapasFinanceiro.reabrir('prj-exemplo-e1')
    expect((await etapaDe('prj-exemplo-e1')).status).toBe('aberta')
    expect(await sobraDaFatia('rub-equip-e2')).toBe(0)
    expect(await sobraDaFatia('rub-bolsas-e2')).toBe(0)
  })

  it('se a etapa seguinte também estiver encerrada, reabre ela em cascata automaticamente', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', { repassar: false })
    await servicos.etapasFinanceiro.reabrir('prj-exemplo-e1')
    expect((await etapaDe('prj-exemplo-e1')).status).toBe('aberta')
    expect((await etapaDe('prj-exemplo-e2')).status).toBe('aberta')
  })

  it('cascateia por várias etapas encerradas seguidas e desfaz os repasses de todas', async () => {
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e2', {})
    await servicos.etapasFinanceiro.encerrar('prj-exemplo-e3', {})
    await servicos.etapasFinanceiro.reabrir('prj-exemplo-e2')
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
