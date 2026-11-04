import { situacaoFinanceiraOpcoes, situacaoEnvioOpcoes, situacaoNotaFiscalOpcoes } from '../../data/enums'
import { somarValores } from '../../data/financeiro'
import { hoje } from '../auxiliares'

export const deducao = {
  titulo: 'Novo Lançamento',
  recurso: 'deducoes',
  lista: '/projetos',
  ajuda: 'Lançamento financeiro (pagamento) descontado do valor orçado de uma rubrica. Inativar estorna o valor para o saldo da rubrica.',
  campos: [
    // A dedução se aplica a uma FATIA da rubrica (rubrica-etapa): a pessoa escolhe a rubrica e a etapa numa
    // lista só ("Equipamentos — Etapa 2"). O saldo mostrado ao lado é o dessa fatia. `fatias` é uma lista
    // derivada (data/financeiro.js, montarFatias), montada em PaginaFormulario a partir das três listas abaixo.
    {
      chave: 'rubricaEtapaId',
      rotulo: 'Rubrica e etapa',
      tipo: 'select',
      opcoes: 'fatias',
      obrigatorio: true,
      // O schema aceita `rubrica_id` ou `rubrica_etapa_id`, mas o service recusa (400) sem um dos dois, e o
      // formulário só tem este: na prática é obrigatório.
      obrigatorioNoServico: true,
      editavelEmEdicao: false,
      mostrarSaldo: true,
    },
    { chave: 'dataLancamento', rotulo: 'Data do lançamento', tipo: 'data', obrigatorio: true, padrao: hoje },
    { chave: 'itens', rotulo: 'Itens (produtos ou beneficiários)', tipo: 'itensDeducao' },
    {
      chave: 'situacaoFinanceira',
      rotulo: 'Situação financeira',
      tipo: 'select',
      opcoes: situacaoFinanceiraOpcoes,
      obrigatorio: true,
      padrao: 'A_PAGAR',
    },
    { chave: 'situacaoEnvio', rotulo: 'Situação de envio (opcional)', tipo: 'select', opcoes: situacaoEnvioOpcoes },
    { chave: 'situacaoNotaFiscal', rotulo: 'Situação da nota fiscal (opcional)', tipo: 'select', opcoes: situacaoNotaFiscalOpcoes },
    { chave: 'competencia', rotulo: 'Competência', tipo: 'mes', maxLen: 7 },
    { chave: 'notaFiscal', rotulo: 'Nota fiscal / recibo / empenho', tipo: 'texto', maxLen: 100 },
    { chave: 'justificativa', rotulo: 'Justificativa', tipo: 'area' },
    { chave: 'observacao', rotulo: 'Favorecido e descrição', tipo: 'area' },
    { chave: 'ativo', rotulo: 'Lançamento ativo', tipo: 'booleano', padrao: true },
  ],
  // `valor` não é preenchido pelo usuário: paraPayload o calcula como a soma dos itens — avisa o
  // validar-backend que isso é intencional, não campo esquecido.
  produzCampos: ['valor'],
  paraPayload: (payload) => {
    const valor = somarValores(payload.itens ?? [], 'valor')
    return { ...payload, valor }
  },
  // Dedução que deixa a fatia no negativo é permitida: só avisa antes de gravar (sem bloquear).
  avisoAoSalvar: ({ dados, inicial, emEdicao, listas }) => {
    const fatia = (listas.fatias ?? []).find((f) => f.id === dados.rubricaEtapaId)
    if (!fatia) return null
    const soma = (itens) => (itens ?? []).reduce((s, i) => s + (Number(i.valor) || 0), 0)
    const anterior =
      emEdicao && inicial?.rubricaEtapaId === dados.rubricaEtapaId && inicial?.ativo !== false ? Number(inicial.valor) || 0 : 0
    const novoSaldo = fatia.saldo + anterior - (dados.ativo === false ? 0 : soma(dados.itens))
    if (novoSaldo >= 0 || novoSaldo >= fatia.saldo) return null
    return `Isso deixará a rubrica "${fatia.rotulo}" em ${novoSaldo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. Você pode salvar mesmo assim.`
  },
}
