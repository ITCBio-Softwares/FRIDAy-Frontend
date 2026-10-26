import { describe, expect, it } from 'vitest'
import { FORM_SPECS } from '../../forms/formSpecs'
import { montarPayload, validarFormulario } from '../../forms/validacao'

describe('validarFormulario', () => {
  it('exige os campos obrigatórios e não exige os opcionais', () => {
    const e = validarFormulario(FORM_SPECS.projeto, {}, false)
    expect(e.nome).toBe('Campo obrigatório')
    expect(e.valorOrcado).toBeUndefined() // opcional no backend (vira 0)
    expect(e.contaId).toBeUndefined()
    expect(e.descricao).toBeUndefined()
  })

  it('valida tamanho mínimo e máximo do texto', () => {
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'A', email: 'a@b.co', senha: 'Senha1234' }, false).nome).toMatch(/pelo menos 2/)
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'a@b.co', senha: 'Ab1' }, false).senha).toMatch(/8\+ caracteres/)
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'x'.repeat(151) }, false).nome).toMatch(/no máximo 150/)
  })

  it('valida e-mail, URL e mês', () => {
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'invalido', senha: 'Senha1234' }, false).email).toMatch(
      /e-mail válido/
    )
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'Fin', site: 'www.x.com' }, false).site).toMatch(/http/)
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'Fin', site: 'https://x.com' }, false)).toEqual({})
    const itens = [{ tipo: 'produto', descricao: 'Item', valor: '10' }]
    const base = { rubricaEtapaId: 're-r1', dataLancamento: '2026-01-01', itens, situacaoFinanceira: 'PAGO' }
    expect(validarFormulario(FORM_SPECS.deducao, { ...base, competencia: '2026-13' }, false).competencia).toMatch(/AAAA-MM/)
    expect(validarFormulario(FORM_SPECS.deducao, { ...base, competencia: '2026-09' }, false)).toEqual({})
  })

  it('valida números: negativo, inteiro, positivo, mínimo e máximo', () => {
    const projeto = { nome: 'Abc', valorOrcado: '-5' }
    expect(validarFormulario(FORM_SPECS.projeto, projeto, false).valorOrcado).toMatch(/negativo/)
    const base = { rubricaEtapaId: 're-r1', dataLancamento: '2026-01-01', situacaoFinanceira: 'PAGO' }
    const itensZero = [{ tipo: 'produto', descricao: 'Item', valor: '0' }]
    expect(validarFormulario(FORM_SPECS.deducao, { ...base, itens: itensZero }, false).itens).toMatch(/maior que zero/)
    expect(validarFormulario(FORM_SPECS.meta, { projetoId: 'p1', titulo: 'Meta', numero: '1.5' }, false).numero).toMatch(/inteiro/)
    const limiar = { projetoId: 'p1', carater: 'FINANCEIRO', nome: 'Teste', cor: '#488399' }
    expect(validarFormulario(FORM_SPECS.limiar, { ...limiar, valorPercentual: '120' }, false).valorPercentual).toMatch(/máximo é 100/)
  })

  it('valida a ordem das datas', () => {
    const e = validarFormulario(
      FORM_SPECS.projeto,
      { nome: 'Abc', valorOrcado: '1', dataInicio: '2026-05-01', dataFim: '2026-01-01' },
      false
    )
    expect(e.dataFim).toMatch(/antes do início/)
  })

  it('só exige os campos condicionais do caráter escolhido (limiar)', () => {
    const e = validarFormulario(FORM_SPECS.limiar, { projetoId: 'p1', carater: 'FINANCEIRO', nome: 'Teste', cor: '#488399' }, false)
    expect(e.valorPercentual).toBe('Campo obrigatório')
    expect(e.valorDias).toBeUndefined()
  })

  it('a senha segue a regra do backend: 8+ caracteres, maiúscula, minúscula e número', () => {
    const erro = (senha) => validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'a@b.co', senha }, false).senha
    expect(erro('semmaiuscula1')).toMatch(/1 letra maiúscula/)
    expect(erro('SEMMINUSCULA1')).toMatch(/1 letra minúscula/)
    expect(erro('SemNumeroAqui')).toMatch(/1 número/)
    expect(erro('semtudoaqui')).toMatch(/maiúscula, 1 número/)
    expect(erro('Senha1234')).toBeUndefined()
    // senha curta: diz tudo o que falta de uma vez, inclusive o tamanho
    expect(erro('abc')).toBe('A senha precisa ter 8+ caracteres, 1 letra maiúscula, 1 número')
    expect(erro('Ab1')).toBe('A senha precisa ter 8+ caracteres')
  })

  it('o projeto exige a instituição; o financiador valida a URL da logo', () => {
    expect(validarFormulario(FORM_SPECS.projeto, { nome: 'Abc', valorOrcado: '1', contaId: 'c1' }, false).instituicao).toBe(
      'Campo obrigatório'
    )
    expect(validarFormulario(FORM_SPECS.projeto, { nome: 'Abc', valorOrcado: '1', contaId: 'c1', instituicao: 'UFPE' }, false)).toEqual({})
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'Fin', logoUrl: 'logo.png' }, false).logoUrl).toMatch(/http/)
    expect(validarFormulario(FORM_SPECS.financiador, { nome: 'Fin', logoUrl: 'https://x.com/logo.png' }, false)).toEqual({})
  })

  it('o produto exige o projeto; meta e etapa são opcionais', () => {
    const e = validarFormulario(FORM_SPECS.produto, { titulo: 'Entrega' }, false)
    expect(e.projetoId).toBe('Campo obrigatório')
    expect(e.metaId).toBeUndefined()
    expect(e.etapaId).toBeUndefined()
  })

  it('não exige a senha ao editar usuário', () => {
    expect(validarFormulario(FORM_SPECS.usuario, { nome: 'Ana', email: 'a@b.co' }, true)).toEqual({})
  })

  it('ignora campos travados na edição', () => {
    expect(validarFormulario(FORM_SPECS.rubrica, { nome: 'Rb', categoria: 'OUTROS', contaId: 'cta-bnb', valorOrcado: '5' }, true)).toEqual(
      {}
    )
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
    const p = montarPayload(FORM_SPECS.rubrica, { projetoId: 'p1', nome: 'R', valorOrcado: '5' }, true)
    expect(p).not.toHaveProperty('projetoId')
  })

  it('envia a instituição escolhida e a URL da logo do financiador', () => {
    expect(montarPayload(FORM_SPECS.projeto, { nome: 'P', valorOrcado: '1', instituicao: 'UFPE' }, false)).toHaveProperty(
      'instituicao',
      'UFPE'
    )
    expect(montarPayload(FORM_SPECS.financiador, { nome: 'F', logoUrl: ' https://x.com/l.png ' }, false)).toHaveProperty(
      'logoUrl',
      'https://x.com/l.png'
    )
  })
})

