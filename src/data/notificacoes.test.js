import { describe, expect, it } from 'vitest'
import { deveMostrar, montarAlerta, rotuloIntervalo, textoSobre } from './notificacoes'

const DIA = 24 * 60 * 60 * 1000
const agora = Date.parse('2026-10-13T12:00:00')
const base = { id: 'n', limiarId: 'l', intervaloNotificacao: 7, ultimoEnvio: '2026-10-10T08:00:00', resolvido: false }

describe('deveMostrar', () => {
  it('mostra a que foi disparada e nunca vista', () => {
    expect(deveMostrar(base, {}, agora)).toBe(true)
  })
  it('não mostra resolvida nem a que o limiar ainda não disparou', () => {
    expect(deveMostrar({ ...base, resolvido: true }, {}, agora)).toBe(false)
    expect(deveMostrar({ ...base, ultimoEnvio: null }, {}, agora)).toBe(false)
  })
  it('depois do OK só volta quando passa o intervalo', () => {
    const antiga = { ...base, ultimoEnvio: '2026-09-01T08:00:00' } // disparada bem antes da ciência
    const vista = (diasAtras) => ({ n: new Date(agora - diasAtras * DIA).toISOString() })
    expect(deveMostrar(antiga, vista(0), agora)).toBe(false)
    expect(deveMostrar(antiga, vista(6), agora)).toBe(false)
    expect(deveMostrar(antiga, vista(7), agora)).toBe(true)
  })
  it('volta se o sistema disparou de novo depois da ciência', () => {
    expect(deveMostrar(base, { n: '2026-10-09T00:00:00.000Z' }, agora)).toBe(true)
  })
})

describe('montarAlerta', () => {
  const dados = {
    projetos: [{ id: 'p1', apelido: 'PROJ-01' }],
    rubricas: [{ id: 'r2', nome: 'Reagentes' }],
    metas: [], etapas: [], produtos: [], deducoes: [],
  }
  it('sem escopoId, o elemento é o projeto; financeiro é "orçamento"', () => {
    const l = { id: 'l', projetoId: 'p1', nome: 'Crítico', carater: 'FINANCEIRO', escopo: 'PROJETO', cor: '#E2735F' }
    expect(montarAlerta(base, [l], dados)).toMatchObject({ tipoElemento: 'projeto', elemento: 'PROJ-01', metrica: 'orçamento', cor: '#E2735F', intervalo: 7 })
  })
  it('limiar de rubrica usa o nome da rubrica; cronograma é "prazo"', () => {
    const l = { id: 'l', projetoId: 'p1', nome: 'Quase', carater: 'CRONOGRAMA', escopo: 'RUBRICA', escopoId: 'r2' }
    expect(montarAlerta(base, [l], dados)).toMatchObject({ tipoElemento: 'rubrica', elemento: 'Reagentes', metrica: 'prazo' })
  })
  it('ignora limiar inexistente ou inativo', () => {
    expect(montarAlerta(base, [], dados)).toBeNull()
    expect(montarAlerta(base, [{ id: 'l', projetoId: 'p1', nome: 'x', carater: 'FINANCEIRO', ativo: false }], dados)).toBeNull()
  })
})

it('rotuloIntervalo e textoSobre', () => {
  expect(rotuloIntervalo(1)).toBe('1 dia')
  expect(rotuloIntervalo(7)).toBe('7 dias')
  expect(textoSobre('#7ED957')).not.toBe('#ffffff')
  expect(textoSobre('#8366C9')).toBe('#ffffff')
})
