// Senhas do backend falso: o hash é determinístico, não guarda o texto da senha, e nenhuma fixture guarda senha em
// texto claro (só o `senhaHash`).
import { describe, expect, it } from 'vitest'
import * as fixtures from './fixtures'
import * as fixturesDemo from './fixturesDemo'
import { hashSenha, verificarSenha } from './senhas'

describe('hash de senha do mock', () => {
  it('é determinístico, não guarda o texto da senha e diferencia senhas parecidas', async () => {
    const a = await hashSenha('SenhaForte1')
    expect(a).toBe(await hashSenha('SenhaForte1'))
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(a).not.toContain('SenhaForte1')
    expect(a).not.toBe(await hashSenha('SenhaForte2'))
  })

  it('verificarSenha confere a senha contra o hash e recusa hash ausente', async () => {
    const hash = await hashSenha('Admin@2026')
    expect(await verificarSenha('Admin@2026', hash)).toBe(true)
    expect(await verificarSenha('admin@2026', hash)).toBe(false)
    expect(await verificarSenha('Admin@2026', undefined)).toBe(false)
    expect(await verificarSenha('Admin@2026', null)).toBe(false)
  })
})

describe.each([
  ['base de testes', fixtures.usuarios],
  ['base de demonstração', fixturesDemo.usuarios],
])('usuários da %s', (_nome, usuarios) => {
  it('nenhuma fixture guarda a senha em texto claro (só senhaHash)', () => {
    for (const u of usuarios) {
      expect(u.senha, u.email).toBeUndefined()
      expect(u.senhaHash, u.email).toMatch(/^[0-9a-f]{64}$/)
    }
  })
})
