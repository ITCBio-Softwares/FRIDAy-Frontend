import { describe, expect, it } from 'vitest'
import {
  CHAVE_HORAS_TOKEN,
  CHAVE_TEMA,
  HORAS_TOKEN_PADRAO,
  gravarHorasToken,
  gravarTema,
  lerHorasToken,
  lerTema,
  validarHorasToken,
} from './preferencias'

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
  it('usa 9 horas por padrão e descarta valor salvo inválido', () => {
    expect(lerHorasToken()).toBe(HORAS_TOKEN_PADRAO)
    localStorage.setItem(CHAVE_HORAS_TOKEN, '0')
    expect(lerHorasToken()).toBe(HORAS_TOKEN_PADRAO)
  })
  it('lembra o valor gravado', () => {
    gravarHorasToken(24)
    expect(lerHorasToken()).toBe(24)
  })
  it('valida inteiro entre 1 e 168', () => {
    expect(validarHorasToken('')).toMatch(/Informe/)
    expect(validarHorasToken('2,5')).toMatch(/inteiro/)
    expect(validarHorasToken('0')).toMatch(/mínimo/)
    expect(validarHorasToken('169')).toMatch(/máximo/)
    expect(validarHorasToken('12')).toBeNull()
  })
})
