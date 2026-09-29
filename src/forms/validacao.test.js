import { describe, expect, it } from 'vitest'
import { FORM_SPECS } from './formSpecs'
import { campoVisivel, montarPayload, validarFormulario } from './validacao'

describe('validarFormulario', () => {
  it('exige os campos obrigatórios e não exige os opcionais', () => {
    const e = validarFormulario(FORM_SPECS.projeto, {}, false)
    expect(e.nome).toBe('Campo obrigatório')
    expect(e.valorOrcado).toBe('Campo obrigatório')
    expect(e.descricao).toBeUndefined()
  })

  it('valida tamanho mínimo e máximo do texto', () => {
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'A', email: 'a@b.co', senha: '123456' }, false).nome).toMatch(/pelo menos 2/)
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'a@b.co', senha: '123' }, false).senha).toMatch(/pelo menos 6/)
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'x'.repeat(151) }, false).nome).toMatch(/no máximo 150/)
  })

  it('valida e-mail, URL e mês', () => {
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'invalido', senha: '123456' }, false).email).toMatch(/e-mail válido/)
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'Fin', site: 'www.x.com' }, false).site).toMatch(/http/)
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'Fin', site: 'https://x.com' }, false)).toEqual({})
    const base = { rubricaId: 'r1', dataLancamento: '2026-01-01', valor: '10', statusFinanceiro: 'PAGO' }
    expect(validarFormulario(FORM_SPECS.deducao, { ...base, competencia: '2026-13' }, false).competencia).toMatch(/AAAA-MM/)
    expect(validarFormulario(FORM_SPECS.deducao, { ...base, competencia: '2026-09' }, false)).toEqual({})
  })

  it('valida números: negativo, inteiro, positivo, mínimo e máximo', () => {
    const projeto = { nome: 'Abc', valorOrcado: '-5' }
    expect(validarFormulario(FORM_SPECS.projeto, projeto, false).valorOrcado).toMatch(/negativo/)
    const base = { rubricaId: 'r1', dataLancamento: '2026-01-01', statusFinanceiro: 'PAGO' }
    expect(validarFormulario(FORM_SPECS.deducao, { ...base, valor: '0' }, false).valor).toMatch(/maior que zero/)
    expect(validarFormulario(FORM_SPECS.meta, { projetoId: 'p1', titulo: 'Meta', numero: '1.5' }, false).numero).toMatch(/inteiro/)
    const limiar = { projetoId: 'p1', tipo: 'ORCAMENTO', nivel: 'CRITICO' }
    expect(validarFormulario(FORM_SPECS.limiar, { ...limiar, porcentagem: '120' }, false).porcentagem).toMatch(/máximo é 100/)
  })

  it('valida a ordem das datas', () => {
    const e = validarFormulario(FORM_SPECS.projeto, { nome: 'Abc', valorOrcado: '1', dataInicio: '2026-05-01', dataFim: '2026-01-01' }, false)
    expect(e.dataFim).toMatch(/antes do início/)
  })

  it('só exige os campos condicionais do tipo escolhido (limiar)', () => {
    const e = validarFormulario(FORM_SPECS.limiar, { projetoId: 'p1', tipo: 'ORCAMENTO', nivel: 'CRITICO' }, false)
    expect(e.porcentagem).toBe('Campo obrigatório')
    expect(e.diasAntecedencia).toBeUndefined()
  })

  it('não exige a senha ao editar usuário', () => {
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'a@b.co' }, true)).toEqual({})
  })

  it('ignora campos travados na edição', () => {
    expect(validarFormulario(FORM_SPECS.rubrica, { nome: 'Rb', categoria: 'OUTROS', valorPrevisto: '5' }, true)).toEqual({})
  })
})

describe('campoVisivel', () => {
  it('o campo Escopo do projeto só aparece se houver escopos carregados', () => {
    const campo = FORM_SPECS.projeto.campos.find((c) => c.chave === 'escopoId')
    expect(campoVisivel(campo, {}, false, {})).toBe(false)
    expect(campoVisivel(campo, {}, false, { escopos: [] })).toBe(false)
    expect(campoVisivel(campo, {}, false, { escopos: [{ id: 's1' }] })).toBe(true)
  })
})

describe('montarPayload', () => {
  it('converte números, tira espaços e omite vazios ao criar', () => {
    const p = montarPayload(
      FORM_SPECS.projeto,
      { nome: ' Proj ', valorOrcado: '1500.5', status: ['EM_PROCESSO'], ativo: true, apelido: '' },
      false
    )
    expect(p).toEqual({ nome: 'Proj', valorOrcado: 1500.5, status: ['EM_PROCESSO'], ativo: true })
  })

  it('manda null nos opcionais apagados e false nos booleanos ao editar', () => {
    const p = montarPayload(FORM_SPECS.financiador, { nome: 'X', ativo: false }, true)
    expect(p.ativo).toBe(false)
    expect(p.sigla).toBeNull()
  })

  it('não envia campos travados na edição', () => {
    const p = montarPayload(FORM_SPECS.rubrica, { projetoId: 'p1', nome: 'R', valorPrevisto: '5' }, true)
    expect(p).not.toHaveProperty('projetoId')
  })

  it('não envia o campo Escopo quando ele está escondido', () => {
    const dados = { nome: 'P', valorOrcado: '1', escopoId: 's1' }
    expect(montarPayload(FORM_SPECS.projeto, dados, false, {})).not.toHaveProperty('escopoId')
    expect(montarPayload(FORM_SPECS.projeto, dados, false, { escopos: [{ id: 's1' }] })).toHaveProperty('escopoId', 's1')
  })
})
