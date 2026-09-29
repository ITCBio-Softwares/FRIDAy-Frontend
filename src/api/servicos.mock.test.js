// @vitest-environment node
// Serviços usando o backend falso: formatos do backend (datas DD/MM/AAAA, Decimal em texto, listas paginadas),
// adaptadores, criação/edição/exclusão e regras (travas e cascatas).
import { describe, expect, it } from 'vitest'
import { servicos } from './servicos'

const erroDe = (promessa) => promessa.then(() => null, (e) => e)

describe('leitura e adaptadores', () => {
  it('projetos: junta financiador e escopo, datas em ISO, Decimal em texto', async () => {
    const projetos = await servicos.projetos.listar()
    expect(projetos).toHaveLength(3)
    expect(projetos[0]).toMatchObject({
      financiador: 'Banco do Nordeste do Brasil',
      escopo: 'UFPE',
      dataInicio: '2025-03-01',
      dataFim: '2027-02-28',
      valorOrcado: '1200000.00',
    })
  })

  it('projeto detalhado traz financiador, escopo e limiares', async () => {
    const p = await servicos.projetos.obter('p1')
    expect(p.financiador).toBe('Banco do Nordeste do Brasil')
    expect(p.escopo).toBe('UFPE')
    expect(p.limiares).toHaveLength(3)
    expect(p.limiares[0].porcentagem).toBe('75.00')
  })

  it('id inexistente dá 404', async () => {
    expect((await erroDe(servicos.projetos.obter('nao-existe'))).status).toBe(404)
  })

  it('rubricas do projeto vêm filtradas, com o rótulo do projeto', async () => {
    const rubricas = await servicos.projetos.rubricas('p1')
    expect(rubricas).toHaveLength(3)
    expect(rubricas[0].projeto).toBe('PROJ-01')
  })

  it('produtos: projeto e meta derivados da meta', async () => {
    const produtos = await servicos.produtos.listar()
    const p = produtos.find((x) => x.id === 'pr1')
    expect(p.projeto).toBe('PROJ-01')
    expect(p.meta).toMatch(/^Meta 2/)
  })

  it('cronograma e Gantt vêm de metas e etapas; a meta herda o período das etapas', async () => {
    const nos = await servicos.projetos.cronograma('p1')
    expect(nos.filter((n) => n.tipo === 'meta').map((n) => n.rotulo)).toEqual([
      'Meta 1 — Coleta e triagem de amostras',
      'Meta 2 — Caracterização dos compostos',
    ])
    const gantt = await servicos.cronograma()
    const meta1 = gantt.find((t) => t.id === 'meta-m1')
    expect(meta1).toMatchObject({ start: '2025-03-01', end: '2025-09-30' })
    expect(gantt.every((t) => t.start <= t.end)).toBe(true)
  })

  it('alertas são agrupados pelo tipo', async () => {
    const alertas = await servicos.alertas()
    expect(alertas.find((a) => a.tipo === 'VIGENCIA_VENCENDO').grupo).toBe('cronograma')
    expect(alertas.find((a) => a.tipo === 'ORCAMENTO_CRITICO').grupo).toBe('orcamento')
  })

  it('dashboard: por escopo e geral', async () => {
    expect((await servicos.dashboard()).totalOrcado).toBe(2450000)
    expect((await servicos.dashboard('s1')).totalOrcado).toBe(2000000)
    expect((await servicos.dashboard('s2')).totalOrcado).toBe(450000)
  })

  it('exportação de usuários gera CSV', async () => {
    const { blob, nome } = await servicos.usuarios.exportar()
    expect(nome).toBe('usuarios.csv')
    expect(await blob.text()).toContain('"Nome";"E-mail";"Status"')
  })
})

