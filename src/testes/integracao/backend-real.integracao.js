// Fluxos de escrita contra o Backend de verdade (sem mock). Rodar com `npm run test:integracao`.
// Tudo que é criado leva o prefixo abaixo e é inativado/removido no final (inativar mantém a linha no banco: use banco de desenvolvimento).
import { afterAll, describe, expect, it } from 'vitest'
import { servicos } from '../../api/servicos'
import { ApiError } from '../../api/client'
import { listarTudo } from '../../api/colecoes'

const P = `ZZ-INTEG-${Date.now()}`
const num = (v) => Number(v)
const limpar = []

afterAll(async () => {
  for (const fn of limpar.reverse()) await fn().catch(() => {})
})

describe('Backend real', () => {
  const ids = {}

  it('responde ao health', async () => {
    expect(await servicos.saude()).toBeTruthy()
  })

  it('financiador e conta: criar, editar, listar', async () => {
    const f = await servicos.financiadores.criar({ nome: `${P} Fin`, sigla: P.slice(-12) })
    ids.fin = f.id
    limpar.push(() => servicos.financiadores.remover(f.id))
    await servicos.financiadores.atualizar(f.id, { descricao: 'editado' })
    expect((await servicos.financiadores.obter(f.id)).descricao).toBe('editado')

    const c = await servicos.contas.criar({
      nome: `${P} Conta`,
      financiadorId: f.id,
      banco: 'Banco do Brasil',
      agencia: '1234-5',
      conta: '56789-0',
      observacao: 'teste',
    })
    ids.conta = c.id
    limpar.push(() => servicos.contas.remover(c.id))
    const lida = (await servicos.contas.listar()).find((x) => x.id === c.id)
    expect(lida).toMatchObject({ banco: 'Banco do Brasil', agencia: '1234-5', conta: '56789-0', observacao: 'teste' })
  })

  it('financiador com projeto não pode ser excluído (409/400 vira ApiError)', async () => {
    const p = await servicos.projetos.criar({
      nome: `${P} Proj`,
      financiadorId: ids.fin,
      contaId: ids.conta,
      instituicao: 'ITCBIO',
      dataInicio: '2026-01-01',
      dataFim: '2026-12-31',
      valorOrcado: 1000,
    })
    ids.proj = p.id
    limpar.push(() => servicos.projetos.remover(p.id))
    await expect(servicos.financiadores.remover(ids.fin)).rejects.toBeInstanceOf(ApiError)
  })

  it('validação 422 chega por campo', async () => {
    const erro = await servicos.usuarios.criar({ nome: 'x', email: 'invalido', senha: 'abc' }).catch((e) => e)
    expect(erro).toBeInstanceOf(ApiError)
    expect(erro.status).toBe(422)
    expect(Object.keys(erro.campos).length).toBeGreaterThan(0)
  })

  it('etapas financeiras, rubrica, fatias e dedução com itens', async () => {
    const etapas = [
      { numero: 1, dataInicio: '2026-01-01', dataFim: '2026-06-30', valorDistribuido: 600 },
      { numero: 2, dataInicio: '2026-07-01', dataFim: '2026-12-31', valorDistribuido: 400 },
    ]
    // Regras do servidor: soma = valor orçado, vigência dentro do projeto e sem sobreposição.
    const somaErrada = [etapas[0], { ...etapas[1], valorDistribuido: 300 }]
    expect((await servicos.etapasFinanceiro.sincronizar(ids.proj, somaErrada).catch((e) => e)).status).toBe(400)
    const sobreposta = [etapas[0], { ...etapas[1], dataInicio: '2026-06-01' }]
    expect((await servicos.etapasFinanceiro.sincronizar(ids.proj, sobreposta).catch((e) => e)).status).toBe(400)

    const salvas = await servicos.etapasFinanceiro.sincronizar(ids.proj, etapas)
    const [e1, e2] = [...salvas].sort((a, b) => a.numero - b.numero)
    // Registrada antes da rubrica/dedução: como `limpar` roda ao contrário, só roda depois de inativá-las.
    limpar.push(() => servicos.etapasFinanceiro.sincronizar(ids.proj, []))

    const r = await servicos.rubricas.criar({ projetoId: ids.proj, nome: `${P} Rub`, categoria: 'MATERIAL_CONSUMO', valorOrcado: 1000 })
    ids.rub = r.id
    limpar.push(() => servicos.rubricas.remover(r.id))
    const f1 = await servicos.rubricasEtapa.criar({ rubricaId: r.id, etapaFinanceiroId: e1.id, valorBase: 600, ajustadoManualmente: false })
    const f2 = await servicos.rubricasEtapa.criar({ rubricaId: r.id, etapaFinanceiroId: e2.id, valorBase: 400, ajustadoManualmente: false })
    expect(f1.ajustadoManualmente).toBe(false)

    const d = await servicos.deducoes.criar({
      rubricaId: r.id,
      rubricaEtapaId: f1.id,
      dataLancamento: '2026-02-01',
      competencia: '2026-02',
      situacaoFinanceira: 'PAGO',
      itens: [{ tipo: 'beneficiario', descricao: 'Fulano', valor: 100 }],
    })
    limpar.push(() => servicos.deducoes.remover(d.id))
    expect(num(d.valor)).toBe(100)

    const fin = await servicos.rubricas.dadosFinanceiros(r.id)
    expect(num(fin.totalExecutado)).toBe(100)

    // Etapa com dedução não pode ser removida pela sincronização (409).
    const recusa = await servicos.etapasFinanceiro.sincronizar(ids.proj, [{ ...etapas[1], valorDistribuido: 1000 }]).catch((e) => e)
    expect(recusa).toBeInstanceOf(ApiError)
    expect(recusa.status).toBe(409)

    await servicos.etapasFinanceiro.encerrar(e1.id, { repassar: true, distribuicao: [{ rubricaId: r.id, valor: 500 }] })
    const fatias = (await servicos.rubricasEtapa.listar()).filter((x) => x.rubricaId === r.id)
    expect(num(fatias.find((x) => x.id === f2.id).sobraRecebida)).toBe(500)

    await servicos.etapasFinanceiro.reabrir(e1.id)
    const depois = (await servicos.etapasFinanceiro.porProjeto(ids.proj)).map((x) => x.status)
    expect(depois.every((s) => String(s).toLowerCase() === 'aberta')).toBe(true)
  })

  it('metas, etapas e produtos (numero automático)', async () => {
    const m = await servicos.metas.criar({ projetoId: ids.proj, titulo: `${P} Meta` })
    limpar.push(() => servicos.metas.remover(m.id))
    expect(m.numero).toBeGreaterThan(0)
    const e = await servicos.etapas.criar({ metaId: m.id, titulo: `${P} Etapa` })
    limpar.push(() => servicos.etapas.remover(e.id))
    const pr = await servicos.produtos.criar({ projetoId: ids.proj, metaId: m.id, etapaId: e.id, titulo: `${P} Produto` })
    limpar.push(() => servicos.produtos.remover(pr.id))
    expect((await servicos.produtos.listar()).some((x) => x.id === pr.id)).toBe(true)
  })

  it('usuário: criar, trocar nome e inativar', async () => {
    const u = await servicos.usuarios.criar({ nome: `${P} User`, email: `${P.toLowerCase()}@teste.com`, senha: 'Senha123' })
    limpar.push(() => servicos.usuarios.remover(u.id))
    await servicos.usuarios.atualizar(u.id, { nome: `${P} User 2` })
    expect((await servicos.usuarios.obter(u.id)).nome).toBe(`${P} User 2`)
  })
})

