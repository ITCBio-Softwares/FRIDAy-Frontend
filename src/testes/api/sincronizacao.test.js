// @vitest-environment node
// Regras que gravam na API depois que o formulário salva, contra o backend falso (como servicos.test.js).
import { describe, expect, it } from 'vitest'
import { api } from '../../api/client'
import { servicos } from '../../api/servicos'
import {
  CAMPO_LIMIARES,
  limiaresExistentes,
  projetoIdParaLimiares,
  resolverProjetoId,
  sincronizarEtapasFinanceiro,
  sincronizarLimiares,
} from '../../api/sincronizacao'

const num = (v) => Number(v)

describe('projeto dos limiares', () => {
  it('escopo PROJETO usa o próprio elemento; os demais, o projetoId do formulário; etapa resolve pela meta', () => {
    expect(resolverProjetoId({ escopoLimiar: 'PROJETO' }, {}, {}, 'p9')).toBe('p9')
    expect(resolverProjetoId({ escopoLimiar: 'RUBRICA' }, { projetoId: 'p1' }, {}, 'r1')).toBe('p1')
    expect(resolverProjetoId({ escopoLimiar: 'ETAPA' }, { metaId: 'm1' }, { metas: [{ id: 'm1', projetoId: 'p2' }] }, 'e1')).toBe('p2')
    expect(resolverProjetoId({ escopoLimiar: 'ETAPA' }, {}, {}, 'e1')).toBeNull()
  })

  it('a partir do registro cru: sem escopo ou sem registro carregado não há projeto', () => {
    expect(projetoIdParaLimiares({}, 'x', null, {})).toBeNull()
    expect(projetoIdParaLimiares({ escopoLimiar: 'PROJETO' }, 'p1', null, {})).toBe('p1')
    expect(projetoIdParaLimiares({ escopoLimiar: 'META' }, 'm1', null, {})).toBeNull()
    expect(projetoIdParaLimiares({ escopoLimiar: 'META' }, 'm1', { projetoId: 'p3' }, {})).toBe('p3')
  })
})

