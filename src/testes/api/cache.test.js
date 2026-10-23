import { describe, expect, it, vi } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import * as handler from '../../api/mock/handler'
import { AFETA, CHAVES, invalidarRecurso, invalidarRecursos } from '../../api/chaves'
import { colecaoCrua } from '../../api/colecoes'
import { queryClient } from '../../api/queryClient'
import { servicos } from '../../api/servicos'

const invalidada = (cliente, chave) => cliente.getQueryState(chave).isInvalidated

describe('chaves de cache', () => {
  it('cada coleção tem uma chave só e todo recurso gravável declara o que afeta', () => {
    expect(new Set(Object.values(CHAVES)).size).toBe(Object.values(CHAVES).length)
    for (const recurso of [
      'financiadores',
      'contas',
      'projetos',
      'rubricas',
      'deducoes',
      'metas',
      'etapas',
      'produtos',
      'limiares',
      'usuarios',
      'etapasFinanceiro',
      'rubricasEtapa',
      'notificacoes',
    ]) {
      expect(AFETA[recurso], recurso).toContain(CHAVES[recurso])
    }
  })
})

describe('invalidação seletiva', () => {
  const semear = () => {
    const cliente = new QueryClient()
    const chaves = [
      [CHAVES.projetos],
      [CHAVES.projetos, 'p1'],
      [CHAVES.projetos, 'p1', 'rubricas'],
      [CHAVES.projetos, 'p1', 'cronograma'],
      [CHAVES.rubricas],
      [CHAVES.rubricas, 'r1', 'dados-financeiros'],
      [CHAVES.deducoes],
      [CHAVES.usuarios],
      [CHAVES.limiares, 'porProjeto', 'p1'],
      [CHAVES.notificacoes],
      ['crua', '/projetos'],
      ['crua', '/usuarios'],
      ['crua', '/deducoes'],
    ]
    for (const chave of chaves) cliente.setQueryData(chave, [])
    return { cliente, chaves }
  }

  it('usuário só invalida usuários', () => {
    const { cliente, chaves } = semear()
    invalidarRecurso(cliente, 'usuarios')
    expect(chaves.filter((c) => invalidada(cliente, c))).toEqual([[CHAVES.usuarios], ['crua', '/usuarios']])
  })

  it('dedução invalida rubricas e projetos (com as chaves aninhadas e as cruas) e não mexe em usuários nem no cronograma da meta', () => {
    const { cliente } = semear()
    invalidarRecurso(cliente, 'deducoes')
    for (const chave of [
      [CHAVES.deducoes],
      ['crua', '/deducoes'],
      [CHAVES.rubricas, 'r1', 'dados-financeiros'],
      [CHAVES.projetos, 'p1'],
      [CHAVES.projetos, 'p1', 'rubricas'],
      [CHAVES.notificacoes],
    ]) {
      expect(invalidada(cliente, chave), chave.join('/')).toBe(true)
    }
    expect(invalidada(cliente, [CHAVES.usuarios])).toBe(false)
    expect(invalidada(cliente, [CHAVES.limiares, 'porProjeto', 'p1'])).toBe(false)
  })

  it('meta invalida só o cronograma do projeto, sem recarregar a lista de projetos', () => {
    const { cliente } = semear()
    invalidarRecurso(cliente, 'metas')
    expect(invalidada(cliente, [CHAVES.projetos, 'p1', 'cronograma'])).toBe(true)
    expect(invalidada(cliente, [CHAVES.projetos])).toBe(false)
    expect(invalidada(cliente, [CHAVES.projetos, 'p1'])).toBe(false)
    expect(invalidada(cliente, [CHAVES.limiares, 'porProjeto', 'p1'])).toBe(true)
  })

  it('a união de vários recursos é uma única chamada de invalidação (cada consulta ativa recarrega uma vez)', () => {
    const cliente = new QueryClient()
    const espiao = vi.spyOn(cliente, 'invalidateQueries')
    invalidarRecursos(cliente, ['financiadores', 'projetos', 'contas'])
    expect(espiao).toHaveBeenCalledTimes(1)
  })
})

describe('colecaoCrua', () => {
  const contar = () => {
    const original = handler.tratar
    const gets = []
    vi.spyOn(handler, 'tratar').mockImplementation((metodo, caminho, corpo) => {
      if (metodo === 'GET') gets.push(caminho)
      return original(metodo, caminho, corpo)
    })
    return gets
  }

  it('reaproveita a lista enquanto vale e baixa de novo depois de uma gravação ou invalidação', async () => {
    const gets = contar()
    await colecaoCrua('/financiadores')
    await colecaoCrua('/financiadores')
    expect(gets.filter((g) => g.startsWith('/financiadores'))).toHaveLength(1)

    await servicos.financiadores.criar({ nome: 'Novo financiador do teste' })
    expect((await colecaoCrua('/financiadores')).some((f) => f.nome === 'Novo financiador do teste')).toBe(true)
    expect(gets.filter((g) => g.startsWith('/financiadores'))).toHaveLength(2)

    invalidarRecurso(queryClient, 'financiadores')
    await colecaoCrua('/financiadores')
    expect(gets.filter((g) => g.startsWith('/financiadores'))).toHaveLength(3)
    vi.restoreAllMocks()
  })
})
