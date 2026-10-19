import { describe, expect, it } from 'vitest'
import { enriquecerRubricas, filtrarRubricas, ordenarRubricas } from './consultaRubricas'
import { filtrarDeducoes } from './filtros'

const projetos = [
  { id: 'p1', apelido: 'PROJ-01', financiadorId: 'f1', contaId: 'c1' },
  { id: 'p2', apelido: 'PROJ-02', financiadorId: 'f2', contaId: 'c2' },
]
const contas = [{ id: 'c1', nome: 'Conta BNB' }, { id: 'c2', nome: 'Conta FINEP' }, { id: 'c3', nome: 'Conta ITCBio' }]
const financiadores = [{ id: 'f1', sigla: 'BNB', nome: 'Banco do Nordeste' }, { id: 'f2', nome: 'FINEP' }]
const rubricas = [
  { id: 'r1', projetoId: 'p1', contaId: null, nome: 'Equipamentos', categoria: 'MATERIAL_PERMANENTE', valorOrcado: 400000, gastoAnterior: 0, valorExecutado: 100000, saldoDisponivel: 300000 },
  { id: 'r2', projetoId: 'p1', contaId: 'c3', nome: 'Reagentes', categoria: 'MATERIAL_CONSUMO', valorOrcado: 250000, gastoAnterior: 12000, valorExecutado: 48500, saldoDisponivel: 201500 },
  { id: 'r3', projetoId: 'p2', contaId: null, nome: 'Bolsas', categoria: 'RECURSOS_HUMANOS', valorOrcado: 800000, gastoAnterior: 0, valorExecutado: 0, saldoDisponivel: 800000 },
]
const lista = enriquecerRubricas(rubricas, projetos, contas, financiadores)

describe('enriquecerRubricas', () => {
  it('a conta efetiva é a da rubrica ou, sem ela, a do projeto', () => {
    expect(lista.find((r) => r.id === 'r1')).toMatchObject({ contaId: 'c1', conta: 'Conta BNB' })
    expect(lista.find((r) => r.id === 'r2')).toMatchObject({ contaId: 'c3', conta: 'Conta ITCBio' })
  })
  it('traz projeto, financiador, gasto e saldo', () => {
    expect(lista.find((r) => r.id === 'r2')).toMatchObject({ projeto: 'PROJ-01', financiador: 'BNB', gasto: 48500, saldo: 250000 - 48500 })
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
  it('ordena por nome, valor orçado e saldo', () => {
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
