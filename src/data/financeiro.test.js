import { describe, expect, it } from 'vitest'
import { dividirPorEtapas, saldoDaRubricaEtapa } from './financeiro'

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
  it('orçado (valor-base + sobra recebida) menos deduzido', () => {
    expect(saldoDaRubricaEtapa({ valorBase: 40625, sobraRecebida: 10000, deduzido: 20000 })).toBe(30625)
  })
  it('pode ficar negativo (sobra recebida negativa, "a pagar" de outra etapa)', () => {
    expect(saldoDaRubricaEtapa({ valorBase: 73125, sobraRecebida: 13750, deduzido: 90000 })).toBe(-3125)
  })
})
