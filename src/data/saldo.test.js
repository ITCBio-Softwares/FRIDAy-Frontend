import { describe, expect, it } from 'vitest'
import { saldoDaRubrica } from './saldo'

describe('saldoDaRubrica', () => {
  it('orçado − executado, como o backend (o gasto anterior não entra na conta)', () => {
    const rubrica = { id: 'r2', valorOrcado: 250000, gastoAnterior: 12000, valorExecutado: 48500 }
    expect(saldoDaRubrica(rubrica)).toBe(250000 - 48500)
  })
  it('sem rubrica ou sem valor orçado não há saldo', () => {
    expect(saldoDaRubrica(undefined)).toBeNull()
    expect(saldoDaRubrica({ id: 'x', valorOrcado: null })).toBeNull()
  })
  it('pode ficar negativo', () => {
    expect(saldoDaRubrica({ id: 'x', valorOrcado: 100, valorExecutado: 150 })).toBe(-50)
  })
  it('sem valorExecutado (ainda não veio do backend) trata como zero', () => {
    expect(saldoDaRubrica({ id: 'x', valorOrcado: 100 })).toBe(100)
  })
})
