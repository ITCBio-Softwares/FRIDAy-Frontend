// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  calcularDivisao,
  divisaoDaRubrica,
  erroDaDivisao,
  fatiasParaPayload,
  linhasIniciais,
  percentualDoValor,
  reescalarLinhas,
  valorDoPercentual,
} from '../../data/divisaoRubrica'

const etapas = [
  { id: 'e1', numero: 1, valorDistribuido: 50000, status: 'aberta' },
  { id: 'e2', numero: 2, valorDistribuido: 30000, status: 'aberta' },
  { id: 'e3', numero: 3, valorDistribuido: 20000, status: 'aberta' },
]
const comEncerrada = [{ ...etapas[0], status: 'encerrada' }, etapas[1], etapas[2]]
const moeda = (v) => `R$ ${v.toFixed(2)}`
const manual = (...percentuais) => ({
  manual: true,
  linhas: percentuais.map((p, i) => ({ etapaFinanceiroId: etapas[i].id, percentual: String(p) })),
})

describe('conversões entre % e R$', () => {
  it('converte nos dois sentidos', () => {
    expect(valorDoPercentual(1000, 12.5)).toBe(125)
    expect(valorDoPercentual(1000, '33.3333')).toBe(333.33)
    expect(percentualDoValor(1000, 250)).toBe(25)
    expect(percentualDoValor(0, 250)).toBe(0)
  })
})

describe('calcularDivisao', () => {
  it('automática: proporcional ao valor de cada etapa, sempre "ok"', () => {
    const c = calcularDivisao(1000, etapas, [], { manual: false })
    expect(c.linhas.map((l) => l.valor)).toEqual([500, 300, 200])
    expect(c.ok).toBe(true)
    expect(c.manual).toBe(false)
  })

  it('manual somando 100% fecha; diferente de 100% acusa quanto falta ou sobra', () => {
    expect(calcularDivisao(1000, etapas, [], manual(10, 20, 70)).ok).toBe(true)
    const faltando = calcularDivisao(1000, etapas, [], manual(10, 20, 60))
    expect(faltando.ok).toBe(false)
    expect(faltando.diferenca).toBe(100)
    expect(erroDaDivisao(faltando, moeda)).toBe(
      'A divisão entre as etapas deve somar 100% da rubrica; a soma atual é 90% (faltam R$ 100.00).'
    )
    const sobrando = calcularDivisao(1000, etapas, [], manual(50, 50, 50))
    expect(erroDaDivisao(sobrando, moeda)).toContain('sobram R$ 500.00')
  })

  it('tolera 1 centavo de diferença', () => {
    expect(calcularDivisao(100, etapas, [], manual(33.33, 33.33, 33.34)).ok).toBe(true)
    expect(calcularDivisao(100, etapas, [], manual(33.33, 33.33, 33.33)).ok).toBe(true) // 99,99: falta 1 centavo
    expect(calcularDivisao(100, etapas, [], manual(33, 33, 33)).ok).toBe(false)
  })

  it('etapa encerrada fica travada com o valor gravado; as abertas dividem o resto', () => {
    const fatias = [{ etapaFinanceiroId: 'e1', valorBase: 500 }]
    const c = calcularDivisao(1000, comEncerrada, fatias, {
      manual: true,
      linhas: [
        { etapaFinanceiroId: 'e2', percentual: '10' },
        { etapaFinanceiroId: 'e3', percentual: '40' },
      ],
    })
    expect(c.linhas.map((l) => [l.editavel, l.valor])).toEqual([
      [false, 500],
      [true, 100],
      [true, 400],
    ])
    expect(c.travado).toBe(500)
    expect(c.totalAberto).toBe(500)
    expect(c.alvoPercentual).toBe(50)
    expect(c.ok).toBe(true)
  })

  it('rubrica nova com etapa encerrada: a travada usa a parte automática', () => {
    const c = calcularDivisao(1000, comEncerrada, [], { manual: false })
    expect(c.linhas[0]).toMatchObject({ editavel: false, valor: 500 })
  })

  it('valor menor que o travado nas encerradas não fecha', () => {
    const c = calcularDivisao(300, comEncerrada, [{ etapaFinanceiroId: 'e1', valorBase: 500 }], { manual: true, linhas: [] })
    expect(c.excedeTravado).toBe(true)
    expect(erroDaDivisao(c, moeda)).toContain('menor que o já alocado em etapas encerradas')
  })
})

describe('estado do formulário', () => {
  it('payload leva só as etapas abertas, com o percentual', () => {
    expect(fatiasParaPayload(manual(10, 20, 70))).toEqual([
      { etapaFinanceiroId: 'e1', percentual: 10 },
      { etapaFinanceiroId: 'e2', percentual: 20 },
      { etapaFinanceiroId: 'e3', percentual: 70 },
    ])
  })

  it('ao ligar o manual parte da divisão automática, e da gravada quando há', () => {
    expect(linhasIniciais(1000, etapas, []).map((l) => l.percentual)).toEqual(['50', '30', '20'])
    const gravadas = [
      { etapaFinanceiroId: 'e1', valorBase: 100, ajustadoManualmente: true },
      { etapaFinanceiroId: 'e2', valorBase: 200, ajustadoManualmente: true },
      { etapaFinanceiroId: 'e3', valorBase: 700, ajustadoManualmente: true },
    ]
    expect(linhasIniciais(1000, etapas, gravadas).map((l) => l.percentual)).toEqual(['10', '20', '70'])
    expect(divisaoDaRubrica({ valorOrcado: 1000 }, etapas, gravadas).manual).toBe(true)
    expect(
      divisaoDaRubrica(
        { valorOrcado: 1000 },
        etapas,
        gravadas.map((f) => ({ ...f, ajustadoManualmente: false }))
      )
    ).toBeUndefined()
  })

  it('mudar o valor total mantém os percentuais (sem etapa encerrada)', () => {
    const linhas = manual(10, 20, 70).linhas
    expect(reescalarLinhas(linhas, 1000, 2000, etapas, [])).toEqual(linhas)
    expect(calcularDivisao(2000, etapas, [], { manual: true, linhas }).linhas.map((l) => l.valor)).toEqual([200, 400, 1400])
  })

  it('com etapa encerrada, as abertas acompanham a parte que sobra', () => {
    const fatias = [{ etapaFinanceiroId: 'e1', valorBase: 500 }]
    const linhas = [
      { etapaFinanceiroId: 'e2', percentual: '25' },
      { etapaFinanceiroId: 'e3', percentual: '25' },
    ]
    const novas = reescalarLinhas(linhas, 1000, 1400, comEncerrada, fatias)
    const c = calcularDivisao(1400, comEncerrada, fatias, { manual: true, linhas: novas })
    expect(c.linhas.map((l) => l.valor)).toEqual([500, 450, 450])
    expect(c.ok).toBe(true)
  })
})
