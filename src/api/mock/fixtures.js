// Dados fictícios para desenvolver e demonstrar o front sem backend (VITE_USE_MOCKS=true).
// Só é carregado por src/api/mock/handler.js; não entra no bundle quando os mocks estão desligados.
// Os campos seguem os schemas do backend (src/schemas/*.py), em camelCase e com datas AAAA-MM-DD;
// o handler devolve no formato do backend (datas DD/MM/AAAA, Decimal como texto).
// Consumo e saldo NÃO existem nos schemas do backend, por isso não aparecem aqui.

export const financiadores = [
  {
    id: 'f1',
    nome: 'Banco do Nordeste do Brasil',
    sigla: 'BNB',
    site: 'https://www.bnb.gov.br',
    logoUrl: null,
    descricao: 'Fundo de desenvolvimento regional com linhas de fomento à pesquisa aplicada.',
    ativo: true,
  },
  {
    id: 'f2',
    nome: 'Fundação de Amparo à Ciência e Tecnologia de Pernambuco',
    sigla: 'FACEPE',
    site: 'https://www.facepe.br',
    descricao: 'Agência estadual de fomento à ciência, tecnologia e inovação.',
    ativo: true,
  },
  { id: 'f3', nome: 'Financiadora de Estudos e Projetos', sigla: 'FINEP', site: null, descricao: null, ativo: true },
]

export const projetos = [
  {
    id: 'p1',
    nome: 'Bioprospecção de Compostos Marinhos',
    apelido: 'PROJ-01',
    coordenador: 'Marina Albuquerque',
    linkPasta: null,
    descricao: 'Triagem de extratos de organismos marinhos com potencial biotecnológico.',
    financiadorId: 'f1',
    instituicao: 'UFPE',
    dataInicio: '2025-03-01',
    dataFim: '2027-02-28',
    valorOrcado: 1200000,
    status: ['EM_EXECUCAO'],
    ativo: true,
  },
  {
    id: 'p2',
    nome: 'Biofábrica de Enzimas Industriais',
    apelido: 'PROJ-02',
    coordenador: 'Rafael Tavares',
    linkPasta: null,
    descricao: 'Produção em escala piloto de enzimas para a indústria têxtil.',
    financiadorId: 'f2',
    instituicao: 'UFPE',
    dataInicio: '2024-08-01',
    dataFim: '2026-07-31',
    valorOrcado: 800000,
    status: ['EM_EXECUCAO', 'EM_TERMO_ADITIVO'],
    ativo: true,
  },
  {
    id: 'p3',
    nome: 'Plataforma Interna de Sequenciamento',
    apelido: 'PROJ-03',
    coordenador: 'Helena Costa',
    linkPasta: null,
    descricao: null,
    financiadorId: 'f3',
    instituicao: 'ITCBIO',
    dataInicio: '2025-01-15',
    dataFim: '2026-12-15',
    valorOrcado: 450000,
    status: ['PRESTACAO_CONTAS_PARCIAL'],
    ativo: true,
  },
]

export const limiares = [
  { id: 'l1', projetoId: 'p1', nome: 'Atenção Orçamentária', valor: 75, carater: 'FINANCEIRO', escopo: 'PROJETO', escopoId: null, cor: '#D9A441', ativo: true },
  { id: 'l2', projetoId: 'p1', nome: 'Crítico Orçamentário', valor: 90, carater: 'FINANCEIRO', escopo: 'PROJETO', escopoId: null, cor: '#E2735F', ativo: true },
  { id: 'l3', projetoId: 'p1', nome: 'Aviso de Prazo', valor: 30, carater: 'CRONOGRAMA', escopo: 'PROJETO', escopoId: null, cor: '#4F7FBF', ativo: true },
  { id: 'l4', projetoId: 'p1', nome: 'Rubrica quase no limite', valor: 80, carater: 'FINANCEIRO', escopo: 'RUBRICA', escopoId: 'r2', cor: '#8366C9', ativo: true },
  { id: 'l5', projetoId: 'p1', nome: 'Meta em risco de atraso', valor: 70, carater: 'CRONOGRAMA', escopo: 'META', escopoId: 'm2', cor: '#7ED957', ativo: true },
]

