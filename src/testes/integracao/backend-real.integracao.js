// Fluxos de escrita contra o Backend de verdade (sem mock). Rodar com `npm run test:integracao`.
// Tudo que é criado leva o prefixo abaixo e é inativado/removido no final (inativar mantém a linha no banco: use banco de desenvolvimento).
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { servicos } from '../../api/servicos'
import { ApiError } from '../../api/client'
import { listarTudo } from '../../api/colecoes'
import { gravarSessao } from '../../api/sessao'

const P = `ZZ-INTEG-${Date.now()}`
const num = (v) => Number(v)
const limpar = []

// Todas as rotas de negócio exigem token: entra com um usuário do banco de desenvolvimento (o do `popular_banco.py` do
// Backend, por padrão). Outro usuário: INTEGRACAO_EMAIL e INTEGRACAO_SENHA.
beforeAll(async () => {
  const email = process.env.INTEGRACAO_EMAIL ?? 'admin@sigpro.org'
  const senha = process.env.INTEGRACAO_SENHA ?? 'Admin@2026'
  const resposta = await servicos.auth.login(email, senha)
  gravarSessao({ token: resposta.accessToken ?? resposta.token, usuario: resposta.usuario })
})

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
    // O backend gera as fatias sozinho ao criar a rubrica (uma por etapa, proporcional ao valor distribuído).
    const fatiasDaRubrica = (await listarTudo(`/rubricas-etapa?rubrica_id=${r.id}`)).sort((x, y) => num(y.valorBase) - num(x.valorBase))
    expect(fatiasDaRubrica.map((f) => num(f.valorBase))).toEqual([600, 400])
    const [f1, f2] = fatiasDaRubrica
    expect(f1.ajustadoManualmente).toBe(false)
    // Mudar o valor orçado recalcula as fatias.
    await servicos.rubricas.atualizar(r.id, { valorOrcado: 500 })
    expect((await listarTudo(`/rubricas-etapa?rubrica_id=${r.id}`)).map((f) => num(f.valorBase)).sort((x, y) => y - x)).toEqual([300, 200])
    await servicos.rubricas.atualizar(r.id, { valorOrcado: 1000 })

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

  it('limiares do projeto: sincronizar cria, atualiza e inativa (PUT /limiares/projeto/{id}/sincronizar)', async () => {
    const base = { carater: 'FINANCEIRO', cor: '#E2735F' }
    const criados = await servicos.limiares.sincronizar(ids.proj, [{ ...base, nome: `${P} L1`, valor: 70, ativo: true }])
    expect(criados.find((l) => l.nome === `${P} L1`)).toMatchObject({ escopo: 'PROJETO', projetoId: ids.proj })
    const l1 = criados.find((l) => l.nome === `${P} L1`)
    const editado = await servicos.limiares.atualizar(l1.id, { valor: 75 })
    expect(num(editado.valor)).toBe(75)
    const outro = await servicos.limiares.criar({ ...base, projetoId: ids.proj, nome: `${P} L2`, valor: 90 })
    expect(outro.nome).toBe(`${P} L2`)
    // sem POST/PUT soltos
    const erro = await servicos.limiares.sincronizar('00000000-0000-0000-0000-000000000000', []).catch((e) => e)
    expect(erro.status).toBe(404)
    // inativa os dois ao final
    await servicos.limiares.sincronizar(ids.proj, [
      { id: l1.id, ...base, nome: l1.nome, valor: 75, ativo: false },
      { id: outro.id, ...base, nome: outro.nome, valor: 90, ativo: false },
    ])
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