describe('etapas financeiras do projeto (mesmas regras de data do backend)', () => {
  const projeto = { nome: 'Projeto', dataInicio: '2026-01-01', dataFim: '2026-12-31', valorOrcado: '1000' }
  const etapa = (numero, valorDistribuido, dataInicio, dataFim) => ({
    numero: String(numero),
    dataInicio,
    dataFim,
    valorDistribuido: String(valorDistribuido),
  })
  const validar = (etapas) => validarFormulario(FORM_SPECS.projeto, { ...projeto, etapasFinanceiro: etapas }, false).etapasFinanceiro

  it('etapas dentro da vigência e em sequência são aceitas', () => {
    expect(validar([etapa(1, 600, '2026-01-01', '2026-06-30'), etapa(2, 400, '2026-07-01', '2026-12-31')])).toBeUndefined()
    expect(validar([etapa(1, 600, '2026-01-01', '2026-06-30'), etapa(2, 400, '2026-06-30', '2026-12-31')])).toBeUndefined() // começar no dia do término vale
  })

  it('recusa etapa que começa antes ou termina depois da vigência do projeto', () => {
    expect(validar([etapa(1, 1000, '2025-12-01', '2026-12-31')])).toMatch(
      /início da etapa 1 \(01\/12\/2025\).*anterior ao início da vigência do projeto \(01\/01\/2026\)/
    )
    expect(validar([etapa(1, 1000, '2026-01-01', '2027-01-31')])).toMatch(
      /término da etapa 1 \(31\/01\/2027\).*posterior ao término da vigência do projeto \(31\/12\/2026\)/
    )
  })

  it('recusa etapa que começa antes do término da anterior, mesmo digitada fora de ordem', () => {
    const msg = validar([etapa(2, 400, '2026-06-01', '2026-12-31'), etapa(1, 600, '2026-01-01', '2026-06-30')])
    expect(msg).toMatch(/início da etapa 2 \(01\/06\/2026\).*anterior ao término da etapa anterior 1 \(30\/06\/2026\)/)
  })
})
