import { describe, expect, it } from 'vitest'
import {
  CHAVE_RESPONSAVEIS,
  chaveDoResponsavel,
  gravarResponsaveis,
  lerResponsaveis,
  ordenarResponsaveis,
  validarResponsavel,
} from './responsaveis'

describe('chaveDoResponsavel', () => {
  it('usa o e-mail (sem caixa) quando existe', () => {
    expect(chaveDoResponsavel({ nome: 'A', email: ' Ana@X.org ' })).toBe(chaveDoResponsavel({ nome: 'B', email: 'ana@x.org' }))
  })
  it('sem e-mail, compara o nome ignorando acento e caixa', () => {
    expect(chaveDoResponsavel({ nome: 'José ', email: '' })).toBe(chaveDoResponsavel({ nome: 'jose', email: null }))
  })
})

describe('validarResponsavel', () => {
  const lista = [{ id: '1', nome: 'Ana Souza', email: 'ana@itcbio.org' }]
  it('aceita nome com e-mail opcional', () => {
    expect(validarResponsavel({ nome: 'Bruno Lima', email: '' }, lista)).toEqual({})
    expect(validarResponsavel({ nome: 'Bruno Lima', email: 'bruno@itcbio.org' }, lista)).toEqual({})
  })
  it('exige nome e e-mail válido', () => {
    expect(validarResponsavel({ nome: ' ', email: '' }, lista).nome).toBe('Informe o nome')
    expect(validarResponsavel({ nome: 'B', email: '' }, lista).nome).toMatch(/pelo menos 2/)
    expect(validarResponsavel({ nome: 'Bruno', email: 'sem-arroba' }, lista).email).toBe('Informe um e-mail válido')
  })
  it('recusa e-mail repetido, mas deixa a própria pessoa manter o seu', () => {
    expect(validarResponsavel({ nome: 'Outra', email: 'ANA@itcbio.org' }, lista).email).toBe('Este e-mail já está cadastrado')
    expect(validarResponsavel({ nome: 'Ana S.', email: 'ana@itcbio.org' }, lista, '1')).toEqual({})
  })
  it('sem e-mail, recusa o mesmo nome', () => {
    expect(validarResponsavel({ nome: 'Carlos', email: '' }, [{ id: '2', nome: 'carlos', email: '' }]).nome).toMatch(/Já existe/)
  })
})

describe('persistência', () => {
  it('lê vazio quando não há nada ou o conteúdo está corrompido', () => {
    expect(lerResponsaveis()).toEqual([])
    localStorage.setItem(CHAVE_RESPONSAVEIS, '{quebrado')
    expect(lerResponsaveis()).toEqual([])
    localStorage.setItem(CHAVE_RESPONSAVEIS, '{"a":1}')
    expect(lerResponsaveis()).toEqual([])
  })
  it('grava e lê de volta, descartando registros sem nome', () => {
    gravarResponsaveis([
      { id: 'x', nome: 'Ana', email: 'a@b.co' },
      { id: 'y', nome: ' ', email: '' },
    ])
    expect(lerResponsaveis()).toEqual([{ id: 'x', nome: 'Ana', email: 'a@b.co' }])
  })
  it('ordena por nome', () => {
    expect(ordenarResponsaveis([{ nome: 'Zélia' }, { nome: 'Ana' }]).map((r) => r.nome)).toEqual(['Ana', 'Zélia'])
  })
})
