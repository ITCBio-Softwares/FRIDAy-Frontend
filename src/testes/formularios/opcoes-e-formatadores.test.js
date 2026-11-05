import { describe, expect, it } from 'vitest'
import { situacaoNotaFiscalOpcoes, statusProdutoOpcoes } from '../../data/enums'
import { formatarData, formatarMoeda, rotuloDe, rotuloEtapa, rotuloMeta, rotuloDoModulo, rotuloProjeto } from '../../data/formatadores'
import { corPorcentagem } from '../../data/cores'
import { FILTRO_SEM_FINANCIADOR, filtrarFinanciadores, filtrarProjetos, normalizar } from '../../data/filtros'

describe('formatação', () => {
  it('formatarData converte ISO para DD/MM/AAAA sem mexer no fuso', () => {
    expect(formatarData('2026-03-01')).toBe('01/03/2026')
    expect(formatarData('2026-03-01T23:59:00')).toBe('01/03/2026')
    expect(formatarData(null)).toBe('—')
  })

  it('formatarMoeda aceita número e Decimal em texto', () => {
    const limpo = (v) => formatarMoeda(v).replace(/\s/g, '')
    expect(limpo(1500)).toBe('R$1.500,00')
    expect(limpo('1500000.00')).toBe('R$1.500.000,00')
  })

  it('rótulos', () => {
    expect(rotuloDe(situacaoNotaFiscalOpcoes, 'NOTA_FISCAL_OK')).toBe('Nota Fiscal OK')
    expect(rotuloDe(statusProdutoOpcoes, 'XYZ')).toBe('XYZ')
    expect(rotuloProjeto({ id: 'p1', apelido: 'PROJ-01', nome: 'Longo' })).toBe('PROJ-01')
    expect(rotuloProjeto({ id: 'p1', nome: 'Longo' })).toBe('Longo')
    expect(rotuloMeta({ numero: 2, titulo: 'Coleta' })).toBe('Meta 2 — Coleta')
    expect(rotuloEtapa({ numero: 1, titulo: 'Campo' })).toBe('Etapa 1 — Campo')
  })

  it('corPorcentagem segue os limiares 75 e 90', () => {
    expect(corPorcentagem(10)).toContain('ok')
    expect(corPorcentagem(80)).toContain('warn')
    expect(corPorcentagem(95)).toContain('critical')
  })
})

describe('filtros', () => {
  const projetos = [
    { id: 'a', apelido: 'PROJ-01', nome: 'Bioprospecção Marinha', financiadorId: 'f1' },
    { id: 'b', apelido: 'PROJ-02', nome: 'Enzimas', financiadorId: 'f2' },
    { id: 'c', apelido: null, nome: 'Sem dono', financiadorId: null },
  ]

  it('normalizar tira acentos e maiúsculas', () => {
    expect(normalizar('Bioprospecção')).toBe('bioprospeccao')
  })

  it('filtra projetos por financiador, sem financiador e texto', () => {
    expect(filtrarProjetos(projetos, { financiadorId: 'f1' }).map((p) => p.id)).toEqual(['a'])
    expect(filtrarProjetos(projetos, { financiadorId: FILTRO_SEM_FINANCIADOR }).map((p) => p.id)).toEqual(['c'])
    expect(filtrarProjetos(projetos, { busca: 'bioprospeccao' }).map((p) => p.id)).toEqual(['a'])
    expect(filtrarProjetos(projetos, { busca: 'proj', financiadorId: 'f2' }).map((p) => p.id)).toEqual(['b'])
    expect(filtrarProjetos(projetos, {})).toHaveLength(3)
  })

  it('busca de financiadores: cada palavra precisa aparecer em algum campo', () => {
    const fins = [
      { id: 'f1', nome: 'Banco do Nordeste do Brasil', sigla: 'BNB', site: 'https://www.bnb.gov.br', descricao: null },
      { id: 'f2', nome: 'FACEPE', sigla: 'FACEPE', site: null, descricao: 'Agência estadual' },
    ]
    expect(filtrarFinanciadores(fins, 'banco nordeste').map((f) => f.id)).toEqual(['f1'])
    expect(filtrarFinanciadores(fins, 'bnb').map((f) => f.id)).toEqual(['f1'])
    expect(filtrarFinanciadores(fins, 'agencia').map((f) => f.id)).toEqual(['f2'])
    expect(filtrarFinanciadores(fins, 'banco agencia')).toEqual([])
    expect(filtrarFinanciadores(fins, '  ')).toHaveLength(2)
  })
})

describe('rotuloDoModulo (Histórico)', () => {
  it('traduz a entidade do log, em plural minúsculo (logs reais) ou singular em maiúsculas (carga inicial)', () => {
    expect(rotuloDoModulo('projetos')).toBe('Projetos')
    expect(rotuloDoModulo('PROJETO')).toBe('Projetos')
    expect(rotuloDoModulo('DEDUCAO')).toBe('Lançamentos')
    expect(rotuloDoModulo('etapasFinanceiro')).toBe('Etapas financeiras')
    expect(rotuloDoModulo('NOTIFICACAO')).toBe('Notificações')
  })

  it('entidade desconhecida aparece só com a primeira letra maiúscula, sem gritar', () => {
    expect(rotuloDoModulo('CONTRATO')).toBe('Contrato')
    expect(rotuloDoModulo(null)).toBe('')
  })
})