describe('limiares do elemento', () => {
  it('limiaresExistentes devolve só os ativos do escopo e do elemento, com o valor em texto', async () => {
    const todos = await servicos.limiares.listar()
    const doProjeto = limiaresExistentes({ escopoLimiar: 'PROJETO' }, 'p1', todos)
    expect(doProjeto.map((l) => l.nome).sort()).toEqual(['Atenção Orçamentária', 'Aviso de Prazo', 'Crítico Orçamentário'])
    expect(typeof doProjeto[0].valor).toBe('string')
    expect(limiaresExistentes({ escopoLimiar: 'RUBRICA' }, 'r2', todos).map((l) => l.nome)).toEqual(['Rubrica quase no limite'])
    expect(limiaresExistentes({}, 'p1', todos)).toEqual([])
  })

  it('sincronizarLimiares manda tudo numa chamada: atualiza os existentes, cria os novos e ignora linha em branco', async () => {
    const spec = { escopoLimiar: 'PROJETO' }
    const antes = (await servicos.limiares.listar()).length
    await sincronizarLimiares(
      spec,
      {
        [CAMPO_LIMIARES]: [
          { id: 'l1', nome: ' Atenção 80 ', valor: '80', carater: 'FINANCEIRO', cor: '#D9A441' },
          { carater: 'FINANCEIRO', valor: '95', nome: 'Novo limiar', cor: '#E2735F' },
          { carater: '', valor: '', nome: '', cor: '' },
        ],
      },
      'p1',
      {}
    )
    const depois = await servicos.limiares.listar()
    expect(depois).toHaveLength(antes + 1)
    const l1 = depois.find((l) => l.id === 'l1')
    expect(l1.nome).toBe('Atenção 80')
    expect(num(l1.valor)).toBe(80)
    const novo = depois.find((l) => l.nome === 'Novo limiar')
    expect(novo).toMatchObject({ projetoId: 'p1', escopo: 'PROJETO', escopoId: null })
    expect(num(novo.valor)).toBe(95)
  })

  it('só o formulário do projeto grava limiares: os de rubrica, meta, etapa e produto não são sincronizados', async () => {
    const antes = (await servicos.limiares.listar()).length
    const linhas = [{ nome: 'x', valor: '1', carater: 'FINANCEIRO', cor: '#fff' }]
    await sincronizarLimiares({ escopoLimiar: 'RUBRICA' }, { [CAMPO_LIMIARES]: linhas }, 'r1', {})
    expect(await servicos.limiares.listar()).toHaveLength(antes)
  })

  it('PUT /limiares/projeto/{id}/sincronizar (como o backend): 422 para id alheio, 404 sem projeto, 405 em POST e PUT soltos', async () => {
    const item = { nome: 'Novo', valor: 10, carater: 'FINANCEIRO', cor: '#E2735F' }
    const rubrica = (await servicos.limiares.listar()).find((l) => l.escopo === 'RUBRICA')
    const erro = (pedido) => pedido.catch((e) => e)
    expect((await erro(api.put('/limiares/projeto/p1/sincronizar', { limiares: [{ ...item, id: rubrica.id }] }))).status).toBe(422)
    expect((await erro(api.put('/limiares/projeto/nao-existe/sincronizar', { limiares: [item] }))).status).toBe(404)
    expect((await erro(api.post('/limiares', { ...item, projetoId: 'p1' }))).status).toBe(405)
    expect((await erro(api.put('/limiares/l1', { nome: 'x' }))).status).toBe(405)
  })

  it('servicos.limiares.criar/atualizar gravam limiares de qualquer escopo, sem trocar escopo nem alvo', async () => {
    const novo = await servicos.limiares.criar({ projetoId: 'p1', nome: 'Extra', valor: 70, carater: 'FINANCEIRO', cor: '#E2735F' })
    expect(novo).toMatchObject({ projetoId: 'p1', escopo: 'PROJETO', nome: 'Extra' })
    const editado = await servicos.limiares.atualizar(novo.id, { valor: 71 })
    expect(num(editado.valor)).toBe(71)

    const rubrica = (await servicos.limiares.listar()).find((l) => l.escopo === 'RUBRICA')
    const rubricaEditada = await servicos.limiares.atualizar(rubrica.id, { valor: 61, escopo: 'PROJETO', escopoId: null })
    expect(rubricaEditada).toMatchObject({ escopo: 'RUBRICA', escopoId: rubrica.escopoId })
    expect(num(rubricaEditada.valor)).toBe(61)

    const deMeta = await servicos.limiares.criar({
      projetoId: 'p1',
      escopo: 'META',
      escopoId: 'm1',
      nome: 'Prazo da meta',
      valor: 10,
      carater: 'CRONOGRAMA',
      cor: '#E2735F',
    })
    expect(deMeta).toMatchObject({ escopo: 'META', escopoId: 'm1' })
    const deLancamento = await servicos.limiares.criar({
      projetoId: 'p1',
      escopo: 'DEDUCAO',
      escopoId: 'd1',
      nome: 'Pagar d1',
      valor: 3,
      carater: 'PAGAMENTO',
      cor: '#E2735F',
    })
    expect(deLancamento).toMatchObject({ escopo: 'DEDUCAO', escopoId: 'd1', carater: 'PAGAMENTO' })
  })

  it('o lote é validado como no backend: matriz escopo x caráter, alvo obrigatório e alvo de outro projeto', async () => {
    const base = { projetoId: 'p1', nome: 'x', valor: 1, cor: '#E2735F' }
    await expect(servicos.limiares.criar({ ...base, escopo: 'ETAPA', escopoId: 'e1', carater: 'FINANCEIRO' })).rejects.toMatchObject({
      status: 400,
    })
    await expect(servicos.limiares.criar({ ...base, escopo: 'DEDUCAO', escopoId: 'd1', carater: 'CRONOGRAMA' })).rejects.toMatchObject({
      status: 400,
    })
    await expect(servicos.limiares.criar({ ...base, escopo: 'RUBRICA', carater: 'FINANCEIRO' })).rejects.toMatchObject({ status: 400 })
    await expect(servicos.limiares.criar({ ...base, escopo: 'META', escopoId: 'nao-existe', carater: 'CRONOGRAMA' })).rejects.toMatchObject(
      { status: 404 }
    )
    await expect(
      api.put('/limiares/projeto/p1/sincronizar', {
        limiares: [{ id: 'l1', nome: 'x', valor: 1, carater: 'FINANCEIRO', escopo: 'RUBRICA', escopoId: 'r1' }],
      })
    ).rejects.toMatchObject({ status: 422 })
  })

  it('sem escopo de limiar ou sem id do elemento, não grava nada', async () => {
    const antes = (await servicos.limiares.listar()).length
    await sincronizarLimiares({}, { [CAMPO_LIMIARES]: [{ nome: 'x', valor: '1', carater: 'FINANCEIRO', cor: '#fff' }] }, 'p1', {})
    await sincronizarLimiares(
      { escopoLimiar: 'PROJETO' },
      { [CAMPO_LIMIARES]: [{ nome: 'x', valor: '1', carater: 'FINANCEIRO', cor: '#fff' }] },
      null,
      {}
    )
    expect(await servicos.limiares.listar()).toHaveLength(antes)
  })
})

