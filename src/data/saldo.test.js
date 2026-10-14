import { describe, expect, it } from 'vitest'
import { saldoDaRubrica } from './saldo'

const rubrica = { id: 'r2', valorOrcado: 250000, gastoAnterior: 12000 }

describe('saldoDaRubrica', () => {
  it('orçado − gasto anterior − deduções ativas da própria rubrica', () => {
    const deducoes = [
      { rubricaId: 'r2', valor: 48500, ativo: true },
      { rubricaId: 'r2', valor: 1000, ativo: false }, // inativa: não conta
      { rubricaId: 'r4', valor: 90000, ativo: true }, // outra rubrica
    ]
    expect(saldoDaRubrica(rubrica, deducoes)).toBe(250000 - 12000 - 48500)
  })
  it('sem rubrica ou sem valor orçado não há saldo', () => {
    expect(saldoDaRubrica(undefined, [])).toBeNull()
    expect(saldoDaRubrica({ id: 'x', valorOrcado: null }, [])).toBeNull()
  })
  it('pode ficar negativo', () => {
    expect(saldoDaRubrica({ id: 'x', valorOrcado: 100 }, [{ rubricaId: 'x', valor: 150 }])).toBe(-50)
  })
})
