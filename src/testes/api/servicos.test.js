// @vitest-environment node
// Serviços usando o backend falso, que imita os routers e services do backend: formatos (datas DD/MM/AAAA,
// Decimal em texto, listas em array por skip/limit), edição por PUT, exclusão que inativa, travas (409).
import { describe, expect, it } from 'vitest'
import { api } from '../../api/client'
import { servicos } from '../../api/servicos'

const erroDe = (promessa) =>
  promessa.then(
    () => null,
    (e) => e
  )
const SENHA = 'SenhaForte1'

describe('leitura e adaptadores', () => {
  it('projetos: junta o financiador; traz a instituição; datas em ISO e Decimal em texto', async () => {
    const projetos = await servicos.projetos.listar()
    // 3 originais + 5 do seed_financeiro_mock (conta/etapas financeiras/rubrica-etapa).
    expect(projetos).toHaveLength(8)
    expect(projetos[0]).toMatchObject({
      financiador: 'Banco do Nordeste do Brasil',
      instituicao: 'UFPE',
      dataInicio: '2025-03-01',
      dataFim: '2027-02-28',
      valorOrcado: '1200000.00',
    })
  })

  it('projeto detalhado traz financiador, instituição e limiares', async () => {
    const p = await servicos.projetos.obter('p1')
    expect(p.financiador).toBe('Banco do Nordeste do Brasil')
    expect(p.instituicao).toBe('UFPE')
    expect(p.limiares).toHaveLength(5)
    expect(p.limiares[0]).toMatchObject({ nome: 'Atenção Orçamentária', valor: '75.00', carater: 'FINANCEIRO', escopo: 'PROJETO' })
  })

  it('id inexistente dá 404', async () => {
    expect((await erroDe(servicos.projetos.obter('nao-existe'))).status).toBe(404)
  })

  it('rubricas do projeto vêm filtradas, com o rótulo do projeto', async () => {
    const rubricas = await servicos.projetos.rubricas('p1')
    expect(rubricas).toHaveLength(3)
    expect(rubricas[0].projeto).toBe('PROJ-01')
  })

  it('produtos: o projeto vem do próprio produto (projeto_id) e a meta é opcional', async () => {
    const produtos = await servicos.produtos.listar()
    const p = produtos.find((x) => x.id === 'pr1')
    expect(p.projeto).toBe('PROJ-01')
    expect(p.meta).toMatch(/^Meta 2/)
    const semMeta = await servicos.produtos.criar({ projetoId: 'p1', titulo: 'Produto do projeto' })
    expect((await servicos.produtos.listar()).find((x) => x.id === semMeta.id)).toMatchObject({
      projeto: 'PROJ-01',
      meta: null,
      metaId: null,
    })
  })

  it('o cronograma do projeto vem de metas e etapas', async () => {
    const nos = await servicos.projetos.cronograma('p1')
    expect(nos.filter((n) => n.tipo === 'meta').map((n) => n.rotulo)).toEqual([
      'Meta 1 — Coleta e triagem de amostras',
      'Meta 2 — Caracterização dos compostos',
    ])
  })

  it('dashboard (calculado no front, o backend não tem a rota): geral e por instituição', async () => {
    // Inclui os 5 projetos do seed_financeiro_mock (ver src/api/mock/fixtures.js): UFPE ganha
    // prj-solar (850.000) e prj-novo (300.000); ITCBIO ganha prj-exemplo (2.000.000), prj-polos
    // (1.200.000) e prj-arred (100.000).
    expect((await servicos.dashboard()).totalOrcado).toBe(6900000)
    expect((await servicos.dashboard('UFPE')).totalOrcado).toBe(3150000)
    expect((await servicos.dashboard('ITCBIO')).totalOrcado).toBe(3750000)
    const geral = await servicos.dashboard()
    expect(geral.totalExecutado).toBe(2133000)
    expect(geral.saldoGlobal).toBe(6900000 - 2133000)
    expect(geral.distribuicaoFinanciadores.map((f) => f.nome)).toEqual(['BNB', 'FACEPE', 'FINEP', 'EPESA', 'ITCBio'])
  })
})

