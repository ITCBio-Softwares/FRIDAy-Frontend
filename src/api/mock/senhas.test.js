// Senhas do backend falso: o que está em docs/SENHAS_MOCK.md tem que ser exatamente o que as fixtures aceitam.
// Se alguém trocar um hash (ou a pimenta) sem atualizar o documento, ou o contrário, o login manual deixa de
// funcionar sem aviso. Aqui a tabela do .md é lida e cada senha é conferida contra o `senhaHash` do usuário.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as fixtures from './fixtures'
import * as fixturesDemo from './fixturesDemo'
import { hashSenha, verificarSenha } from './senhas'

const doc = readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'docs', 'SENHAS_MOCK.md'), 'utf8')

// Linhas "| e-mail | `senha` | status |" de uma seção do documento (do título dela até o próximo "## ").
function linhasDaSecao(titulo) {
  const inicio = doc.indexOf(titulo)
  const fim = doc.indexOf('\n## ', inicio + 1)
  const trecho = doc.slice(inicio, fim === -1 ? undefined : fim)
  return [...trecho.matchAll(/^\| (\S+@\S+) \| `([^`]+)` \| ([^|]+) \|$/gm)].map(([, email, senha, status]) => ({
    email,
    senha,
    status: status.trim(),
  }))
}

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
  ['## Base de testes', fixtures.usuarios],
  ['## Base de demonstração', fixturesDemo.usuarios],
])('%s (docs/SENHAS_MOCK.md × fixtures)', (secao, usuarios) => {
  const linhas = linhasDaSecao(secao)

  it('o documento lista todos os usuários da base, e só eles', () => {
    expect(linhas.map((l) => l.email).sort()).toEqual(usuarios.map((u) => u.email).sort())
  })

  it('a senha documentada confere com o senhaHash de cada usuário', async () => {
    for (const { email, senha } of linhas) {
      const usuario = usuarios.find((u) => u.email === email)
      expect(await verificarSenha(senha, usuario.senhaHash), email).toBe(true)
    }
  })

  it('o status documentado confere com o da fixture (Ativo ou Inativo)', () => {
    for (const { email, status } of linhas) {
      const usuario = usuarios.find((u) => u.email === email)
      expect(status.startsWith('Ativo'), email).toBe(usuario.status === 'ATIVO')
    }
  })

  it('toda senha documentada segue a regra do backend (8+, maiúscula, minúscula e número)', () => {
    for (const { senha } of linhas) {
      expect(senha.length).toBeGreaterThanOrEqual(8)
      expect(senha).toMatch(/[A-Z]/)
      expect(senha).toMatch(/[a-z]/)
      expect(senha).toMatch(/\d/)
    }
  })

  it('nenhuma fixture guarda a senha em texto claro (só senhaHash)', () => {
    for (const u of usuarios) {
      expect(u.senha, u.email).toBeUndefined()
      expect(u.senhaHash, u.email).toMatch(/^[0-9a-f]{64}$/)
    }
  })
})
