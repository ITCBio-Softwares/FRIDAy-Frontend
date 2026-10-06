import { describe, expect, it } from 'vitest'
import { periodoDoMes } from './filtros'

describe('periodoDoMes', () => {
  it('devolve o primeiro e o último dia do mês, com o número certo de dias', () => {
    expect(periodoDoMes('2025-06')).toEqual({ de: '2025-06-01', ate: '2025-06-30' })
    expect(periodoDoMes('2025-01')).toEqual({ de: '2025-01-01', ate: '2025-01-31' })
    expect(periodoDoMes('2025-02')).toEqual({ de: '2025-02-01', ate: '2025-02-28' }) // 2025 não é bissexto
    expect(periodoDoMes('2024-02')).toEqual({ de: '2024-02-01', ate: '2024-02-29' }) // 2024 é bissexto
  })
})