describe('criação e edição', () => {
  it('meta e etapa recebem o próximo número (o front calcula) e campos fora do schema são descartados', async () => {
    const meta = await servicos.metas.criar({ projetoId: 'p1', titulo: 'Nova meta', descricao: 'não existe no schema' })
    expect(meta.numero).toBe(3)
    expect(meta).not.toHaveProperty('descricao')
    const etapa = await servicos.etapas.criar({ metaId: meta.id, titulo: 'Etapa A', dataFimPrevista: '2026-12-31' })
    expect(etapa.numero).toBe(1)
    expect(etapa.dataFimPrevista).toBe('2026-12-31')
  })

  it('o backend falso exige o número (como o schema MetaCreate), por isso o front calcula', async () => {
    const { api } = await import('../../api/client')
    const erro = await erroDe(api.post('/metas', { projeto_id: 'p1', titulo: 'Sem número' }))
    expect(erro.status).toBe(422)
    expect(erro.campos.numero).toBeTruthy()
  })

  it('valida: 422 com campos e 400 para duplicados', async () => {
    const curto = await erroDe(servicos.metas.criar({ projetoId: 'p1', titulo: 'ab' }))
    expect(curto.status).toBe(422)
    expect(curto.campos.titulo).toMatch(/at least 3/)
    expect((await erroDe(servicos.deducoes.criar({ rubricaId: 'r1', valor: 0 }))).campos.valor).toBeTruthy()
    const erroLimiar = await erroDe(servicos.limiares.criar({ projetoId: 'p1' }))
    expect(erroLimiar.campos.valor).toBeTruthy()
    expect(erroLimiar.campos.carater).toBeTruthy()
    expect(erroLimiar.campos.nome).toBeTruthy()
    expect((await erroDe(servicos.usuarios.criar({ nome: 'Novo', email: 'gabriela@exemplo.org', senha: SENHA }))).status).toBe(400)
    expect((await erroDe(servicos.projetos.criar({ nome: 'Projeto de Teste', apelido: 'PROJ-01' }))).status).toBe(400)
  })

  it('pai inexistente dá 404 com a mensagem do serviço', async () => {
    const erro = await erroDe(servicos.rubricas.criar({ projetoId: 'nao-existe', nome: 'Rubrica' }))
    expect(erro.status).toBe(404)
    expect(erro.message).toMatch(/Projeto/)
  })

  it('usuário: a senha segue a regra do backend (8+, maiúscula, minúscula e número); nunca volta; status padrão ATIVO', async () => {
    const fraca = await erroDe(servicos.usuarios.criar({ nome: 'Fulano', email: 'f@x.co', senha: 'abc12345' }))
    expect(fraca.status).toBe(422)
    expect(fraca.campos.senha).toMatch(/maiúscula/)
    const u = await servicos.usuarios.criar({ nome: 'Fulano', email: 'f@x.co', senha: SENHA })
    expect(u).not.toHaveProperty('senha')
    expect(u.status).toBe('ATIVO')
    expect((await servicos.usuarios.atualizar('u1', { status: 'INATIVO' })).status).toBe('INATIVO')
  })

  it('projeto novo: instituição padrão ITCBIO e nenhum limiar (só os cadastrados valem)', async () => {
    const projeto = await servicos.projetos.criar({ nome: 'Projeto Novo' })
    expect(projeto.instituicao).toBe('ITCBIO')
    const detalhado = await servicos.projetos.obter(projeto.id)
    expect(detalhado.limiares).toEqual([])
  })

  it('produto exige o projeto; meta e etapa são opcionais; status tem padrão (não tem mais prioridade)', async () => {
    const semProjeto = await erroDe(servicos.produtos.criar({ titulo: 'Entrega X' }))
    expect(semProjeto.status).toBe(422)
    expect(semProjeto.campos.projetoId).toBeTruthy()
    const produto = await servicos.produtos.criar({ projetoId: 'p1', titulo: 'Entrega X' })
    expect(produto).toMatchObject({ status: 'PLANEJADO', metaId: null })
    expect(produto.prioridade).toBeUndefined()
    expect((await servicos.produtos.listar()).find((p) => p.id === produto.id).projeto).toBe('PROJ-01')
  })

  it('editar usa PUT parcial: só muda o que veio', async () => {
    const antes = await servicos.projetos.obter('p1')
    const depois = await servicos.projetos.atualizar('p1', { instituicao: 'ITCBIO' })
    expect(depois.instituicao).toBe('ITCBIO')
    expect(depois.nome).toBe(antes.nome)
  })
})

