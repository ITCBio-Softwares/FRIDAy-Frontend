import { describe, expect, it } from 'vitest'
import {
  distribuirIgualmente,
  dividirPorEtapas,
  montarFatias,
  saldoDaRubricaEtapa,
  situacaoDaEtapa,
  statusDaEtapa,
} from '../../data/financeiro'
import { enriquecerRubricas, filtrarRubricas, ordenarRubricas } from '../../data/consultaRubricas'
import { filtrarDeducoes } from '../../data/filtros'

describe('financeiro', () => {
  describe('dividirPorEtapas', () => {
    it('divide proporcionalmente pela distribuição de cada etapa (EXEMPLO-3ETAPAS do seed)', () => {
      const etapas = [
        { id: 'e1', numero: 1, valorDistribuido: 950000 },
        { id: 'e2', numero: 2, valorDistribuido: 325000 },
        { id: 'e3', numero: 3, valorDistribuido: 725000 },
      ]
      expect(dividirPorEtapas(250000, etapas)).toEqual([
        { etapaFinanceiroId: 'e1', valorBase: 118750 },
        { etapaFinanceiroId: 'e2', valorBase: 40625 },
        { etapaFinanceiroId: 'e3', valorBase: 90625 },
      ])
    })

    it('joga a diferença de centavos na última etapa (TESTE-ARREDONDAMENTO do seed)', () => {
      const etapas = [
        { id: 'e1', numero: 1, valorDistribuido: 33333.33 },
        { id: 'e2', numero: 2, valorDistribuido: 33333.33 },
        { id: 'e3', numero: 3, valorDistribuido: 33333.34 },
      ]
      const fatias = dividirPorEtapas(10000.01, etapas)
      expect(fatias).toEqual([
        { etapaFinanceiroId: 'e1', valorBase: 3333.34 },
        { etapaFinanceiroId: 'e2', valorBase: 3333.34 },
        { etapaFinanceiroId: 'e3', valorBase: 3333.33 },
      ])
      expect(fatias.reduce((s, f) => s + f.valorBase, 0)).toBeCloseTo(10000.01, 2)
    })

    it('sem etapas, ou soma distribuída zero, não divide nada', () => {
      expect(dividirPorEtapas(1000, [])).toEqual([])
      expect(dividirPorEtapas(1000, [{ id: 'e1', numero: 1, valorDistribuido: 0 }])).toEqual([])
    })

    it('aceita as etapas fora de ordem (ordena pelo número antes de dividir)', () => {
      const etapas = [
        { id: 'e2', numero: 2, valorDistribuido: 500 },
        { id: 'e1', numero: 1, valorDistribuido: 500 },
      ]
      expect(dividirPorEtapas(100, etapas)).toEqual([
        { etapaFinanceiroId: 'e1', valorBase: 50 },
        { etapaFinanceiroId: 'e2', valorBase: 50 },
      ])
    })
  })

  describe('saldoDaRubricaEtapa', () => {
    it('aprovado (valor-base + sobra recebida) menos deduzido', () => {
      expect(saldoDaRubricaEtapa({ valorBase: 40625, sobraRecebida: 10000, deduzido: 20000 })).toBe(30625)
    })
    it('pode ficar negativo (sobra recebida negativa, "a pagar" de outra etapa)', () => {
      expect(saldoDaRubricaEtapa({ valorBase: 73125, sobraRecebida: 13750, deduzido: 90000 })).toBe(-3125)
    })
  })

  describe('statusDaEtapa', () => {
    const etapa = { dataInicio: '2026-01-01', dataFim: '2026-06-30', status: 'aberta' }

    it('é aberta até a data de fim e encerrada depois dela', () => {
      expect(statusDaEtapa(etapa, '2026-06-30')).toEqual({ valor: 'aberta', manual: false, pendenteRepasse: false })
      expect(statusDaEtapa(etapa, '2026-07-01')).toEqual({ valor: 'encerrada', manual: false, pendenteRepasse: true })
    })
    it('encerrar manualmente vale antes do fim e não fica pendente de repasse', () => {
      expect(statusDaEtapa({ ...etapa, status: 'encerrada' }, '2026-03-01')).toEqual({
        valor: 'encerrada',
        manual: true,
        pendenteRepasse: false,
      })
    })
    it('sem data de fim só encerra manualmente', () => {
      expect(statusDaEtapa({ status: 'aberta' }, '2099-01-01').valor).toBe('aberta')
    })
  })

  describe('distribuirIgualmente', () => {
    it('divide em centavos e joga a diferença na última parte', () => {
      expect(distribuirIgualmente(100, 3)).toEqual([33.33, 33.33, 33.34])
      expect(distribuirIgualmente(90, 3)).toEqual([30, 30, 30])
    })
    it('aceita total negativo e a soma fecha exata', () => {
      const partes = distribuirIgualmente(-100, 3)
      expect(partes.reduce((s, v) => s + v, 0)).toBeCloseTo(-100, 2)
    })
    it('sem rubricas, não há o que dividir', () => {
      expect(distribuirIgualmente(50, 0)).toEqual([])
    })
  })

  describe('situacaoDaEtapa', () => {
    const etapa = { dataInicio: '2026-01-01', dataFim: '2026-06-30', status: 'aberta' }
    it('classifica em encerrada, atual e aberta', () => {
      expect(situacaoDaEtapa(etapa, '2025-12-31')).toBe('aberta')
      expect(situacaoDaEtapa(etapa, '2026-03-01')).toBe('atual')
      expect(situacaoDaEtapa(etapa, '2026-07-01')).toBe('encerrada')
      expect(situacaoDaEtapa({ ...etapa, status: 'encerrada' }, '2026-03-01')).toBe('encerrada')
      expect(situacaoDaEtapa({ status: 'aberta' }, '2099-01-01')).toBe('atual')
    })
  })

  describe('montarFatias', () => {
    const rubricas = [{ id: 'r1', nome: 'Equipamentos', projeto: 'PROJ-01' }]
    const etapasFinanceiro = [
      { id: 'e1', projetoId: 'p1', numero: 1, status: 'encerrada' },
      { id: 'e2', projetoId: 'p1', numero: 2, status: 'aberta' },
    ]
    const rubricasEtapa = [
      { id: 're1', rubricaId: 'r1', etapaFinanceiroId: 'e1', valorBase: 1000, sobraRecebida: 0, deduzido: 0 },
      { id: 're2', rubricaId: 'r1', etapaFinanceiroId: 'e2', valorBase: 1000, sobraRecebida: 0, deduzido: 0 },
    ]

    it('marca etapaEncerrada pelo status manual da etapa (não pela vigência)', () => {
      const fatias = montarFatias({ rubricas, etapasFinanceiro, rubricasEtapa })
      expect(fatias.find((f) => f.id === 're1')).toMatchObject({ etapaEncerrada: true })
      expect(fatias.find((f) => f.id === 're2')).toMatchObject({ etapaEncerrada: false })
    })
  })
})

