// Chaves de recursos (src/config/recursos.js): quais telas escondidas estão ligadas pelo .env.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ligado } from '../../config/recursos'

// RECURSOS é calculado quando o módulo carrega, então cada caso recarrega o módulo com a variável já trocada.
async function carregarCom(env) {
  vi.resetModules()
  for (const [chave, valor] of Object.entries(env)) vi.stubEnv(chave, valor)
  return (await import('../../config/recursos')).RECURSOS
}

afterEach(() => vi.unstubAllEnvs())

describe('ligado', () => {
  it("aceita 'true' e '1', sem diferenciar maiúsculas nem espaços", () => {
    for (const v of ['true', 'TRUE', 'True', '1', ' true ', ' 1 ']) expect(ligado(v), v).toBe(true)
  })

  it('qualquer outro valor, ou a ausência dele, deixa desligado', () => {
    for (const v of ['false', '0', '', 'yes', 'sim', 'verdadeiro', undefined, null]) expect(ligado(v), String(v)).toBe(false)
  })
})

describe('RECURSOS', () => {
  it('liga cada tela pela sua variável', async () => {
    const recursos = await carregarCom({ VITE_RECURSO_GANTT: 'true', VITE_RECURSO_LIMIARES: '1', VITE_RECURSO_HISTORICO: 'true' })
    expect(recursos).toEqual({ gantt: true, limiares: true, historico: true })
  })

  it('uma chave não liga a outra', async () => {
    const recursos = await carregarCom({ VITE_RECURSO_GANTT: 'true', VITE_RECURSO_LIMIARES: 'false', VITE_RECURSO_HISTORICO: 'false' })
    expect(recursos).toEqual({ gantt: true, limiares: false, historico: false })
  })

  it('com as variáveis vazias, tudo fica desligado', async () => {
    const recursos = await carregarCom({ VITE_RECURSO_GANTT: '', VITE_RECURSO_LIMIARES: '', VITE_RECURSO_HISTORICO: '' })
    expect(recursos).toEqual({ gantt: false, limiares: false, historico: false })
  })

  it('o objeto é congelado: ninguém liga uma tela por engano em tempo de execução', async () => {
    const recursos = await carregarCom({ VITE_RECURSO_GANTT: 'false' })
    expect(Object.isFrozen(recursos)).toBe(true)
    expect(() => {
      'use strict'
      recursos.gantt = true
    }).toThrow()
  })
})