describe('etapas: concluir e datas invertidas (bugs do backend corrigidos)', () => {
  it('concluir uma etapa em andamento grava o status', async () => {
    const meta = await servicos.metas.criar({ projetoId: 'p1', titulo: 'Meta para concluir' })
    const etapa = await servicos.etapas.criar({ metaId: meta.id, titulo: 'Etapa a concluir', status: 'EM_ANDAMENTO' })
    expect((await servicos.etapas.atualizar(etapa.id, { status: 'CONCLUIDA' })).status).toBe('CONCLUIDA')
  })

  it('datas invertidas na edição respondem 422 e não alteram a etapa; enviar só uma das datas confere com a gravada', async () => {
    const meta = await servicos.metas.criar({ projetoId: 'p1', titulo: 'Meta de datas' })
    const etapa = await servicos.etapas.criar({
      metaId: meta.id,
      titulo: 'Etapa de datas',
      dataInicioPrevista: '2026-03-01',
      dataFimPrevista: '2026-04-01',
    })
    expect(
      (await erroDe(servicos.etapas.atualizar(etapa.id, { dataInicioPrevista: '2026-05-01', dataFimPrevista: '2026-04-01' }))).status
    ).toBe(422)
    expect((await erroDe(servicos.etapas.atualizar(etapa.id, { dataInicioPrevista: '2026-06-01' }))).status).toBe(422)
    expect((await erroDe(servicos.etapas.atualizar(etapa.id, { dataFimPrevista: '2026-02-01' }))).status).toBe(422)
    expect(await servicos.etapas.obter(etapa.id)).toMatchObject({ dataInicioPrevista: '2026-03-01', dataFimPrevista: '2026-04-01' })
    expect(await servicos.etapas.listar()).toBeTruthy() // a listagem continua respondendo
  })

  it('produto e projeto também recusam datas invertidas', async () => {
    expect((await erroDe(servicos.projetos.atualizar('p1', { dataInicio: '2030-01-01' }))).status).toBe(422)
    expect(
      (
        await erroDe(
          servicos.produtos.criar({
            projetoId: 'p1',
            titulo: 'Produto invertido',
            dataInicioPrevista: '2026-05-01',
            dataEntregaPrevista: '2026-04-01',
          })
        )
      ).status
    ).toBe(422)
  })
})

describe('exclusão: travas e inativação', () => {
  it('financiador com projetos não pode ser excluído (409)', async () => {
    const erro = await erroDe(servicos.financiadores.remover('f1'))
    expect(erro.status).toBe(409)
    expect(erro.message).toMatch(/vinculado/)
  })

  it('rubrica com deduções e projeto com execução financeira não podem ser excluídos (409)', async () => {
    expect((await erroDe(servicos.rubricas.remover('r2'))).status).toBe(409)
    expect((await erroDe(servicos.projetos.remover('p1'))).status).toBe(409)
  })

  it('usuário: excluir inativa a conta (204); continua na lista, como INATIVO', async () => {
    // u1 é quem está logado nos testes: desativar a si mesmo derrubaria o acesso (403) nas chamadas seguintes.
    await servicos.usuarios.remover('u2')
    const lista = await servicos.usuarios.listar()
    expect(lista.find((u) => u.id === 'u2').status).toBe('INATIVO')
  })

  it('excluir inexistente dá 404', async () => {
    expect((await erroDe(servicos.projetos.remover('nao-existe'))).status).toBe(404)
  })

  it('projeto sem execução é INATIVADO (some das listas) e o financiador dele continua bloqueado', async () => {
    const financiador = await servicos.financiadores.criar({ nome: 'Fin Temp' })
    const projeto = await servicos.projetos.criar({ nome: 'Projeto Temporário', financiadorId: financiador.id, valorOrcado: 10 })
    await servicos.projetos.remover(projeto.id)
    expect((await servicos.projetos.listar()).map((p) => p.id)).not.toContain(projeto.id)
    expect((await servicos.projetos.listarComInativos()).find((p) => p.id === projeto.id)?.ativo).toBe(false) // o registro continua no banco
    expect((await erroDe(servicos.projetos.obter(projeto.id))).status).toBe(404) // mas, como no backend, não abre inativo
    // como no backend: a trava do financiador conta todos os projetos, inclusive os inativados
    expect((await erroDe(servicos.financiadores.remover(financiador.id))).status).toBe(409)
  })

  it('financiador sem projetos é inativado e some da lista', async () => {
    const f = await servicos.financiadores.criar({ nome: 'Fin Solto' })
    await servicos.financiadores.remover(f.id)
    expect((await servicos.financiadores.listar()).map((x) => x.id)).not.toContain(f.id)
  })

  it('meta: bloqueada com produto concluído ou entregue (409); sem eles, inativa a meta, as etapas e os produtos dela', async () => {
    const meta = await servicos.metas.criar({ projetoId: 'p1', titulo: 'Meta temp' })
    const etapa = await servicos.etapas.criar({ metaId: meta.id, titulo: 'Etapa temp' })
    const produto = await servicos.produtos.criar({ projetoId: 'p1', metaId: meta.id, etapaId: etapa.id, titulo: 'Produto temp' })

    await servicos.produtos.atualizar(produto.id, { status: 'ENTREGUE' })
    expect((await erroDe(servicos.metas.remover(meta.id))).status).toBe(409)

    await servicos.produtos.atualizar(produto.id, { status: 'PLANEJADO' })
    await servicos.metas.remover(meta.id)
    // Mesma regra do backend real: meta, etapas e produtos vinculados ficam inativos (ativo=false), não
    // são apagados nem desvinculados — por isso somem das listas (soAtivos), mas continuam ligados entre si.
    expect((await servicos.metas.listar()).map((m) => m.id)).not.toContain(meta.id)
    expect((await servicos.etapas.listar()).map((e) => e.id)).not.toContain(etapa.id)
    expect((await servicos.produtos.listar()).map((p) => p.id)).not.toContain(produto.id)
  })

  it('etapa com produto vinculado não pode ser excluída (409)', async () => {
    const etapa = await servicos.etapas.criar({ metaId: 'm1', titulo: 'Etapa avulsa' })
    await servicos.produtos.criar({ projetoId: 'p1', metaId: 'm1', etapaId: etapa.id, titulo: 'Produto da etapa' })
    expect((await erroDe(servicos.etapas.remover(etapa.id))).status).toBe(409)
    expect((await servicos.etapas.listar()).map((e) => e.id)).toContain(etapa.id)
  })

  it('produto e dedução são inativados e somem das listas', async () => {
    const produto = await servicos.produtos.criar({ projetoId: 'p1', titulo: 'Produto descartável' })
    await servicos.produtos.remover(produto.id)
    expect((await servicos.produtos.listar()).some((p) => p.id === produto.id)).toBe(false)

    const d = await servicos.deducoes.criar({ rubricaEtapaId: 're-r1', valor: 5, situacaoFinanceira: 'PAGO' })
    await servicos.deducoes.remover(d.id)
    expect((await servicos.deducoes.listar()).some((x) => x.id === d.id)).toBe(false)
  })
})