describe('etapas financeiras do projeto', () => {
  it('só vale para projetos', async () => {
    expect(await sincronizarEtapasFinanceiro({ recurso: 'rubricas' }, {}, 'p1')).toBe(false)
    expect(await sincronizarEtapasFinanceiro({ recurso: 'projetos' }, {}, null)).toBe(false)
  })

  it('campo vazio: a Etapa Única aberta acompanha o valor aprovado e a vigência do projeto', async () => {
    // O projeto já foi salvo com os valores novos quando as etapas são sincronizadas (o servidor confere a soma e as datas).
    await servicos.projetos.atualizar('p1', { dataInicio: '2025-04-01', dataFim: '2027-03-31', valorOrcado: 1500000 })
    const mexeu = await sincronizarEtapasFinanceiro(
      { recurso: 'projetos' },
      { etapasFinanceiro: [], dataInicio: '2025-04-01', dataFim: '2027-03-31', valorOrcado: '1500000' },
      'p1'
    )
    expect(mexeu).toBe(true)
    const [unica] = await servicos.etapasFinanceiro.porProjeto('p1')
    expect(unica).toMatchObject({ id: 'efu-p1', dataInicio: '2025-04-01', dataFim: '2027-03-31' })
    expect(num(unica.valorDistribuido)).toBe(1500000)
  })

  it('etapas informadas: atualiza a de mesmo número, cria as novas e remove as que saíram da lista', async () => {
    const linha = (numero, valorDistribuido, dataInicio, dataFim) => ({ numero, dataInicio, dataFim, valorDistribuido })
    await sincronizarEtapasFinanceiro(
      { recurso: 'projetos' },
      { etapasFinanceiro: [linha(1, 700000, '2025-03-01', '2025-12-31'), linha(2, 500000, '2026-01-01', '2027-02-28')] },
      'p1'
    )
    let etapas = (await servicos.etapasFinanceiro.porProjeto('p1')).sort((a, b) => a.numero - b.numero)
    expect(etapas.map((e) => num(e.valorDistribuido))).toEqual([700000, 500000])
    expect(etapas[0].id).toBe('efu-p1')

    await sincronizarEtapasFinanceiro({ recurso: 'projetos' }, { etapasFinanceiro: [linha(1, 1200000, '2025-03-01', '2027-02-28')] }, 'p1')
    etapas = await servicos.etapasFinanceiro.porProjeto('p1')
    expect(etapas.map((e) => e.numero)).toEqual([1])
  })
})

describe('fatias das rubricas', () => {
  it('criar a rubrica já gera as fatias pelas etapas do projeto, como o backend; mudar o valor as recalcula', async () => {
    const r = await servicos.rubricas.criar({ projetoId: 'prj-exemplo', nome: 'Nova', categoria: 'MATERIAL_CONSUMO', valorOrcado: 100000 })
    const fatias = () => servicos.rubricasEtapa.listar().then((l) => l.filter((re) => re.rubricaId === r.id))
    expect(await fatias()).toHaveLength(3) // o projeto de exemplo tem 3 etapas financeiras
    expect((await fatias()).reduce((s, re) => s + num(re.valorBase), 0)).toBeCloseTo(100000, 2)

    await servicos.rubricas.atualizar(r.id, { valorOrcado: 200000 })
    expect((await fatias()).reduce((s, re) => s + num(re.valorBase), 0)).toBeCloseTo(200000, 2)
    await servicos.rubricas.atualizar(r.id, { nome: 'Nova 2' }) // sem mudar o valor, as fatias ficam como estão
    expect(await fatias()).toHaveLength(3)
  })

  it('sincronizar as etapas do projeto recalcula as fatias de todas as rubricas, como o backend', async () => {
    await servicos.etapasFinanceiro.sincronizar('p1', [
      { id: 'efu-p1', numero: 1, dataInicio: '2025-03-01', dataFim: '2027-02-28', valorDistribuido: 1200000 },
    ])
    const fatias = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'r1')
    expect(fatias).toHaveLength(1)
    expect(num(fatias[0].valorBase)).toBe(400000)

    // etapas novas: cada rubrica ganha uma fatia por etapa, proporcional ao valor distribuído, sem tocar no resto
    await servicos.etapasFinanceiro.sincronizar('p1', [
      { id: 'efu-p1', numero: 1, dataInicio: '2025-03-01', dataFim: '2025-12-31', valorDistribuido: 300000 },
      { numero: 2, dataInicio: '2026-01-01', dataFim: '2027-02-28', valorDistribuido: 900000 },
    ])
    const depois = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'r1')
    expect(depois.map((re) => num(re.valorBase)).sort((a, b) => a - b)).toEqual([100000, 300000])
    for (const re of depois) expect(re.ajustadoManualmente).toBe(false)
  })

  it('fatia só se lê: POST, PUT e DELETE em /rubricas-etapa dão 405 e o serviço não tem criar nem atualizar', async () => {
    const [fatia] = await servicos.rubricasEtapa.listar()
    const erro = (pedido) => pedido.catch((e) => e)
    expect((await erro(api.post('/rubricas-etapa', { rubricaId: 'r1', etapaFinanceiroId: 'efu-p1' }))).status).toBe(405)
    expect((await erro(api.put(`/rubricas-etapa/${fatia.id}`, { valorBase: 1 }))).status).toBe(405)
    expect((await erro(api.del(`/rubricas-etapa/${fatia.id}`))).status).toBe(405)
    expect(Object.keys(servicos.rubricasEtapa).sort()).toEqual(['listar', 'obter'])
    expect((await servicos.rubricasEtapa.obter(fatia.id)).id).toBe(fatia.id)
  })
})

