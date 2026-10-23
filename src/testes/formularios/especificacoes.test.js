import { describe, expect, it } from 'vitest'
import { FORM_SPECS, listasNecessarias, resolverOpcoes, valorPadrao } from '../../forms/formSpecs'
import { caminhoEdicao, caminhoNovo, prefillDaUrl } from '../../forms/rotas'

describe('FORM_SPECS', () => {
  it('cada formulário tem recurso, tela de origem, ajuda e campos com chave única', () => {
    for (const [chave, spec] of Object.entries(FORM_SPECS)) {
      expect(spec.recurso, `${chave}: recurso`).toBeTruthy()
      expect(spec.lista?.startsWith('/'), `${chave}: lista`).toBe(true)
      expect(spec.ajuda, `${chave}: ajuda`).toBeTruthy()
      const chaves = spec.campos.map((c) => c.chave)
      expect(new Set(chaves).size, `${chave}: chaves repetidas`).toBe(chaves.length)
    }
  })

  it('selects de lista fixa usam { valor, rotulo } com valores únicos', () => {
    for (const spec of Object.values(FORM_SPECS)) {
      for (const campo of spec.campos.filter((c) => Array.isArray(c.opcoes))) {
        const valores = campo.opcoes.map((o) => o.valor)
        expect(new Set(valores).size).toBe(valores.length)
        expect(campo.opcoes.every((o) => o.valor && o.rotulo)).toBe(true)
      }
    }
  })

  it('valores dos enums são os do backend (amostras do enums.py)', () => {
    const valores = (chave, campo) => FORM_SPECS[chave].campos.find((c) => c.chave === campo).opcoes.map((o) => o.valor)
    expect(valores('projeto', 'status')).toContain('PRESTACAO_CONTAS_PARCIAL')
    expect(valores('deducao', 'situacaoFinanceira')).toEqual(['A_PAGAR', 'PAGO'])
    expect(valores('deducao', 'situacaoEnvio')).toEqual(['A_RECEBER', 'RECEBIDO'])
    expect(valores('deducao', 'situacaoNotaFiscal')).toContain('CARTA_CORRECAO_OK')
    expect(valores('rubrica', 'categoria')).toContain('MATERIAL_CONSUMO')
    expect(valores('rubrica', 'naturezaDespesa')).toContain('CONSUMIVEIS_EXPEDIENTE')
    expect(valores('rubrica', 'naturezaDespesa')).toContain('REDISTRIBUICAO_BOLSAS')
    expect(valores('limiar', 'carater')).toEqual(['FINANCEIRO', 'CRONOGRAMA', 'PAGAMENTO'])
    expect(valores('limiar', 'cor')).toContain('#488399')
  })

  it('produto não tem mais campo de prioridade (coluna removida do backend)', () => {
    expect(FORM_SPECS.produto.campos.some((c) => c.chave === 'prioridade')).toBe(false)
  })

  it('só o usuário não tem exclusão', () => {
    const semExclusao = Object.entries(FORM_SPECS)
      .filter(([, s]) => s.excluir === false)
      .map(([k]) => k)
    expect(semExclusao).toEqual(['usuario'])
  })

  it('o Gantt está escondido: a etapa volta para a listagem de projetos', () => {
    expect(FORM_SPECS.etapa.lista).toBe('/projetos')
  })

  it('valorPadrao aceita valor e função', () => {
    expect(valorPadrao({ padrao: 'A_INICIAR' })).toBe('A_INICIAR')
    expect(valorPadrao({ padrao: () => '2026-01-01' })).toBe('2026-01-01')
    expect(valorPadrao({})).toBeUndefined()
    const dataHoje = valorPadrao(FORM_SPECS.deducao.campos.find((c) => c.chave === 'dataLancamento'))
    expect(dataHoje).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('voltarPara leva ao projeto certo', () => {
    expect(FORM_SPECS.rubrica.voltarPara({ projetoId: 'p1' })).toBe('/projetos/p1?aba=financeiro')
    expect(FORM_SPECS.meta.voltarPara({ projetoId: 'p1' })).toBe('/projetos/p1?aba=plano')
    expect(FORM_SPECS.limiar.voltarPara({ projetoId: 'p1' })).toBe('/projetos/p1')
    expect(FORM_SPECS.projeto.voltarPara({}, 'p9')).toBe('/projetos/p9')
    expect(FORM_SPECS.projeto.voltarPara({}, undefined)).toBe('/projetos')
  })
})

describe('opções relacionais', () => {
  it('resolverOpcoes monta { valor, rotulo } a partir das listas da API', () => {
    const listas = { financiadores: [{ id: 'f1', nome: 'Banco', sigla: 'BNB' }], projetos: undefined }
    expect(resolverOpcoes({ opcoes: 'financiadores' }, listas)).toEqual({
      opcoes: [{ valor: 'f1', rotulo: 'BNB — Banco' }],
      carregando: false,
    })
    expect(resolverOpcoes({ opcoes: 'projetos' }, listas).carregando).toBe(true)
  })

  it('filtrarPor mostra só os itens ligados ao valor já escolhido (metas do projeto, etapas da meta)', () => {
    const listas = {
      metas: [
        { id: 'm1', projetoId: 'p1', titulo: 'M1' },
        { id: 'm2', projetoId: 'p2', titulo: 'M2' },
      ],
      etapas: [
        { id: 'e1', metaId: 'm1', titulo: 'E1' },
        { id: 'e2', metaId: 'm2', titulo: 'E2' },
      ],
    }
    const meta = FORM_SPECS.produto.campos.find((c) => c.chave === 'metaId')
    const etapa = FORM_SPECS.produto.campos.find((c) => c.chave === 'etapaId')
    expect(resolverOpcoes(meta, listas, {}).opcoes).toHaveLength(2) // sem projeto escolhido: todas
    expect(resolverOpcoes(meta, listas, { projetoId: 'p1' }).opcoes.map((o) => o.valor)).toEqual(['m1'])
    expect(resolverOpcoes(etapa, listas, { metaId: 'm2' }).opcoes.map((o) => o.valor)).toEqual(['e2'])
    expect(resolverOpcoes(meta, listas, { projetoId: 'p1' }).carregando).toBe(false)
  })

  it('filtrarPor também funciona em opções estáticas (natureza da despesa pela categoria da rubrica)', () => {
    const natureza = FORM_SPECS.rubrica.campos.find((c) => c.chave === 'naturezaDespesa')
    expect(resolverOpcoes(natureza, {}, {}).opcoes.length).toBeGreaterThan(10) // sem categoria: todas
    expect(resolverOpcoes(natureza, {}, { categoria: 'MATERIAL_PERMANENTE' }).opcoes.map((o) => o.valor)).toEqual(['EQUIPAMENTO'])
    expect(resolverOpcoes(natureza, {}, { categoria: 'MATERIAL_CONSUMO' }).opcoes.map((o) => o.valor)).toEqual([
      'INSUMOS_LABORATORIAIS',
      'CONSUMIVEIS_EXPEDIENTE',
      'CONSUMIVEIS_EPI',
      'CONSUMIVEIS_ALIMENTICIOS',
      'CONSUMIVEIS_LIMPEZA',
      'REDISTRIBUICAO_CONSUMIVEIS',
    ])
    expect(resolverOpcoes(natureza, {}, { categoria: 'SERVICO_TERCEIRO' }).opcoes.map((o) => o.valor)).toEqual([
      'LOCACAO_VEICULAR',
      'DESIGNER',
      'COMUNICACAO',
      'DIARIAS',
      'PASSAGENS_AEREAS',
      'COMBUSTIVEIS',
      'ANALISES',
      'JURIDICO',
      'MANUTENCAO',
      'MATERIAIS_GRAFICOS',
      'ALIMENTACAO_CAPACITACAO',
    ])
  })

  it('listasNecessarias devolve só as listas que o formulário usa', () => {
    expect(listasNecessarias(FORM_SPECS.produto).sort()).toEqual(['etapas', 'metas', 'projetos'])
    expect(listasNecessarias(FORM_SPECS.financiador)).toEqual([])
    // limiar: 'projetos'/'rubricas' vêm de `opcoes`; 'metas'/'etapas'/'produtos' vêm de `requerListas`
    // dos 3 campos elementoRelacionado (cascata meta → etapa → produto).
    expect(listasNecessarias(FORM_SPECS.limiar).sort()).toEqual(['etapas', 'metas', 'produtos', 'projetos', 'rubricas'])
  })
})

describe('rotas dos formulários', () => {
  it('monta as URLs de criação e edição', () => {
    expect(caminhoNovo('financiador')).toBe('/financiadores/novo')
    expect(caminhoNovo('rubrica', { projetoId: 'p1', objeto: { x: 1 }, vazio: undefined })).toBe('/rubricas/novo?projetoId=p1')
    expect(caminhoEdicao('deducao', 'd1')).toBe('/deducoes/d1/editar')
    expect(caminhoEdicao('limiar', 'l1')).toBe('/limiares/l1/editar')
  })

  it('escopos são estáticos: não há formulário para eles', () => {
    expect(FORM_SPECS.escopo).toBeUndefined()
    expect(Object.values(FORM_SPECS).some((s) => s.recurso === 'escopos')).toBe(false)
  })

  it('lê o pré-preenchimento da URL só para campos que existem', () => {
    expect(prefillDaUrl(FORM_SPECS.rubrica, new URLSearchParams('projetoId=p1&naoExiste=x'))).toEqual({ projetoId: 'p1' })
    expect(prefillDaUrl(FORM_SPECS.financiador, new URLSearchParams('ativo=false'))).toEqual({ ativo: false })
  })
})