describe('dedução em etapa encerrada', () => {
  // prj-exemplo-e1 (status: encerrada) → rub-equip-e1 é uma fatia dela; ded-001 já está lançada lá.
  it('não deixa criar uma dedução numa fatia de etapa já encerrada (409)', async () => {
    const erro = await erroDe(
      servicos.deducoes.criar({
        rubricaEtapaId: 'rub-equip-e1',
        dataLancamento: '2026-04-01',
        itens: [{ tipo: 'produto', descricao: 'Teste', valor: 10 }],
        situacaoFinanceira: 'A_PAGAR',
      })
    )
    expect(erro.status).toBe(409)
    expect(erro.message).toMatch(/encerrada/)
  })

  it('encerrar e depois reabrir a etapa: a criação é bloqueada e depois volta a funcionar', async () => {
    // efu-p2 é a Etapa Única do projeto p2 (sem etapa seguinte): dá pra encerrar e reabrir sem as travas
    // de ordem que prj-exemplo-e1 (com e2/e3 já com deduções) teria.
    await servicos.etapasFinanceiro.encerrar('efu-p2')
    const erro = await erroDe(
      servicos.deducoes.criar({
        rubricaEtapaId: 're-r4',
        dataLancamento: '2026-04-01',
        itens: [{ tipo: 'produto', descricao: 'Teste', valor: 10 }],
        situacaoFinanceira: 'A_PAGAR',
      })
    )
    expect(erro.status).toBe(409)

    await servicos.etapasFinanceiro.reabrir('efu-p2')
    const d = await servicos.deducoes.criar({
      rubricaEtapaId: 're-r4',
      dataLancamento: '2026-04-01',
      itens: [{ tipo: 'produto', descricao: 'Teste', valor: 10 }],
      situacaoFinanceira: 'A_PAGAR',
    })
    expect(d.rubricaEtapaId).toBe('re-r4')
  })

  it('editar um lançamento já existente na etapa encerrada, sem trocar a fatia, continua permitido', async () => {
    const atualizada = await servicos.deducoes.atualizar('ded-001', { justificativa: 'Correção de digitação' })
    expect(atualizada.justificativa).toBe('Correção de digitação')
  })

  it('não deixa mover um lançamento existente para uma fatia de etapa encerrada (409)', async () => {
    const erro = await erroDe(servicos.deducoes.atualizar('d1', { rubricaEtapaId: 'rub-equip-e1' }))
    expect(erro.status).toBe(409)
  })
})

