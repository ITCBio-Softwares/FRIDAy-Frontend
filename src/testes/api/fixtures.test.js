import { describe, expect, it } from 'vitest'
import * as fx from '../../api/mock/fixturesDemo'

const ids = (lista) => new Set(lista.map((i) => i.id))
const soma = (lista, f) => lista.reduce((s, i) => s + Number(f(i)), 0)
const centavos = (v) => Math.round(v * 100)

describe('base de demonstração (fixturesDemo)', () => {
  it('tem volume suficiente para analisar as telas', () => {
    expect(fx.projetos.length).toBeGreaterThanOrEqual(9)
    expect(fx.rubricas.length).toBeGreaterThanOrEqual(30)
    expect(fx.deducoes.length).toBeGreaterThanOrEqual(100)
    expect(fx.limiares.length).toBeGreaterThanOrEqual(40)
    expect(fx.contas.length).toBeGreaterThanOrEqual(10)
    expect(fx.notificacoes.filter((n) => n.ultimoEnvio).length).toBeGreaterThan(10) // para o "Ver mais" do sino
  })

  it('ids únicos em cada tabela', () => {
    for (const [nome, lista] of Object.entries(fx)) {
      if (!Array.isArray(lista) || lista.length === 0 || !lista[0].id) continue
      expect(ids(lista).size, nome).toBe(lista.length)
    }
  })

  it('referências existem (projeto → financiador/conta, rubrica → projeto, fatia → rubrica/etapa, dedução → fatia, limiar → alvo)', () => {
    const f = ids(fx.financiadores),
      c = ids(fx.contas),
      p = ids(fx.projetos),
      r = ids(fx.rubricas),
      e = ids(fx.etapasFinanceiro)
    const re = ids(fx.rubricasEtapa),
      meta = ids(fx.metas),
      etp = ids(fx.etapas),
      prod = ids(fx.produtos),
      lim = ids(fx.limiares)
    fx.projetos.forEach((x) => {
      expect(f.has(x.financiadorId)).toBe(true)
      expect(c.has(x.contaId)).toBe(true)
    })
    fx.contas.forEach((x) => expect(f.has(x.financiadorId)).toBe(true))
    fx.rubricas.forEach((x) => {
      expect(p.has(x.projetoId)).toBe(true)
      if (x.contaId) expect(c.has(x.contaId)).toBe(true)
    })
    fx.etapasFinanceiro.forEach((x) => expect(p.has(x.projetoId)).toBe(true))
    fx.rubricasEtapa.forEach((x) => {
      expect(r.has(x.rubricaId)).toBe(true)
      expect(e.has(x.etapaFinanceiroId)).toBe(true)
    })
    fx.deducoes.forEach((x) => expect(re.has(x.rubricaEtapaId)).toBe(true))
    fx.metas.forEach((x) => expect(p.has(x.projetoId)).toBe(true))
    fx.etapas.forEach((x) => expect(meta.has(x.metaId)).toBe(true))
    fx.produtos.forEach((x) => {
      expect(p.has(x.projetoId)).toBe(true)
      if (x.metaId) expect(meta.has(x.metaId)).toBe(true)
      if (x.etapaId) expect(etp.has(x.etapaId)).toBe(true)
    })
    fx.notificacoes.forEach((x) => expect(lim.has(x.limiarId)).toBe(true))
    const alvos = { RUBRICA: r, META: meta, ETAPA: etp, PRODUTO: prod }
    fx.limiares.forEach((x) => {
      expect(p.has(x.projetoId)).toBe(true)
      if (x.escopo !== 'PROJETO') expect(alvos[x.escopo].has(x.escopoId)).toBe(true)
    })
  })

  it('as etapas de cada projeto somam o valor aprovado e as fatias de cada rubrica somam o valor total', () => {
    for (const proj of fx.projetos) {
      const etapas = fx.etapasFinanceiro.filter((x) => x.projetoId === proj.id)
      expect(centavos(soma(etapas, (x) => x.valorDistribuido)), proj.apelido).toBe(centavos(proj.valorOrcado))
    }
    for (const rub of fx.rubricas) {
      const fatias = fx.rubricasEtapa.filter((x) => x.rubricaId === rub.id)
      expect(centavos(soma(fatias, (x) => x.valorBase)), rub.nome).toBe(centavos(rub.valorOrcado))
    }
  })

  it('o valor de cada dedução é a soma dos itens', () => {
    for (const d of fx.deducoes) {
      expect(d.itens.length).toBeGreaterThan(0)
      expect(centavos(soma(d.itens, (i) => i.valor)), d.id).toBe(centavos(d.valor))
    }
  })

  it('o repasse das etapas encerradas fecha com o saldo e bate com a sobra recebida na etapa seguinte', () => {
    const encerradas = fx.etapasFinanceiro.filter((x) => x.status === 'encerrada')
    expect(encerradas.length).toBeGreaterThanOrEqual(5)
    for (const e of encerradas) {
      const seguinte = fx.etapasFinanceiro.find((x) => x.projetoId === e.projetoId && x.numero === e.numero + 1)
      if (!seguinte) continue // última etapa: só guarda o saldo final
      expect(centavos(soma(e.repasse, (r) => r.valor))).toBe(centavos(e.sobraRepassada))
      const recebido = fx.rubricasEtapa.filter((x) => x.etapaFinanceiroId === seguinte.id)
      expect(centavos(soma(recebido, (x) => x.sobraRecebida))).toBe(centavos(e.sobraRepassada))
    }
  })

  it('cobre os casos para analisar: saldo negativo, etapa vencida e não encerrada, Etapa Única, conta diferente da do projeto', () => {
    const deduzido = (id) =>
      soma(
        fx.deducoes.filter((d) => d.rubricaEtapaId === id),
        (d) => d.valor
      )
    expect(fx.rubricasEtapa.some((re) => re.valorBase + re.sobraRecebida - deduzido(re.id) < 0)).toBe(true)
    expect(fx.etapasFinanceiro.some((e) => e.status === 'aberta' && e.dataFim < '2026-10-15')).toBe(true)
    expect(fx.projetos.some((p) => fx.etapasFinanceiro.filter((e) => e.projetoId === p.id).length === 1)).toBe(true)
    expect(fx.rubricas.some((r) => r.contaId)).toBe(true)
    expect(fx.deducoes.some((d) => d.situacaoFinanceira === 'A_PAGAR')).toBe(true)
    expect(
      fx.projetos.some((p) =>
        fx.deducoes.every(
          (d) =>
            !fx.rubricasEtapa.some((re) => re.id === d.rubricaEtapaId && fx.rubricas.find((r) => r.id === re.rubricaId).projetoId === p.id)
        )
      )
    ).toBe(true) // projeto sem deduções
  })
})
