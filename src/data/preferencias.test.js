import { describe, expect, it } from 'vitest'
import { CHAVE_TEMA, gravarTema, lerTema, validarHorasToken } from './preferencias'

describe('tema', () => {
  it('começa no claro e ignora valores desconhecidos', () => {
    expect(lerTema()).toBe('claro')
    localStorage.setItem(CHAVE_TEMA, 'roxo')
    expect(lerTema()).toBe('claro')
  })
  it('lembra o escuro', () => {
    gravarTema('escuro')
    expect(lerTema()).toBe('escuro')
  })
})

describe('horas do token', () => {
  it('valida inteiro entre 1 e 168', () => {
    expect(validarHorasToken('')).toMatch(/Informe/)
    expect(validarHorasToken('2,5')).toMatch(/inteiro/)
    expect(validarHorasToken('0')).toMatch(/mínimo/)
    expect(validarHorasToken('169')).toMatch(/máximo/)
    expect(validarHorasToken('12')).toBeNull()
  })
})