describe('criação e edição', () => {
  it('meta e etapa são numeradas sozinhas, e campos fora do schema são descartados', async () => {
    const meta = await servicos.metas.criar({ projetoId: 'p1', titulo: 'Nova meta', descricao: 'não existe no schema' })
    expect(meta.numero).toBe(3)
    expect(meta).not.toHaveProperty('descricao')
    const etapa = await servicos.etapas.criar({ metaId: meta.id, titulo: 'Etapa A', dataFimPrevista: '2026-12-31' })
    expect(etapa.numero).toBe(1)
    expect(etapa.dataFimPrevista).toBe('2026-12-31')
  })

  it('valida: 422 com campos, 409 para duplicados', async () => {
    const curto = await erroDe(servicos.metas.criar({ projetoId: 'p1', titulo: 'ab' }))
    expect(curto.status).toBe(422)
    expect(curto.campos.titulo).toMatch(/at least 3/)
    expect((await erroDe(servicos.deducoes.criar({ rubricaId: 'r1', valor: 0 }))).campos.valor).toBeTruthy()
    expect((await erroDe(servicos.limiares.criar({ projetoId: 'p1', tipo: 'ORCAMENTO' }))).campos.porcentagem).toBeTruthy()
    expect((await erroDe(servicos.usuarios.criar({ nome: 'Novo', email: 'gabriela@exemplo.org', senha: '123456' }))).status).toBe(409)
    expect((await erroDe(servicos.escopos.criar({ nome: 'UFPE' }))).status).toBe(409)
  })

  it('usuário: a senha nunca volta e o status padrão é ATIVO', async () => {
    const u = await servicos.usuarios.criar({ nome: 'Fulano', email: 'f@x.co', senha: '123456' })
    expect(u).not.toHaveProperty('senha')
    expect(u.status).toBe('ATIVO')
    expect((await servicos.usuarios.parcial('u1', { status: 'INATIVO' })).status).toBe('INATIVO')
  })

  it('produto usa a meta; valores padrão de prioridade e status', async () => {
    const meta = await servicos.metas.criar({ projetoId: 'p1', titulo: 'Meta para produto' })
    const produto = await servicos.produtos.criar({ metaId: meta.id, titulo: 'Entrega X' })
    expect(produto).toMatchObject({ status: 'PLANEJADO', prioridade: 'MEDIA' })
    expect((await servicos.produtos.listar()).find((p) => p.id === produto.id).projeto).toBe('PROJ-01')
  })

  it('escopos: criar, listar e o projeto passa a usá-lo', async () => {
    const escopo = await servicos.escopos.criar({ nome: 'PARCEIROS' })
    expect((await servicos.escopos.listar()).map((e) => e.nome)).toContain('PARCEIROS')
    await servicos.projetos.atualizar('p3', { escopoId: escopo.id })
    expect((await servicos.projetos.obter('p3')).escopo).toBe('PARCEIROS')
  })
})

describe('exclusão: travas e cascatas', () => {
  it('financiador com projetos não pode ser excluído (409)', async () => {
    const erro = await erroDe(servicos.financiadores.remover('f1'))
    expect(erro.status).toBe(409)
    expect(erro.message).toMatch(/vinculado/)
  })

  it('rubrica com deduções e projeto com execução financeira não podem ser excluídos (409)', async () => {
    expect((await erroDe(servicos.rubricas.remover('r2'))).status).toBe(409)
    expect((await erroDe(servicos.projetos.remover('p1'))).status).toBe(409)
  })

  it('usuário não é excluído (405): a conta é inativada', async () => {
    expect((await erroDe(servicos.usuarios.remover('u1'))).status).toBe(405)
  })

  it('excluir inexistente dá 404', async () => {
    expect((await erroDe(servicos.projetos.remover('nao-existe'))).status).toBe(404)
  })

  it('projeto sem execução: cascata em rubricas, metas, etapas, produtos e limiares', async () => {
    const financiador = await servicos.financiadores.criar({ nome: 'Fin Temp' })
    const projeto = await servicos.projetos.criar({ nome: 'Projeto Temporário', financiadorId: financiador.id, valorOrcado: 10 })
    const rubrica = await servicos.rubricas.criar({ projetoId: projeto.id, nome: 'R temp' })
    const meta = await servicos.metas.criar({ projetoId: projeto.id, titulo: 'Meta temp' })
    const etapa = await servicos.etapas.criar({ metaId: meta.id, titulo: 'Etapa temp' })
    const produto = await servicos.produtos.criar({ metaId: meta.id, etapaId: etapa.id, titulo: 'Produto temp' })
    await servicos.limiares.criar({ projetoId: projeto.id, tipo: 'ORCAMENTO', porcentagem: 80 })

    expect((await erroDe(servicos.financiadores.remover(financiador.id))).status).toBe(409)

    await servicos.etapas.remover(etapa.id) // o produto fica sem etapa
    expect((await servicos.produtos.listar()).find((p) => p.id === produto.id).etapaId).toBeNull()

    await servicos.projetos.remover(projeto.id)
    const ids = async (recurso) => (await servicos[recurso].listar()).map((x) => x.id)
    expect(await ids('projetos')).not.toContain(projeto.id)
    expect(await ids('rubricas')).not.toContain(rubrica.id)
    expect(await ids('metas')).not.toContain(meta.id)
    expect(await ids('produtos')).not.toContain(produto.id)
    expect((await erroDe(servicos.projetos.obter(projeto.id))).status).toBe(404)
    await servicos.financiadores.remover(financiador.id) // agora liberado
  })

  it('excluir um escopo solta os projetos dele', async () => {
    const escopo = await servicos.escopos.criar({ nome: 'TEMP' })
    await servicos.projetos.atualizar('p3', { escopoId: escopo.id })
    await servicos.escopos.remover(escopo.id)
    expect((await servicos.projetos.obter('p3')).escopoId).toBeNull()
  })

  it('dedução pode ser excluída (estorno)', async () => {
    const d = await servicos.deducoes.criar({ rubricaId: 'r1', valor: 5, statusFinanceiro: 'PAGO' })
    await servicos.deducoes.remover(d.id)
    expect((await servicos.deducoes.listar()).some((x) => x.id === d.id)).toBe(false)
  })
})
