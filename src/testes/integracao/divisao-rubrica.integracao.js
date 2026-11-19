// Contra o Backend de verdade: divisão manual da rubrica entre as etapas financeiras (% ou R$, somando 100%).
import { beforeAll, describe, expect, it } from 'vitest'
import { servicos } from '../../api/servicos'
import { gravarSessao } from '../../api/sessao'

const P = `ZZ-DIV-${Date.now()}`

beforeAll(async () => {
  const r = await servicos.auth.login(process.env.INTEGRACAO_EMAIL ?? 'admin@sigpro.org', process.env.INTEGRACAO_SENHA ?? 'Admin@2026')
  gravarSessao({ token: r.accessToken ?? r.token, usuario: r.usuario })
})

const valoresDa = async (rubricaId, etapas) => {
  const fatias = (await servicos.rubricasEtapa.listar()).filter((f) => f.rubricaId === rubricaId)
  return etapas.map((e) => {
    const f = fatias.find((x) => x.etapaFinanceiroId === e.id)
    return [Number(f.valorBase), f.ajustadoManualmente]
  })
}

describe('divisão manual da rubrica', () => {
  it('criar, mudar o valor, recusar soma errada e voltar ao automático', async () => {
    const f = await servicos.financiadores.criar({ nome: `${P} Fin`, sigla: `D${P.slice(-10)}` })
    const p = await servicos.projetos.criar({
      nome: `${P} Proj`,
      financiadorId: f.id,
      instituicao: 'ITCBIO',
      valorOrcado: 100000,
      dataInicio: '2026-01-01',
      dataFim: '2026-12-31',
    })
    const etapas = (
      await servicos.etapasFinanceiro.sincronizar(p.id, [
        { numero: 1, dataInicio: '2026-01-01', dataFim: '2026-04-30', valorDistribuido: 50000 },
        { numero: 2, dataInicio: '2026-05-01', dataFim: '2026-08-31', valorDistribuido: 30000 },
        { numero: 3, dataInicio: '2026-09-01', dataFim: '2026-12-31', valorDistribuido: 20000 },
      ])
    ).sort((a, b) => a.numero - b.numero)
    const itens = (...partes) => partes.map((percentual, i) => ({ etapaFinanceiroId: etapas[i].id, percentual }))

    await expect(
      servicos.rubricas.criar({ projetoId: p.id, nome: `${P} R0`, valorOrcado: 1000, fatias: itens(10, 20, 60) })
    ).rejects.toMatchObject({ status: 422 })

    const r = await servicos.rubricas.criar({ projetoId: p.id, nome: `${P} R1`, valorOrcado: 1000, fatias: itens(10, 20, 70) })
    expect(await valoresDa(r.id, etapas)).toEqual([
      [100, true],
      [200, true],
      [700, true],
    ])

    await servicos.rubricas.atualizar(r.id, { valorOrcado: 2000 }) // mantém os percentuais
    expect(await valoresDa(r.id, etapas)).toEqual([
      [200, true],
      [400, true],
      [1400, true],
    ])

    // por valor em R$
    await servicos.rubricas.atualizar(r.id, {
      fatias: [
        { etapaFinanceiroId: etapas[0].id, valor: 1000 },
        { etapaFinanceiroId: etapas[1].id, valor: 500 },
        { etapaFinanceiroId: etapas[2].id, valor: 500 },
      ],
    })
    expect(await valoresDa(r.id, etapas)).toEqual([
      [1000, true],
      [500, true],
      [500, true],
    ])

    await servicos.rubricas.atualizar(r.id, { redistribuicaoAutomatica: true })
    expect(await valoresDa(r.id, etapas)).toEqual([
      [1000, false],
      [600, false],
      [400, false],
    ])
  })
})