describe('POST /etapas-financeiro/sincronizar (como o backend)', () => {
  const e = (numero, valorDistribuido, dataInicio, dataFim, extra = {}) => ({ numero, dataInicio, dataFim, valorDistribuido, ...extra })
  const erroDe = (promessa) =>
    promessa.then(
      () => null,
      (erro) => erro
    )

  it('criar, editar e excluir uma etapa só não existem: 405', async () => {
    for (const chamada of [
      () => api.post('/etapas-financeiro', { projetoId: 'p1', numero: 2, valorDistribuido: 1 }),
      () => api.put('/etapas-financeiro/efu-p1', { valorDistribuido: 1 }),
      () => api.del('/etapas-financeiro/efu-p1'),
    ]) {
      expect((await erroDe(chamada())).status).toBe(405)
    }
  })

  it('a soma das etapas tem que fechar com o valor aprovado do projeto (400)', async () => {
    const erro = await erroDe(servicos.etapasFinanceiro.sincronizar('p1', [e(1, 700000, '2025-03-01', '2027-02-28')]))
    expect(erro.status).toBe(400)
    expect(erro.message).toMatch(/A soma das etapas \(700000\.00\) precisa ser igual ao valor aprovado do projeto \(1200000\.00\)/)
  })

  it('datas: dentro da vigência do projeto e em sequência, sem sobreposição (400)', async () => {
    const fora = await erroDe(servicos.etapasFinanceiro.sincronizar('p1', [e(1, 1200000, '2025-02-01', '2027-02-28')]))
    expect(fora.message).toMatch(/O início da etapa 1 \(01\/02\/2025\) não pode ser anterior ao início da vigência do projeto/)
    const depois = await erroDe(servicos.etapasFinanceiro.sincronizar('p1', [e(1, 1200000, '2025-03-01', '2027-03-31')]))
    expect(depois.message).toMatch(/O término da etapa 1 \(31\/03\/2027\) não pode ser posterior ao término da vigência do projeto/)
    const sobreposta = await erroDe(
      servicos.etapasFinanceiro.sincronizar('p1', [e(1, 600000, '2025-03-01', '2026-06-30'), e(2, 600000, '2026-06-01', '2027-02-28')])
    )
    expect(sobreposta.message).toMatch(
      /O início da etapa 2 \(01\/06\/2026\) não pode ser anterior ao término da etapa anterior 1 \(30\/06\/2026\)/
    )
  })

  it('números repetidos são recusados e nada é gravado quando o lote falha', async () => {
    const erro = await erroDe(
      servicos.etapasFinanceiro.sincronizar('p1', [e(1, 600000, '2025-03-01', '2025-12-31'), e(1, 600000, '2026-01-01', '2027-02-28')])
    )
    expect(erro.message).toMatch(/números duplicados/)
    expect((await servicos.etapasFinanceiro.porProjeto('p1')).map((x) => x.id)).toEqual(['efu-p1'])
  })

  it('casa pelo id (e deixa renumerar), cria as novas, numera as sem número e apaga as omitidas', async () => {
    const [primeira, segunda] = await servicos.etapasFinanceiro.sincronizar('p1', [
      e(1, 700000, '2025-03-01', '2025-12-31', { id: 'efu-p1' }),
      { dataInicio: '2026-01-01', dataFim: '2027-02-28', valorDistribuido: 500000 },
    ])
    expect(primeira.id).toBe('efu-p1')
    expect(segunda.numero).toBe(2)

    const renumeradas = await servicos.etapasFinanceiro.sincronizar('p1', [e(5, 1200000, '2025-03-01', '2027-02-28', { id: 'efu-p1' })])
    expect(renumeradas.map((x) => [x.id, x.numero])).toEqual([['efu-p1', 5]])
    expect((await servicos.etapasFinanceiro.porProjeto('p1')).map((x) => x.id)).toEqual(['efu-p1'])
  })

  it('não apaga etapa que já tem dedução (409)', async () => {
    const erro = await erroDe(servicos.etapasFinanceiro.sincronizar('prj-exemplo', []))
    expect(erro.status).toBe(409)
    expect(erro.message).toMatch(/Não é possível remover a etapa/)
  })
})
