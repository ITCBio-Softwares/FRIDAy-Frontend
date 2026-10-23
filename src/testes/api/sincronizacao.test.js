// @vitest-environment node
// Regras que gravam na API depois que o formulário salva, contra o backend falso (como servicos.test.js).
import { describe, expect, it } from 'vitest'
import { servicos } from '../../api/servicos'
import {
  CAMPO_LIMIARES,
  limiaresExistentes,
  operacoesDeDivisao,
  projetoIdParaLimiares,
  redistribuirRubricasDoProjeto,
  resolverProjetoId,
  sincronizarEtapasFinanceiro,
  sincronizarLimiares,
  sincronizarRubricasEtapa,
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

  it('sincronizarLimiares atualiza os existentes (PUT), cria os novos (POST) e ignora linha em branco', async () => {
    const spec = { escopoLimiar: 'PROJETO' }
    const antes = (await servicos.limiares.listar()).length
    await sincronizarLimiares(
      spec,
      {
        [CAMPO_LIMIARES]: [
          { id: 'l1', nome: ' Atenção 80 ', valor: '80', cor: '#D9A441' },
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

  it('campo vazio: a Etapa Única aberta acompanha o valor orçado e a vigência do projeto', async () => {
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
    const linha = (numero, valorDistribuido) => ({ numero, dataInicio: '2025-03-01', dataFim: '2027-02-28', valorDistribuido })
    await sincronizarEtapasFinanceiro({ recurso: 'projetos' }, { etapasFinanceiro: [linha(1, 700000), linha(2, 500000)] }, 'p1')
    let etapas = (await servicos.etapasFinanceiro.porProjeto('p1')).sort((a, b) => a.numero - b.numero)
    expect(etapas.map((e) => num(e.valorDistribuido))).toEqual([700000, 500000])
    expect(etapas[0].id).toBe('efu-p1')

    await sincronizarEtapasFinanceiro({ recurso: 'projetos' }, { etapasFinanceiro: [linha(1, 1200000)] }, 'p1')
    etapas = await servicos.etapasFinanceiro.porProjeto('p1')
    expect(etapas.map((e) => e.numero)).toEqual([1])
  })
})

describe('fatias das rubricas', () => {
  it('operacoesDeDivisao atualiza a fatia existente e cria a que falta, sem marcar ajuste manual', async () => {
    const etapas = await servicos.etapasFinanceiro.porProjeto('p1')
    await sincronizarEtapasFinanceiro(
      { recurso: 'projetos' },
      {
        etapasFinanceiro: [
          { numero: 1, dataInicio: '2025-03-01', dataFim: '2025-12-31', valorDistribuido: 600000 },
          { numero: 2, dataInicio: '2026-01-01', dataFim: '2027-02-28', valorDistribuido: 600000 },
        ],
      },
      'p1'
    )
    const novas = await servicos.etapasFinanceiro.porProjeto('p1')
    expect(novas).toHaveLength(2)
    const fatias = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'r1')
    await Promise.all(operacoesDeDivisao('r1', 400000, novas, fatias))
    const depois = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'r1')
    expect(depois).toHaveLength(2)
    expect(depois.map((re) => num(re.valorBase))).toEqual([200000, 200000])
    for (const re of depois) expect(re.ajustadoManualmente).toBe(false)
    expect(etapas).toHaveLength(1)
  })

  it('sincronizarRubricasEtapa só age em rubricas e divide o valor total pelas etapas do projeto', async () => {
    const r = await servicos.rubricas.criar({ projetoId: 'prj-exemplo', nome: 'Nova', categoria: 'MATERIAL_CONSUMO', valorOrcado: 100000 })
    await sincronizarRubricasEtapa({ recurso: 'projetos' }, { projetoId: 'prj-exemplo' }, r.id)
    expect((await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === r.id)).toHaveLength(0)

    await sincronizarRubricasEtapa({ recurso: 'rubricas' }, { projetoId: 'prj-exemplo', valorOrcado: '100000' }, r.id)
    const fatias = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === r.id)
    expect(fatias).toHaveLength(3) // o projeto de exemplo tem 3 etapas financeiras
    expect(fatias.reduce((s, re) => s + num(re.valorBase), 0)).toBeCloseTo(100000, 2)
  })

  it('redistribuirRubricasDoProjeto recalcula todas as rubricas do projeto pelos valores novos das etapas', async () => {
    await servicos.etapasFinanceiro.atualizar('efu-p1', { valorDistribuido: 1200000 })
    await redistribuirRubricasDoProjeto('p1')
    const fatias = (await servicos.rubricasEtapa.listar()).filter((re) => re.rubricaId === 'r1')
    expect(fatias).toHaveLength(1)
    expect(num(fatias[0].valorBase)).toBe(400000)
  })
})