// Notificações de limiar (intervalo em dias). n1: o limiar crítico de orçamento do PROJ-01 foi atingido;
// n2: o limiar da meta em risco; n3 já foi resolvida; n4 foi configurada mas o limiar ainda não foi atingido.
export const notificacoes = [
  { id: 'n1', limiarId: 'l2', intervaloNotificacao: 7, ultimoEnvio: '2026-10-10T08:00:00', resolvido: false, resolvidoEm: null },
  { id: 'n2', limiarId: 'l5', intervaloNotificacao: 3, ultimoEnvio: '2026-10-11T08:00:00', resolvido: false, resolvidoEm: null },
  { id: 'n3', limiarId: 'l3', intervaloNotificacao: 7, ultimoEnvio: '2026-09-01T08:00:00', resolvido: true, resolvidoEm: '2026-09-05T10:00:00' },
  { id: 'n4', limiarId: 'l1', intervaloNotificacao: 7, ultimoEnvio: null, resolvido: false, resolvidoEm: null },
]

export const rubricas = [
  { id: 'r1', projetoId: 'p1', nome: 'Equipamentos de bancada', categoria: 'MATERIAL_PERMANENTE', naturezaDespesa: 'EQUIPAMENTO', dataInicio: null, dataConclusao: null, valorPrevisto: 400000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r2', projetoId: 'p1', nome: 'Reagentes', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorPrevisto: 250000, gastoAnterior: 12000, observacao: 'Compras acima de R$ 5.000 exigem aprovação.', ativo: true },
  { id: 'r3', projetoId: 'p1', nome: 'Análises externas', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'ANALISES', dataInicio: null, dataConclusao: null, valorPrevisto: 120000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r4', projetoId: 'p2', nome: 'Insumos de fermentação', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorPrevisto: 300000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r5', projetoId: 'p2', nome: 'Diárias e passagens', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'DIARIAS', dataInicio: null, dataConclusao: null, valorPrevisto: 60000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r6', projetoId: 'p3', nome: 'Kits de sequenciamento', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorPrevisto: 280000, gastoAnterior: 0, observacao: null, ativo: true },
]

export const deducoes = [
  { id: 'd1', rubricaId: 'r2', dataLancamento: '2025-06-10', competencia: '2025-06', valor: 48500, situacaoFinanceira: 'PAGO', situacaoEnvio: 'RECEBIDO', situacaoNotaFiscal: 'NOTA_FISCAL_OK', notaFiscal: 'NF 1234', justificativa: null, observacao: 'Reagentes — Fornecedor Alfa Ltda.', ativo: true },
  { id: 'd2', rubricaId: 'r4', dataLancamento: '2025-07-15', competencia: '2025-07', valor: 90000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF 2210', justificativa: null, observacao: null, ativo: true },
]

export const metas = [
  { id: 'm1', projetoId: 'p1', numero: 1, titulo: 'Coleta e triagem de amostras', objetivo: 'Reunir a coleção inicial de extratos.', status: 'CONCLUIDA' },
  { id: 'm2', projetoId: 'p1', numero: 2, titulo: 'Caracterização dos compostos', objetivo: null, status: 'EM_ANDAMENTO' },
  { id: 'm3', projetoId: 'p2', numero: 1, titulo: 'Escalonamento do processo', objetivo: null, status: 'EM_ANDAMENTO' },
]

export const etapas = [
  { id: 'e1', metaId: 'm1', numero: 1, titulo: 'Expedições de coleta', responsavel: 'Marina Albuquerque', responsaveis: [{ nome: 'Marina Albuquerque', email: 'marina.albuquerque@itcbio.org' }, { nome: 'Dr. André Santos', email: null }], dataInicioPrevista: '2025-03-01', dataFimPrevista: '2025-06-30', dataInicioReal: '2025-03-05', dataFimReal: '2025-07-10', status: 'CONCLUIDA', descricao: null, acoes: '1. Planejar rotas\n2. Coletar amostras', justificativaAtraso: 'Chuvas atrasaram a última expedição.' },
  { id: 'e2', metaId: 'm1', numero: 2, titulo: 'Triagem inicial', responsavel: 'Equipe de bancada', dataInicioPrevista: '2025-07-01', dataFimPrevista: '2025-09-30', dataInicioReal: null, dataFimReal: null, status: 'CONCLUIDA', descricao: null, acoes: null, justificativaAtraso: null },
  { id: 'e3', metaId: 'm2', numero: 1, titulo: 'Ensaios de atividade', responsavel: 'Equipe de bancada', dataInicioPrevista: '2025-10-01', dataFimPrevista: '2026-04-30', dataInicioReal: null, dataFimReal: null, status: 'EM_ANDAMENTO', descricao: null, acoes: null, justificativaAtraso: null },
  { id: 'e4', metaId: 'm3', numero: 1, titulo: 'Testes em biorreator', responsavel: 'Rafael Tavares', dataInicioPrevista: '2025-01-01', dataFimPrevista: '2026-03-31', dataInicioReal: null, dataFimReal: null, status: 'EM_ANDAMENTO', descricao: null, acoes: null, justificativaAtraso: null },
]

export const produtos = [
  { id: 'pr1', projetoId: 'p1', metaId: 'm2', etapaId: 'e3', titulo: 'Relatório de bioprospecção', status: 'EM_ANDAMENTO', dataInicioPrevista: '2025-10-01', dataEntregaPrevista: '2026-08-31', dataInicioReal: '2025-10-15', dataEntregaReal: null, linkPasta: null, ativo: true },
  { id: 'pr2', projetoId: 'p1', metaId: 'm1', etapaId: null, titulo: 'Protocolo de extração validado', status: 'CONCLUIDO', dataInicioPrevista: '2025-03-01', dataEntregaPrevista: '2025-09-30', dataInicioReal: '2025-03-10', dataEntregaReal: '2025-09-20', linkPasta: 'https://drive.google.com/drive/folders/exemplo', ativo: true },
  { id: 'pr3', projetoId: 'p2', metaId: 'm3', etapaId: null, titulo: 'Lote piloto de enzima', status: 'PLANEJADO', dataInicioPrevista: '2026-01-01', dataEntregaPrevista: '2026-06-30', dataInicioReal: null, dataEntregaReal: null, linkPasta: null, ativo: true },
]

export const usuarios = [
  { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO' },
  { id: 'u2', nome: 'Rafael Tavares', email: 'rafael@exemplo.org', status: 'ATIVO' },
  { id: 'u3', nome: 'Helena Costa', email: 'helena@exemplo.org', status: 'INATIVO' },
]

export const alertas = [
  { id: 'a1', projetoId: 'p3', tipo: 'ORCAMENTO_CRITICO', nivel: 'CRITICO', titulo: 'PROJ-03: limiar crítico de orçamento', mensagem: 'O consumo do orçamento passou de 90%.', criadoEm: '2026-09-20T09:30:00' },
  { id: 'a2', projetoId: 'p2', tipo: 'ORCAMENTO_ATENCAO', nivel: 'ATENCAO', titulo: 'PROJ-02: rubrica em atenção', mensagem: 'A rubrica "Insumos de fermentação" atingiu 75% do previsto.', criadoEm: '2026-09-18T14:10:00' },
  { id: 'a3', projetoId: 'p2', tipo: 'VIGENCIA_VENCENDO', nivel: 'AVISO', titulo: 'PROJ-02: vigência termina em 30 dias', mensagem: 'A vigência do convênio termina em 31/07/2026.', criadoEm: '2026-09-15T08:00:00' },
  { id: 'a4', projetoId: 'p1', tipo: 'PRODUTO_ATRASADO', nivel: 'CRITICO', titulo: 'PROJ-01: produto com entrega vencida', mensagem: 'O produto "Relatório de bioprospecção" passou da data prevista.', criadoEm: '2026-09-10T16:45:00' },
]

export const curvaS = [
  { competencia: '2026-01', previstoAcum: 200000, realAcum: 150000 },
  { competencia: '2026-02', previstoAcum: 420000, realAcum: 340000 },
  { competencia: '2026-03', previstoAcum: 650000, realAcum: 520000 },
  { competencia: '2026-04', previstoAcum: 900000, realAcum: 710000 },
  { competencia: '2026-05', previstoAcum: 1150000, realAcum: 890000 },
]