describe('dados financeiros (conciliação calculada no backend)', () => {
  it('rubrica e projeto devolvem aprovado, total executado, saldo e porcentagem', async () => {
    const [rubrica] = await servicos.rubricas.listar()
    const dados = await servicos.rubricas.dadosFinanceiros(rubrica.id)
    expect(Number(dados.saldo)).toBe(Number(dados.valorOrcado) - Number(dados.totalExecutado))
    expect(typeof dados.porcentagemExecutada).toBe('number')
    const [projeto] = await servicos.projetos.listar()
    expect(Number((await servicos.projetos.dadosFinanceiros(projeto.id)).valorOrcado)).toBe(Number(projeto.valorOrcado))
  })
})

// O backend real tem um bug: RubricaEtapa só calcula `orcado` no model, não `deduzido`/`saldo` — o schema
// sempre devolve o default 0.00 pra eles. `listarRubricasEtapa` (api/listagens.js) contorna isso recalculando
// a partir das deduções de verdade; o mock já calcula certo (handler.js), então este teste serve pra garantir
// que o recálculo do front concorda com o cálculo do mock, não só que "não dá erro".
describe('fatia de rubrica: deduzido/saldo recalculados no front (contorno do bug do backend)', () => {
  it('soma só as deduções ativas daquela fatia — rub-equip-e1 tem só a ded-001 (108.750)', async () => {
    const fatia = (await servicos.rubricasEtapa.listar()).find((f) => f.id === 'rub-equip-e1')
    expect(fatia).toMatchObject({ orcado: '118750.00', deduzido: 108750, saldo: 10000 })
  })

  it('fatia sem nenhuma dedução fica com deduzido zero e saldo igual ao aprovado', async () => {
    const fatia = (await servicos.rubricasEtapa.listar()).find((f) => f.id === 'rub-serv-e3')
    expect(fatia.deduzido).toBe(0)
    expect(fatia.saldo).toBe(Number(fatia.orcado))
  })
})

describe('contas: campos do backend', () => {
  it('guarda e devolve banco, agência, conta e observação (e descarta o que o schema não tem)', async () => {
    const criada = await servicos.contas.criar({
      financiadorId: 'f1',
      nome: 'Conta de teste',
      banco: 'Banco do Brasil',
      agencia: '1234-5',
      conta: '56789-0',
      observacao: 'Repasses de fomento',
      identificador: 'não existe mais',
    })
    expect(criada).toMatchObject({ banco: 'Banco do Brasil', agencia: '1234-5', conta: '56789-0', observacao: 'Repasses de fomento' })
    expect(criada.identificador).toBeUndefined()
    const editada = await servicos.contas.atualizar(criada.id, { agencia: '9999' })
    expect(editada).toMatchObject({ agencia: '9999', conta: '56789-0' })
  })
})

describe('rubricas inativas', () => {
  it('GET /rubricas sem projeto_id devolve as inativas (como o backend); a lista do front e a do projeto as escondem', async () => {
    const r = await servicos.rubricas.criar({
      projetoId: 'p1',
      nome: 'Rubrica a inativar',
      categoria: 'MATERIAL_CONSUMO',
      valorOrcado: 100,
    })
    await servicos.rubricas.remover(r.id)
    const crua = await api.get('/rubricas?skip=0&limit=500')
    expect(crua.find((x) => x.id === r.id)?.ativo).toBe(false)
    expect((await servicos.rubricas.listar()).some((x) => x.id === r.id)).toBe(false)
    expect((await servicos.projetos.rubricas('p1')).some((x) => x.id === r.id)).toBe(false)
  })

  it('o dashboard calculado no front não conta rubrica inativa', async () => {
    const antes = (await servicos.dashboard()).rubricasPorNatureza
    const r = await servicos.rubricas.criar({
      projetoId: 'p1',
      nome: 'Rubrica inativa',
      categoria: 'SERVICO_TERCEIRO',
      naturezaDespesa: 'OUTROS',
      valorOrcado: 40000,
    })
    await servicos.rubricas.remover(r.id)
    expect((await servicos.dashboard()).rubricasPorNatureza).toEqual(antes)
  })
})