describe('Backend real: filtros de alertas', () => {
  it('aceita projeto, caráter e período e devolve só entregues coerentes', async () => {
    const todas = await servicos.notificacoes.listarEntregues()
    const filtradas = await servicos.notificacoes.listarEntregues({
      carater: 'CRONOGRAMA',
      dataInicio: '2000-01-01',
      dataFim: '2100-01-01',
    })
    expect(filtradas.length).toBeLessThanOrEqual(todas.length)
    expect(await servicos.notificacoes.listarEntregues({ dataInicio: '2100-01-01' })).toEqual([])
    expect(await servicos.notificacoes.listarEntregues({ carater: 'PAGAMENTO', dataFim: '2000-01-01' })).toEqual([])
  })
})

describe('Backend real: filtros no servidor', () => {
  it('rubricas, cronograma e fatias respeitam os filtros usados pelo front', async () => {
    const projetos = await servicos.projetos.listar()
    const projeto = projetos[0]
    const rubricas = await servicos.projetos.rubricas(projeto.id)
    expect(rubricas.every((r) => r.projetoId === projeto.id)).toBe(true)

    const nos = await servicos.projetos.cronograma(projeto.id)
    expect(nos.filter((n) => n.nivel === 0).every((n) => n.tipo === 'meta')).toBe(true)

    const etapas = await servicos.etapasFinanceiro.porProjeto(projeto.id)
    const fatias = (await Promise.all(etapas.map((e) => listarTudo(`/rubricas-etapa?etapa_financeiro_id=${e.id}`)))).flat()
    expect(fatias.every((f) => etapas.some((e) => e.id === f.etapaFinanceiroId))).toBe(true)
    if (rubricas[0]) {
      const daRubrica = await listarTudo(`/rubricas-etapa?rubrica_id=${rubricas[0].id}`)
      expect(daRubrica.every((f) => f.rubricaId === rubricas[0].id)).toBe(true)
    }
  })
})
