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
  // ITCBio: proponente/executora direta (não só financiador externo) — entra como financiador pra poder
  // "possuir" contas próprias (ex. a conta usada no projeto de arredondamento abaixo).
  { id: 'f4', nome: 'Instituto de Tecnologia e Pesquisa em Ciências Biológicas', sigla: 'ITCBio', site: null, descricao: 'Proponente e executora direta de projetos próprios.', ativo: true },
  { id: 'f5', nome: 'Empresa Pernambucana de Energia Solar e Alternativa', sigla: 'EPESA', site: null, descricao: null, ativo: true },
]

// Conta bancária de quem o dinheiro é: pertence a um financiador (ITCBio também é um financiador, ver
// acima). O projeto tem uma conta padrão (`contaId`, obrigatória); a rubrica pode ter a própria conta
// (`contaId` opcional — null = herda do projeto). Uma conta pode ser usada por mais de um projeto.
// `identificador` (o campo de verdade, único no schema do backend) não é mais digitado direto aqui: o mock
// compõe a partir de banco/agencia/numeroConta/observacoes na leitura (ver `ler('contas', ...)` em
// handler.js) — só pra deixar a seed mais legível de editar. Nada disso existe fora do mock.
export const contas = [
  { id: 'cta-itcbio', financiadorId: 'f4', nome: 'ITCBio', banco: 'Banco do Brasil', agencia: '0001', numeroConta: '10000-1', ativo: true },
  { id: 'cta-bnb', financiadorId: 'f1', nome: 'CARCINI-BNB', banco: 'Banco do Nordeste', agencia: '0002', numeroConta: '20000-2', ativo: true },
  { id: 'cta-finep', financiadorId: 'f3', nome: 'ROBO-FINEP', banco: 'Banco do Brasil', agencia: '0003', numeroConta: '30000-3', ativo: true },
  { id: 'cta-epesa', financiadorId: 'f5', nome: 'SOLAR-EPESA', banco: 'Itaú', agencia: '0004', numeroConta: '40000-4', ativo: true },
  { id: 'cta-facepe', financiadorId: 'f2', nome: 'BIOTEC-FACEPE', banco: 'Banco do Brasil', agencia: '0005', numeroConta: '50000-5', ativo: true },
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
    contaId: 'cta-bnb',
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
    contaId: 'cta-facepe',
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
    contaId: 'cta-finep',
    instituicao: 'ITCBIO',
    dataInicio: '2025-01-15',
    dataFim: '2026-12-15',
    valorOrcado: 450000,
    status: ['PRESTACAO_CONTAS_PARCIAL'],
    ativo: true,
  },
  // Projetos de demonstração do modelo de etapas financeiras (seed_financeiro_mock.json, mesmos ids).
  {
    id: 'prj-exemplo',
    nome: 'Projeto Exemplo com 3 Etapas Financeiras',
    apelido: 'EXEMPLO-3ETAPAS',
    coordenador: 'Equipe Financeiro (mock)',
    linkPasta: null,
    descricao: 'Projeto de demonstração do modelo de conta, etapas financeiras e repasse de sobras entre etapas.',
    financiadorId: 'f1',
    contaId: 'cta-bnb',
    instituicao: 'ITCBIO',
    dataInicio: '2026-01-01',
    dataFim: '2027-06-30',
    valorOrcado: 2000000,
    status: ['EM_EXECUCAO'],
    ativo: true,
  },
  {
    id: 'prj-solar',
    nome: 'Energia Solar em Comunidades Rurais',
    apelido: 'SOLAR-EPESA',
    coordenador: 'Equipe Financeiro (mock)',
    linkPasta: null,
    descricao: 'Instalação de painéis fotovoltaicos e capacitação de bolsistas em comunidades rurais.',
    financiadorId: 'f5',
    contaId: 'cta-epesa',
    instituicao: 'UFPE',
    dataInicio: '2026-03-01',
    dataFim: '2027-02-28',
    valorOrcado: 850000,
    status: ['EM_EXECUCAO'],
    ativo: true,
  },
  {
    id: 'prj-polos',
    nome: 'Carcinicultura nos Polos Aquícolas do Litoral',
    apelido: 'CARCINI-POLOS',
    coordenador: 'Equipe Financeiro (mock)',
    linkPasta: null,
    descricao: 'Monitoramento de qualidade da água e produtividade em polos de carcinicultura.',
    financiadorId: 'f1',
    contaId: 'cta-bnb',
    instituicao: 'ITCBIO',
    dataInicio: '2026-04-01',
    dataFim: '2027-03-31',
    valorOrcado: 1200000,
    status: ['EM_EXECUCAO'],
    ativo: true,
  },
  {
    id: 'prj-arred',
    nome: 'Teste de Arredondamento de Centavos entre Etapas',
    apelido: 'TESTE-ARREDONDAMENTO',
    coordenador: 'Equipe Financeiro (mock)',
    linkPasta: null,
    descricao: 'Projeto só pra conferir que a diferença de centavos da divisão proporcional cai sempre na última etapa.',
    financiadorId: 'f4',
    contaId: 'cta-itcbio',
    instituicao: 'ITCBIO',
    dataInicio: '2026-07-01',
    dataFim: '2027-03-31',
    valorOrcado: 100000,
    status: ['EM_EXECUCAO'],
    ativo: true,
  },
  {
    id: 'prj-novo',
    nome: 'Projeto Novo Ainda Sem Etapas Detalhadas',
    apelido: 'NOVO-SEM-ETAPAS',
    coordenador: 'Equipe Financeiro (mock)',
    linkPasta: null,
    descricao: 'Projeto recém-cadastrado: nasceu com a Etapa Única automática, sem rubricas ainda.',
    financiadorId: 'f2',
    contaId: 'cta-facepe',
    instituicao: 'UFPE',
    dataInicio: null,
    dataFim: null,
    valorOrcado: 300000,
    status: ['EM_PROCESSO'],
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

// Etapas FINANCEIRAS (parcelas liberadas pelo financiador) de cada projeto — entidade diferente da "Etapa"
// de cronograma (filha de Meta, em `etapas` mais abaixo). Todo projeto tem pelo menos uma: os projetos
// antigos (p1/p2/p3) e o NOVO-SEM-ETAPAS ganham uma "Etapa Única" (100%, mesma vigência do projeto) — é o
// que o formulário de projeto cria sozinho quando ninguém preenche etapa nenhuma (ver formSpecs.js). Os
// projetos de demonstração (prj-exemplo etc.) têm as etapas reais do seed_financeiro_mock.json.
export const etapasFinanceiro = [
  { id: 'efu-p1', projetoId: 'p1', numero: 1, dataInicio: '2025-03-01', dataFim: '2027-02-28', valorDistribuido: 1200000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'efu-p2', projetoId: 'p2', numero: 1, dataInicio: '2024-08-01', dataFim: '2026-07-31', valorDistribuido: 800000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'efu-p3', projetoId: 'p3', numero: 1, dataInicio: '2025-01-15', dataFim: '2026-12-15', valorDistribuido: 450000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'efu-novo', projetoId: 'prj-novo', numero: 1, dataInicio: null, dataFim: null, valorDistribuido: 300000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },

  { id: 'prj-exemplo-e1', projetoId: 'prj-exemplo', numero: 1, dataInicio: '2026-01-01', dataFim: '2026-06-30', valorDistribuido: 950000, sobraRepassada: 18750, saldoFinal: 18750, repasse: [{ rubricaId: 'rub-equip', valor: 10000 }, { rubricaId: 'rub-bolsas', valor: -5000 }, { rubricaId: 'rub-mat', valor: 13750 }], status: 'encerrada', encerradaEm: '2026-07-05T09:00:00', encerradaPor: 'Usuário Financeiro (mock)' },
  { id: 'prj-exemplo-e2', projetoId: 'prj-exemplo', numero: 2, dataInicio: '2026-07-01', dataFim: '2026-12-31', valorDistribuido: 325000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'prj-exemplo-e3', projetoId: 'prj-exemplo', numero: 3, dataInicio: '2027-01-01', dataFim: '2027-06-30', valorDistribuido: 725000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },

  { id: 'prj-solar-e1', projetoId: 'prj-solar', numero: 1, dataInicio: '2026-03-01', dataFim: '2027-02-28', valorDistribuido: 850000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },

  { id: 'prj-polos-e1', projetoId: 'prj-polos', numero: 1, dataInicio: '2026-04-01', dataFim: '2026-09-30', valorDistribuido: 720000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'prj-polos-e2', projetoId: 'prj-polos', numero: 2, dataInicio: '2026-10-01', dataFim: '2027-03-31', valorDistribuido: 480000, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },

  { id: 'prj-arred-e1', projetoId: 'prj-arred', numero: 1, dataInicio: '2026-07-01', dataFim: '2026-09-30', valorDistribuido: 33333.33, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'prj-arred-e2', projetoId: 'prj-arred', numero: 2, dataInicio: '2026-10-01', dataFim: '2026-12-31', valorDistribuido: 33333.33, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  { id: 'prj-arred-e3', projetoId: 'prj-arred', numero: 3, dataInicio: '2027-01-01', dataFim: '2027-03-31', valorDistribuido: 33333.34, sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
]

export const rubricas = [
  { id: 'r1', projetoId: 'p1', contaId: null, nome: 'Equipamentos de bancada', categoria: 'MATERIAL_PERMANENTE', naturezaDespesa: 'EQUIPAMENTO', dataInicio: null, dataConclusao: null, valorOrcado: 400000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r2', projetoId: 'p1', contaId: null, nome: 'Reagentes', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorOrcado: 250000, gastoAnterior: 12000, observacao: 'Compras acima de R$ 5.000 exigem aprovação.', ativo: true },
  { id: 'r3', projetoId: 'p1', contaId: null, nome: 'Análises externas', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'ANALISES', dataInicio: null, dataConclusao: null, valorOrcado: 120000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r4', projetoId: 'p2', contaId: null, nome: 'Insumos de fermentação', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorOrcado: 300000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r5', projetoId: 'p2', contaId: null, nome: 'Diárias e passagens', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'DIARIAS', dataInicio: null, dataConclusao: null, valorOrcado: 60000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'r6', projetoId: 'p3', contaId: null, nome: 'Kits de sequenciamento', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorOrcado: 280000, gastoAnterior: 0, observacao: null, ativo: true },

  { id: 'rub-equip', projetoId: 'prj-exemplo', contaId: null, nome: 'Equipamentos', categoria: 'MATERIAL_PERMANENTE', naturezaDespesa: 'EQUIPAMENTO', dataInicio: null, dataConclusao: null, valorOrcado: 250000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'rub-bolsas', projetoId: 'prj-exemplo', contaId: null, nome: 'Bolsas de Pesquisa', categoria: 'RECURSOS_HUMANOS', naturezaDespesa: 'PAGAMENTO_BOLSAS', dataInicio: null, dataConclusao: null, valorOrcado: 800000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'rub-serv', projetoId: 'prj-exemplo', contaId: null, nome: 'Serviços de Terceiros', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'ANALISES', dataInicio: null, dataConclusao: null, valorOrcado: 500000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'rub-mat', projetoId: 'prj-exemplo', contaId: null, nome: 'Material de Consumo', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorOrcado: 450000, gastoAnterior: 0, observacao: null, ativo: true },

  { id: 'rub-s-bolsas', projetoId: 'prj-solar', contaId: null, nome: 'Bolsas de Pesquisadores Especialistas em Smart Grids', categoria: 'RECURSOS_HUMANOS', naturezaDespesa: 'PAGAMENTO_BOLSAS', dataInicio: null, dataConclusao: null, valorOrcado: 130000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'rub-s-paineis', projetoId: 'prj-solar', contaId: null, nome: 'Painéis Fotovoltaicos e Inversores Híbridos', categoria: 'MATERIAL_PERMANENTE', naturezaDespesa: 'EQUIPAMENTO', dataInicio: null, dataConclusao: null, valorOrcado: 390000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'rub-s-serv', projetoId: 'prj-solar', contaId: 'cta-itcbio', nome: 'Serviços Especializados de Engenharia e Comissionamento', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'ANALISES', dataInicio: null, dataConclusao: null, valorOrcado: 150000, gastoAnterior: 0, observacao: null, ativo: true },
  { id: 'rub-s-cabos', projetoId: 'prj-solar', contaId: null, nome: 'Cabos de Cobre, Conectores e Equipamentos de Proteção', categoria: 'MATERIAL_PERMANENTE', naturezaDespesa: 'EQUIPAMENTO', dataInicio: null, dataConclusao: null, valorOrcado: 100000, gastoAnterior: 0, observacao: null, ativo: true },

  { id: 'rub-p-insumos', projetoId: 'prj-polos', contaId: null, nome: 'Insumos Químicos e Testes Rápidos', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorOrcado: 500000, gastoAnterior: 15000, observacao: null, ativo: true },
  { id: 'rub-p-diarias', projetoId: 'prj-polos', contaId: null, nome: 'Diárias e Deslocamento Técnico aos Polos', categoria: 'SERVICO_TERCEIRO', naturezaDespesa: 'DIARIAS', dataInicio: null, dataConclusao: null, valorOrcado: 100000, gastoAnterior: 0, observacao: null, ativo: true },

  { id: 'rub-a-cons', projetoId: 'prj-arred', contaId: null, nome: 'Consumíveis', categoria: 'MATERIAL_CONSUMO', naturezaDespesa: 'INSUMOS_LABORATORIAIS', dataInicio: null, dataConclusao: null, valorOrcado: 10000.01, gastoAnterior: 0, observacao: null, ativo: true },
]

// Fatia de cada rubrica geral numa etapa financeira: `valorBase` é o cálculo proporcional
// (rubrica.valorOrcado × etapa.valorDistribuido / projeto.valorOrcado, arredondado, diferença de
// centavos na última etapa), `sobraRecebida` é gravada só ao encerrar a etapa anterior (repasse por
// rubrica, não só o total do projeto) e `ajustadoManualmente` marca quando alguém sobrescreveu o valor
// proporcional na tela "Ajuste manual por etapa" do modal da rubrica geral.
export const rubricasEtapa = [
  { id: 're-r1', rubricaId: 'r1', etapaFinanceiroId: 'efu-p1', valorBase: 400000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 're-r2', rubricaId: 'r2', etapaFinanceiroId: 'efu-p1', valorBase: 250000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 're-r3', rubricaId: 'r3', etapaFinanceiroId: 'efu-p1', valorBase: 120000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 're-r4', rubricaId: 'r4', etapaFinanceiroId: 'efu-p2', valorBase: 300000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 're-r5', rubricaId: 'r5', etapaFinanceiroId: 'efu-p2', valorBase: 60000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 're-r6', rubricaId: 'r6', etapaFinanceiroId: 'efu-p3', valorBase: 280000, sobraRecebida: 0, ajustadoManualmente: false },

  { id: 'rub-equip-e1', rubricaId: 'rub-equip', etapaFinanceiroId: 'prj-exemplo-e1', valorBase: 118750, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-equip-e2', rubricaId: 'rub-equip', etapaFinanceiroId: 'prj-exemplo-e2', valorBase: 40625, sobraRecebida: 10000, ajustadoManualmente: false },
  { id: 'rub-equip-e3', rubricaId: 'rub-equip', etapaFinanceiroId: 'prj-exemplo-e3', valorBase: 90625, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-bolsas-e1', rubricaId: 'rub-bolsas', etapaFinanceiroId: 'prj-exemplo-e1', valorBase: 380000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-bolsas-e2', rubricaId: 'rub-bolsas', etapaFinanceiroId: 'prj-exemplo-e2', valorBase: 130000, sobraRecebida: -5000, ajustadoManualmente: false },
  { id: 'rub-bolsas-e3', rubricaId: 'rub-bolsas', etapaFinanceiroId: 'prj-exemplo-e3', valorBase: 290000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-serv-e1', rubricaId: 'rub-serv', etapaFinanceiroId: 'prj-exemplo-e1', valorBase: 237500, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-serv-e2', rubricaId: 'rub-serv', etapaFinanceiroId: 'prj-exemplo-e2', valorBase: 81250, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-serv-e3', rubricaId: 'rub-serv', etapaFinanceiroId: 'prj-exemplo-e3', valorBase: 181250, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-mat-e1', rubricaId: 'rub-mat', etapaFinanceiroId: 'prj-exemplo-e1', valorBase: 213750, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-mat-e2', rubricaId: 'rub-mat', etapaFinanceiroId: 'prj-exemplo-e2', valorBase: 73125, sobraRecebida: 13750, ajustadoManualmente: false },
  { id: 'rub-mat-e3', rubricaId: 'rub-mat', etapaFinanceiroId: 'prj-exemplo-e3', valorBase: 163125, sobraRecebida: 0, ajustadoManualmente: false },

  { id: 'rub-s-bolsas-e1', rubricaId: 'rub-s-bolsas', etapaFinanceiroId: 'prj-solar-e1', valorBase: 130000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-s-paineis-e1', rubricaId: 'rub-s-paineis', etapaFinanceiroId: 'prj-solar-e1', valorBase: 390000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-s-serv-e1', rubricaId: 'rub-s-serv', etapaFinanceiroId: 'prj-solar-e1', valorBase: 150000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-s-cabos-e1', rubricaId: 'rub-s-cabos', etapaFinanceiroId: 'prj-solar-e1', valorBase: 100000, sobraRecebida: 0, ajustadoManualmente: false },

  { id: 'rub-p-insumos-e1', rubricaId: 'rub-p-insumos', etapaFinanceiroId: 'prj-polos-e1', valorBase: 300000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-p-insumos-e2', rubricaId: 'rub-p-insumos', etapaFinanceiroId: 'prj-polos-e2', valorBase: 200000, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-p-diarias-e1', rubricaId: 'rub-p-diarias', etapaFinanceiroId: 'prj-polos-e1', valorBase: 70000, sobraRecebida: 0, ajustadoManualmente: true },
  { id: 'rub-p-diarias-e2', rubricaId: 'rub-p-diarias', etapaFinanceiroId: 'prj-polos-e2', valorBase: 30000, sobraRecebida: 0, ajustadoManualmente: true },

  { id: 'rub-a-cons-e1', rubricaId: 'rub-a-cons', etapaFinanceiroId: 'prj-arred-e1', valorBase: 3333.34, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-a-cons-e2', rubricaId: 'rub-a-cons', etapaFinanceiroId: 'prj-arred-e2', valorBase: 3333.34, sobraRecebida: 0, ajustadoManualmente: false },
  { id: 'rub-a-cons-e3', rubricaId: 'rub-a-cons', etapaFinanceiroId: 'prj-arred-e3', valorBase: 3333.33, sobraRecebida: 0, ajustadoManualmente: false },
]

// `itens` é embutido no próprio registro (mesma convenção de `responsaveis` em etapas de cronograma): cada
// dedução tem N itens (produto ou beneficiário, cada um com seu valor); `valor` é sempre a soma deles,
// calculada no front antes de enviar (ver `paraPayload` de `deducao` em formSpecs.js).
export const deducoes = [
  { id: 'd1', rubricaEtapaId: 're-r2', dataLancamento: '2025-06-10', competencia: '2025-06', valor: 48500, situacaoFinanceira: 'PAGO', situacaoEnvio: 'RECEBIDO', situacaoNotaFiscal: 'NOTA_FISCAL_OK', notaFiscal: 'NF 1234', justificativa: null, observacao: 'Reagentes — Fornecedor Alfa Ltda.', ativo: true, itens: [{ tipo: 'produto', descricao: 'Reagentes — Fornecedor Alfa Ltda.', valor: 48500 }] },
  { id: 'd2', rubricaEtapaId: 're-r4', dataLancamento: '2025-07-15', competencia: '2025-07', valor: 90000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF 2210', justificativa: null, observacao: null, ativo: true, itens: [{ tipo: 'produto', descricao: 'Lançamento', valor: 90000 }] },

  { id: 'ded-001', rubricaEtapaId: 'rub-equip-e1', dataLancamento: '2026-03-15', competencia: '2026-03', valor: 108750, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0101-TECHINFO', justificativa: null, observacao: 'Equipamentos de TI', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Notebook (6 un.)', valor: 60000 },
    { tipo: 'produto', descricao: 'Estação de trabalho (2 un.)', valor: 28750 },
    { tipo: 'produto', descricao: 'Switch gerenciável', valor: 20000 },
  ] },
  { id: 'ded-002', rubricaEtapaId: 'rub-bolsas-e1', dataLancamento: '2026-02-28', competencia: '2026-02', valor: 77000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-02/26', justificativa: null, observacao: 'Folha de bolsas 02/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 40000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 22000 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C (Pós-doc)', valor: 15000 },
  ] },
  { id: 'ded-003', rubricaEtapaId: 'rub-bolsas-e1', dataLancamento: '2026-03-31', competencia: '2026-03', valor: 77000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-03/26', justificativa: null, observacao: 'Folha de bolsas 03/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 40000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 22000 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C (Pós-doc)', valor: 15000 },
  ] },
  { id: 'ded-004', rubricaEtapaId: 'rub-bolsas-e1', dataLancamento: '2026-04-30', competencia: '2026-04', valor: 77000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-04/26', justificativa: null, observacao: 'Folha de bolsas 04/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 40000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 22000 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C (Pós-doc)', valor: 15000 },
  ] },
  { id: 'ded-005', rubricaEtapaId: 'rub-bolsas-e1', dataLancamento: '2026-05-31', competencia: '2026-05', valor: 77000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-05/26', justificativa: null, observacao: 'Folha de bolsas 05/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 40000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 22000 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C (Pós-doc)', valor: 15000 },
  ] },
  { id: 'ded-006', rubricaEtapaId: 'rub-bolsas-e1', dataLancamento: '2026-06-30', competencia: '2026-06', valor: 77000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-06/26', justificativa: null, observacao: 'Folha de bolsas 06/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 40000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 22000 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C (Pós-doc)', valor: 15000 },
  ] },
  { id: 'ded-007', rubricaEtapaId: 'rub-serv-e1', dataLancamento: '2026-04-20', competencia: '2026-04', valor: 150000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0150-CONSULT', justificativa: null, observacao: 'Consultoria', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Consultoria de projeto elétrico', valor: 150000 },
  ] },
  { id: 'ded-008', rubricaEtapaId: 'rub-serv-e1', dataLancamento: '2026-05-18', competencia: '2026-05', valor: 87500, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0151-LAUDOS', justificativa: null, observacao: 'Laudos técnicos', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Laudo estrutural', valor: 50000 },
    { tipo: 'produto', descricao: 'Laudo ambiental', valor: 37500 },
  ] },
  { id: 'ded-009', rubricaEtapaId: 'rub-mat-e1', dataLancamento: '2026-03-10', competencia: '2026-03', valor: 120000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0170-REAGENTES', justificativa: null, observacao: 'Reagentes e vidraria', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Reagentes', valor: 80000 },
    { tipo: 'produto', descricao: 'Vidraria', valor: 40000 },
  ] },
  { id: 'ded-010', rubricaEtapaId: 'rub-mat-e1', dataLancamento: '2026-05-22', competencia: '2026-05', valor: 80000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0171-REAGENTES', justificativa: null, observacao: 'Segundo lote', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Reagentes (lote 2)', valor: 80000 },
  ] },
  { id: 'ded-011', rubricaEtapaId: 'rub-equip-e2', dataLancamento: '2026-08-12', competencia: '2026-08', valor: 20000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0201-SENSORES', justificativa: null, observacao: 'Sensores', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Sensor de corrente', valor: 12000 },
    { tipo: 'produto', descricao: 'Sensor de tensão', valor: 8000 },
  ] },
  { id: 'ded-012', rubricaEtapaId: 'rub-bolsas-e2', dataLancamento: '2026-07-31', competencia: '2026-07', valor: 25000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-07/26', justificativa: null, observacao: 'Folha de bolsas 07/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 15000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 10000 },
  ] },
  { id: 'ded-013', rubricaEtapaId: 'rub-bolsas-e2', dataLancamento: '2026-08-31', competencia: '2026-08', valor: 25000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-EX-08/26', justificativa: null, observacao: 'Folha de bolsas 08/2026', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A (Doutorado)', valor: 15000 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B (Mestrado)', valor: 10000 },
  ] },
  { id: 'ded-014', rubricaEtapaId: 'rub-serv-e2', dataLancamento: '2026-09-28', competencia: '2026-09', valor: 12000, situacaoFinanceira: 'A_PAGAR', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0260-AUDITORIA', justificativa: null, observacao: 'Aguardando pagamento', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Auditoria externa', valor: 12000 },
  ] },
  { id: 'ded-015', rubricaEtapaId: 'rub-mat-e2', dataLancamento: '2026-09-05', competencia: '2026-09', valor: 90000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-0270-INSUMOS', justificativa: null, observacao: 'Estoura a rubrica na etapa 2', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Insumos de laboratório', valor: 60000 },
    { tipo: 'produto', descricao: 'Kits de teste rápido', valor: 30000 },
  ] },

  { id: 'ded-016', rubricaEtapaId: 'rub-s-bolsas-e1', dataLancamento: '2026-05-31', competencia: '2026-05', valor: 18750, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-SOLAR-05/26', justificativa: null, observacao: 'Folha de bolsas', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A', valor: 6250 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B', valor: 6250 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C', valor: 6250 },
  ] },
  { id: 'ded-017', rubricaEtapaId: 'rub-s-bolsas-e1', dataLancamento: '2026-07-31', competencia: '2026-07', valor: 18750, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-SOLAR-07/26', justificativa: null, observacao: 'Folha de bolsas', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A', valor: 6250 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B', valor: 6250 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C', valor: 6250 },
  ] },
  { id: 'ded-018', rubricaEtapaId: 'rub-s-bolsas-e1', dataLancamento: '2026-09-30', competencia: '2026-09', valor: 18750, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'FOLHA-SOLAR-09/26', justificativa: null, observacao: 'Folha de bolsas', ativo: true, itens: [
    { tipo: 'beneficiario', descricao: 'Beneficiária A', valor: 6250 },
    { tipo: 'beneficiario', descricao: 'Beneficiário B', valor: 6250 },
    { tipo: 'beneficiario', descricao: 'Beneficiária C', valor: 6250 },
  ] },
  { id: 'ded-019', rubricaEtapaId: 'rub-s-paineis-e1', dataLancamento: '2026-04-15', competencia: '2026-04', valor: 225000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-8812-SOLARTEC', justificativa: null, observacao: '50% de entrada dos módulos', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Painéis fotovoltaicos (entrada 50%)', valor: 225000 },
  ] },
  { id: 'ded-020', rubricaEtapaId: 'rub-s-paineis-e1', dataLancamento: '2026-08-20', competencia: '2026-08', valor: 180000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-9021-SOLARTEC', justificativa: null, observacao: 'Saldo + inversores', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Inversores híbridos', valor: 100000 },
    { tipo: 'produto', descricao: 'Painéis fotovoltaicos (saldo)', valor: 80000 },
  ] },
  { id: 'ded-021', rubricaEtapaId: 'rub-s-serv-e1', dataLancamento: '2026-06-10', competencia: '2026-06', valor: 60000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-3321-ENGCOM', justificativa: null, observacao: 'Comissionamento', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Serviço de comissionamento', valor: 60000 },
  ] },

  { id: 'ded-022', rubricaEtapaId: 'rub-p-insumos-e1', dataLancamento: '2026-04-30', competencia: '2026-04', valor: 150000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-1123-AGROQUIM', justificativa: null, observacao: 'Kits e aferidores', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Kits de reagentes', valor: 100000 },
    { tipo: 'produto', descricao: 'Aferidores químicos', valor: 50000 },
  ] },
  { id: 'ded-023', rubricaEtapaId: 'rub-p-insumos-e1', dataLancamento: '2026-06-25', competencia: '2026-06', valor: 120000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-1124-AGROQUIM', justificativa: null, observacao: 'Probióticos', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Probióticos', valor: 120000 },
  ] },
  { id: 'ded-024', rubricaEtapaId: 'rub-p-diarias-e1', dataLancamento: '2026-04-22', competencia: '2026-04', valor: 35000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'RELAT-VIAGEM-04/26', justificativa: null, observacao: 'Campo Litoral Norte', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Diárias de campo', valor: 20000 },
    { tipo: 'produto', descricao: 'Deslocamento', valor: 15000 },
  ] },
  { id: 'ded-025', rubricaEtapaId: 'rub-p-diarias-e1', dataLancamento: '2026-07-20', competencia: '2026-07', valor: 37000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'RELAT-VIAGEM-07/26', justificativa: null, observacao: 'Campo Litoral Sul', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Diárias de campo', valor: 22000 },
    { tipo: 'produto', descricao: 'Deslocamento', valor: 15000 },
  ] },
  { id: 'ded-026', rubricaEtapaId: 'rub-p-insumos-e2', dataLancamento: '2026-10-08', competencia: '2026-10', valor: 40000, situacaoFinanceira: 'PAGO', situacaoEnvio: null, situacaoNotaFiscal: null, notaFiscal: 'NF-1190-AGROQUIM', justificativa: null, observacao: 'Primeiro lote da etapa 2', ativo: true, itens: [
    { tipo: 'produto', descricao: 'Testes rápidos', valor: 40000 },
  ] },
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

