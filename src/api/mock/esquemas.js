// Regras de cada recurso do backend falso, só dados: campos aceitos, obrigatórios, únicos, padrões, registros-pai,
// filtros de listagem e a formatação de saída (Decimal em texto, datas DD/MM/AAAA).

// Campos aceitos em POST/PUT de cada recurso (Create/Update do backend).
export const CAMPOS = {
  financiadores: ['nome', 'sigla', 'descricao', 'site', 'logoUrl', 'ativo'],
  contas: ['financiadorId', 'nome', 'banco', 'agencia', 'conta', 'observacao', 'ativo'],
  projetos: [
    'nome',
    'apelido',
    'coordenador',
    'coordenadorId',
    'linkPasta',
    'descricao',
    'financiadorId',
    'contaId',
    'instituicao',
    'dataInicio',
    'dataFim',
    'valorOrcado',
    'status',
    'ativo',
  ],
  responsaveis: ['nome', 'email', 'ativo'],
  limiares: ['projetoId', 'nome', 'valor', 'carater', 'escopo', 'escopoId', 'cor', 'ativo'],
  // Entidade nova "Etapa Financeiro" (parcela do financiador) — diferente de `etapas` (cronograma), mais abaixo.
  etapasFinanceiro: [
    'projetoId',
    'numero',
    'dataInicio',
    'dataFim',
    'valorDistribuido',
    'sobraRepassada',
    'status',
    'encerradaEm',
    'encerradaPor',
  ],
  // Fatia de uma rubrica geral numa etapa financeira — auto-gerada na maior parte do tempo (ver criarRubricasEtapa).
  rubricasEtapa: ['rubricaId', 'etapaFinanceiroId', 'valorBase', 'sobraRecebida', 'ajustadoManualmente'],
  rubricas: [
    'projetoId',
    'contaId',
    'nome',
    'categoria',
    'naturezaDespesa',
    'dataInicio',
    'dataConclusao',
    'valorOrcado',
    'gastoAnterior',
    'observacao',
    'ativo',
  ],
  deducoes: [
    'rubricaEtapaId',
    'dataLancamento',
    'competencia',
    'valor',
    'itens',
    'situacaoFinanceira',
    'dataPrevistaPagamento',
    'lembrarPagamento',
    'situacaoEnvio',
    'situacaoNotaFiscal',
    'notaFiscal',
    'justificativa',
    'observacao',
    'ativo',
  ],
  metas: ['projetoId', 'numero', 'titulo', 'objetivo', 'status'],
  etapas: [
    'metaId',
    'numero',
    'titulo',
    'responsavel',
    'responsaveisIds',
    'dataInicioPrevista',
    'dataFimPrevista',
    'dataInicioReal',
    'dataFimReal',
    'status',
    'descricao',
    'acoes',
    'justificativaAtraso',
  ],
  produtos: [
    'projetoId',
    'metaId',
    'etapaId',
    'titulo',
    'status',
    'dataInicioPrevista',
    'dataEntregaPrevista',
    'dataInicioReal',
    'dataEntregaReal',
    'linkPasta',
    'ativo',
  ],
  usuarios: ['nome', 'email', 'status', 'senha', 'receberAlertasEmail'],
  notificacoes: ['limiarId', 'intervaloNotificacao', 'ultimoEnvio', 'resolvido', 'resolvidoEm'],
  logs: [], // somente leitura (trilha de auditoria, logs_auditoria do backend)
}

// Obrigatórios ao criar e tamanho mínimo do texto.
export const OBRIGATORIOS = {
  financiadores: { nome: 2 },
  responsaveis: { nome: 2 },
  contas: { financiadorId: 0, nome: 2 },
  projetos: { nome: 3 },
  limiares: { projetoId: 0, nome: 2, valor: 0, carater: 0 },
  etapasFinanceiro: { projetoId: 0, numero: 0, valorDistribuido: 0 },
  rubricasEtapa: { rubricaId: 0, etapaFinanceiroId: 0 },
  rubricas: { projetoId: 0, nome: 2 },
  deducoes: { rubricaEtapaId: 0 },
  metas: { projetoId: 0, numero: 0, titulo: 3 },
  etapas: { metaId: 0, numero: 0, titulo: 3 },
  produtos: { projetoId: 0, titulo: 3 },
  usuarios: { nome: 2, email: 0, senha: 8 },
  notificacoes: { limiarId: 0, intervaloNotificacao: 0 },
  logs: {},
}

