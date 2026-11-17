// Contra o Backend de verdade: concluir etapa (200), datas invertidas (422), reativar e limiares por escopo.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { servicos } from '../../api/servicos'
import { gravarSessao } from '../../api/sessao'

const P = `ZZ-BUG-${Date.now()}`
const limpar = []

beforeAll(async () => {
  const r = await servicos.auth.login(process.env.INTEGRACAO_EMAIL ?? 'admin@sigpro.org', process.env.INTEGRACAO_SENHA ?? 'Admin@2026')
  gravarSessao({ token: r.accessToken ?? r.token, usuario: r.usuario })
})
afterAll(async () => {
  for (const fn of limpar.reverse()) await fn().catch(() => {})
})

describe('bugs de etapa', () => {
  let etapa
  it('concluir a etapa responde 200', async () => {
    const f = await servicos.financiadores.criar({ nome: `${P} Fin`, sigla: `B${P.slice(-10)}` })
    limpar.push(() => servicos.financiadores.remover(f.id))
    const p = await servicos.projetos.criar({ nome: `${P} Proj`, financiadorId: f.id, instituicao: 'ITCBIO', valorOrcado: 1000 })
    limpar.push(() => servicos.projetos.remover(p.id))
    const m = await servicos.metas.criar({ projetoId: p.id, titulo: `${P} Meta` })
    etapa = await servicos.etapas.criar({
      metaId: m.id,
      titulo: `${P} Etapa`,
      dataInicioPrevista: '2026-03-01',
      dataFimPrevista: '2026-04-01',
    })
    expect((await servicos.etapas.atualizar(etapa.id, { status: 'CONCLUIDA' })).status).toBe('CONCLUIDA')
  })

  it('datas invertidas respondem 422, não alteram a etapa e a listagem segue 200', async () => {
    await expect(
      servicos.etapas.atualizar(etapa.id, { dataInicioPrevista: '2026-05-01', dataFimPrevista: '2026-04-01' })
    ).rejects.toMatchObject({ status: 422 })
    await expect(servicos.etapas.atualizar(etapa.id, { dataInicioPrevista: '2026-06-01' })).rejects.toMatchObject({ status: 422 })
    expect((await servicos.etapas.obter(etapa.id)).dataInicioPrevista).toBe('2026-03-01')
    expect(Array.isArray(await servicos.etapas.listar())).toBe(true)
  })
})

describe('reativar e limiares por escopo', () => {
  it('financiador, conta e projeto inativos reativam; limiares de rubrica e meta gravam com escopo', async () => {
    const f = await servicos.financiadores.criar({ nome: `${P} Fin2`, sigla: `C${P.slice(-10)}` })
    const c = await servicos.contas.criar({ nome: `${P} Conta`, financiadorId: f.id })
    await servicos.financiadores.remover(f.id)
    await expect(servicos.contas.reativar(c.id)).rejects.toMatchObject({ status: 400 })
    await servicos.financiadores.reativar(f.id)
    expect((await servicos.contas.listar()).some((x) => x.id === c.id)).toBe(true)

    const p = await servicos.projetos.criar({ nome: `${P} Proj2`, financiadorId: f.id, instituicao: 'ITCBIO', valorOrcado: 1000 })
    const m = await servicos.metas.criar({ projetoId: p.id, titulo: `${P} Meta2` })
    const lm = await servicos.limiares.criar({
      projetoId: p.id,
      escopo: 'META',
      escopoId: m.id,
      nome: `${P} lim`,
      valor: 5,
      carater: 'CRONOGRAMA',
      cor: '#488399',
    })
    expect(lm).toMatchObject({ escopo: 'META', escopoId: m.id })
    await expect(
      servicos.limiares.criar({
        projetoId: p.id,
        escopo: 'META',
        escopoId: m.id,
        nome: `${P} x`,
        valor: 5,
        carater: 'FINANCEIRO',
        cor: '#488399',
      })
    ).rejects.toMatchObject({ status: 400 })
    await servicos.projetos.remover(p.id)
    await servicos.projetos.reativar(p.id)
    expect((await servicos.projetos.listar()).some((x) => x.id === p.id)).toBe(true)
  })
})