// `senhaHash` = sha256(senha + ':' + pimenta) — ver hashSenha em src/api/mock/handler.js. As senhas em
// texto claro (só pra login manual/testes) estão em docs/SENHAS_MOCK.md; nunca ficam aqui no código.
export const usuarios = [
  { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', senhaHash: '433d8c6b011fb0ee330a7310ea894c7530f269fb7ee09ddca54e43fc4188f992' },
  { id: 'u2', nome: 'Rafael Tavares', email: 'rafael@exemplo.org', status: 'ATIVO', senhaHash: 'ccffdc294de4948d4eac3c44f264d61b4718b8125cd238058dc5dd79e0d1aba9' },
  { id: 'u3', nome: 'Helena Costa', email: 'helena@exemplo.org', status: 'INATIVO', senhaHash: '0feb300e0e4bdd50e8acf7919910265ee8b19dc504b99f23af079230bfc65d26' },
]

export const curvaS = [
  { competencia: '2026-01', previstoAcum: 200000, realAcum: 150000 },
  { competencia: '2026-02', previstoAcum: 420000, realAcum: 340000 },
  { competencia: '2026-03', previstoAcum: 650000, realAcum: 520000 },
  { competencia: '2026-04', previstoAcum: 900000, realAcum: 710000 },
  { competencia: '2026-05', previstoAcum: 1150000, realAcum: 890000 },
]