export const UNICOS = { financiadores: ['nome'], projetos: ['nome', 'apelido'], usuarios: ['email'] }

export const PADROES = {
  financiadores: { ativo: true },
  responsaveis: { email: null, ativo: true },
  contas: { ativo: true },
  projetos: { ativo: true, instituicao: 'ITCBIO', status: ['EM_PROCESSO'], valorOrcado: 0 },
  limiares: { escopo: 'PROJETO', ativo: true },
  etapasFinanceiro: { sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  rubricasEtapa: { sobraRecebida: 0, ajustadoManualmente: false },
  rubricas: { ativo: true, gastoAnterior: 0 },
  deducoes: { ativo: true, situacaoFinanceira: 'A_PAGAR', lembrarPagamento: false, dataPrevistaPagamento: null, itens: [] },
  metas: { status: 'A_INICIAR', ativo: true },
  etapas: { status: 'A_INICIAR', ativo: true, responsaveisIds: [] },
  produtos: { metaId: null, etapaId: null, status: 'PLANEJADO', ativo: true },
  usuarios: { status: 'ATIVO', receberAlertasEmail: false },
  notificacoes: { ultimoEnvio: null, resolvido: false, resolvidoEm: null },
  logs: {},
}

// --- Formato de saída do backend --------------------------------------------------------------
export const CHAVES_DECIMAL = new Set([
  'valorOrcado',
  'gastoAnterior',
  'valor',
  'valorExecutado',
  'totalExecutado',
  'saldoDisponivel',
  'valorDistribuido',
  'sobraRepassada',
  'saldoFinal',
  'sobraRecebida',
  'valorBase',
  'orcado',
  'deduzido',
  'executado',
  'saldo',
])

export const BR = (iso) => iso.replace(/^(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1')

// Registros-pai que têm de existir (404 com a mensagem dos services do backend).
export const PAIS = {
  contas: { financiadorId: ['financiadores', 'Financiador'] },
  projetos: { financiadorId: ['financiadores', 'Órgão financiador'], contaId: ['contas', 'Conta'] },
  limiares: { projetoId: ['projetos', 'Projeto'] },
  etapasFinanceiro: { projetoId: ['projetos', 'Projeto'] },
  rubricasEtapa: { rubricaId: ['rubricas', 'Rubrica'], etapaFinanceiroId: ['etapasFinanceiro', 'Etapa financeira'] },
  rubricas: { projetoId: ['projetos', 'Projeto'], contaId: ['contas', 'Conta'] },
  deducoes: { rubricaEtapaId: ['rubricasEtapa', 'Rubrica (fatia da etapa)'] },
  metas: { projetoId: ['projetos', 'Projeto'] },
  etapas: { metaId: ['metas', 'Meta'] },
  produtos: { projetoId: ['projetos', 'Projeto'], metaId: ['metas', 'Meta'], etapaId: ['etapas', 'Etapa'] },
}

// Filtros de consulta que os routers aceitam e o que as listas escondem por padrão: rubricas e deduções
// só trazem as ativas (apenas_ativas=true é o padrão); as demais trazem tudo (o front esconde as inativas).
export const FILTROS = {
  projeto_id: 'projetoId',
  meta_id: 'metaId',
  etapa_id: 'etapaId',
  rubrica_id: 'rubricaId',
  financiador_id: 'financiadorId',
  instituicao: 'instituicao',
  conta_id: 'contaId',
  etapa_financeiro_id: 'etapaFinanceiroId',
  rubrica_etapa_id: 'rubricaEtapaId',
}