describe('consultaRubricas', () => {
  const projetos = [
    { id: 'p1', apelido: 'PROJ-01', financiadorId: 'f1', contaId: 'c1' },
    { id: 'p2', apelido: 'PROJ-02', financiadorId: 'f2', contaId: 'c2' },
  ]
  const contas = [
    { id: 'c1', nome: 'Conta BNB' },
    { id: 'c2', nome: 'Conta FINEP' },
    { id: 'c3', nome: 'Conta ITCBio' },
  ]
  const financiadores = [
    { id: 'f1', sigla: 'BNB', nome: 'Banco do Nordeste' },
    { id: 'f2', nome: 'FINEP' },
  ]
  const rubricas = [
    {
      id: 'r1',
      projetoId: 'p1',
      contaId: null,
      nome: 'Equipamentos',
      categoria: 'MATERIAL_PERMANENTE',
      valorOrcado: 400000,
      gastoAnterior: 0,
      valorExecutado: 100000,
      saldoDisponivel: 300000,
    },
    {
      id: 'r2',
      projetoId: 'p1',
      contaId: 'c3',
      nome: 'Reagentes',
      categoria: 'MATERIAL_CONSUMO',
      valorOrcado: 250000,
      gastoAnterior: 12000,
      valorExecutado: 48500,
      saldoDisponivel: 201500,
    },
    {
      id: 'r3',
      projetoId: 'p2',
      contaId: null,
      nome: 'Bolsas',
      categoria: 'RECURSOS_HUMANOS',
      valorOrcado: 800000,
      gastoAnterior: 0,
      valorExecutado: 0,
      saldoDisponivel: 800000,
    },
  ]
  const lista = enriquecerRubricas(rubricas, projetos, contas, financiadores)

  describe('enriquecerRubricas', () => {
    it('a conta efetiva é a da rubrica ou, sem ela, a do projeto', () => {
      expect(lista.find((r) => r.id === 'r1')).toMatchObject({ contaId: 'c1', conta: 'Conta BNB' })
      expect(lista.find((r) => r.id === 'r2')).toMatchObject({ contaId: 'c3', conta: 'Conta ITCBio' })
    })
    it('traz projeto, financiador, gasto e saldo', () => {
      expect(lista.find((r) => r.id === 'r2')).toMatchObject({
        projeto: 'PROJ-01',
        financiador: 'BNB',
        gasto: 48500,
        saldo: 250000 - 48500,
      })
      expect(lista.find((r) => r.id === 'r3').financiador).toBe('FINEP')
    })
  })

  describe('filtrarRubricas', () => {
    it('busca por nome, projeto ou conta', () => {
      expect(filtrarRubricas(lista, { busca: 'reag' }).map((r) => r.id)).toEqual(['r2'])
      expect(filtrarRubricas(lista, { busca: 'finep' }).map((r) => r.id)).toEqual(['r3'])
    })
    it('filtra por projeto, financiador, conta e categoria', () => {
      expect(filtrarRubricas(lista, { projetoId: 'p1' })).toHaveLength(2)
      expect(filtrarRubricas(lista, { financiadorId: 'f2' }).map((r) => r.id)).toEqual(['r3'])
      expect(filtrarRubricas(lista, { contaId: 'c3' }).map((r) => r.id)).toEqual(['r2'])
      expect(filtrarRubricas(lista, { categoria: 'RECURSOS_HUMANOS' }).map((r) => r.id)).toEqual(['r3'])
    })
  })

  describe('ordenarRubricas', () => {
    it('ordena por nome, valor aprovado e saldo', () => {
      expect(ordenarRubricas(lista, 'nome').map((r) => r.id)).toEqual(['r3', 'r1', 'r2'])
      expect(ordenarRubricas(lista, 'orcado_desc').map((r) => r.id)).toEqual(['r3', 'r1', 'r2'])
      expect(ordenarRubricas(lista, 'saldo_asc').map((r) => r.id)).toEqual(['r2', 'r1', 'r3'])
    })
  })

  describe('filtrarDeducoes: conta, etapa e rubrica', () => {
    const deducoes = [
      { id: 'a', contaId: 'c1', etapaFinanceiroNumero: 1, rubricaId: 'r1' },
      { id: 'b', contaId: 'c1', etapaFinanceiroNumero: 2, rubricaId: 'r2' },
      { id: 'c', contaId: 'c2', etapaFinanceiroNumero: 2, rubricaId: 'r3' },
    ]
    it('filtra por conta, número da etapa e rubrica (e combina)', () => {
      expect(filtrarDeducoes(deducoes, { contaId: 'c1' }).map((d) => d.id)).toEqual(['a', 'b'])
      expect(filtrarDeducoes(deducoes, { etapa: '2' }).map((d) => d.id)).toEqual(['b', 'c'])
      expect(filtrarDeducoes(deducoes, { rubricaId: 'r3' }).map((d) => d.id)).toEqual(['c'])
      expect(filtrarDeducoes(deducoes, { contaId: 'c1', etapa: '2' }).map((d) => d.id)).toEqual(['b'])
    })
  })
})
