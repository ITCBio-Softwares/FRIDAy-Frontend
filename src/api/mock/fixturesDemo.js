// Dados fictícios COMPLETOS para visualizar o front (VITE_USE_MOCKS=true com VITE_MOCK_DADOS=demo).
// Os testes automatizados NÃO usam este arquivo: eles ficam com src/api/mock/fixtures.js, mais enxuto.
//
// Baseado no seed do backend (scripts/popular_banco.py): os 9 projetos, os financiadores, as rubricas, as
// metas e as etapas de cronograma têm os mesmos nomes. Em cima disso entram os dados do modelo financeiro novo
// (contas, etapas financeiras, rubricas por etapa, deduções com itens), as notificações e os limiares, todos
// gerados aqui de forma DETERMINÍSTICA (sem sorteio): rodar duas vezes dá exatamente a mesma base.
//
// O que dá para analisar nesta base:
//   - CARCINI-BNB: 3 etapas, a 1ª encerrada com repasse (rubrica por rubrica), a 2ª aberta e em andamento.
//   - SOLAR-EPESA: 2 etapas, a 1ª encerrada; a rubrica de painéis estourou na etapa 1 (saldo negativo repassado).
//   - COMUN-CAIXA: a vigência da etapa 1 já terminou, mas ela NÃO foi encerrada (aviso "pendente de repasse").
//   - BIOTEC-FACEPE: 4 etapas; a 1ª foi encerrada repassando o saldo IGUALMENTE entre as rubricas.
//   - HIDRO-AXIA e GENOMA-CNPQ: Etapa Única (100%); o GENOMA ainda não tem nenhuma dedução.
//   - ROBO-FINEP: 3 etapas, projeto grande, com várias rubricas e muitas deduções.
//   - NANOMAT-FADE: finalizado, todas as etapas encerradas (a última guarda o saldo final) e saldo a alocar.
//   - SMART-BNB: divide a conta do BNB com o CARCINI; uma rubrica usa outra conta (filtro por conta).
import { arredondarCentavos, dividirPorEtapas } from '../../data/financeiro'

const HOJE = '2026-10-15' // "hoje" do mundo fictício: deduções só existem até aqui
const pad = (n) => String(n).padStart(2, '0')

// ---------------------------------------------------------------------------------------------------------
// Usuários (os do seed do backend, sem senha)
// ---------------------------------------------------------------------------------------------------------
// `senhaHash` = sha256(senha + ':' + pimenta) — ver hashSenha em src/api/mock/handler.js. As senhas em
// texto claro não ficam no repositório.
export const usuarios = [
  {
    id: 'u-admin',
    nome: 'Administrador Geral',
    email: 'admin@sigpro.org',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '2be1e25470f23a16a915962949117c5f53065757180f54346f43b88255ccce45',
  },
  {
    id: 'u-gestora',
    nome: 'Coordenadora de Projetos',
    email: 'gestora@sigpro.org',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '6c70706839075a856e815ca870004ad84607cd1178af57fa911f488dce926500',
  },
  {
    id: 'u-auditor',
    nome: 'Auditor Financeiro',
    email: 'auditor@sigpro.org',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: 'f74298f22209261a6dc4f3349953155d4540e367b8377d1afa92be1d553b884a',
  },
  {
    // Conta da demonstração pública (CONTA_DEMO em src/config/demo.js): a senha aparece na tela de login da demo.
    id: 'u-visitante',
    nome: 'Visitante da Demonstração',
    email: 'visitante@example.com',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '74e17eef7edf0570cdf501cfd851808dfa8384a24306893e202d2911429c69df',
  },
  {
    id: 'u-roberto',
    nome: 'Dr. Roberto Cavalcanti',
    email: 'roberto.cavalcanti@itcbio.org',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '89bde25e67f39e6800e771f640ba8670116df16cbacc0f83d8f3d6fed99c14aa',
  },
  {
    id: 'u-juliana',
    nome: 'Dra. Juliana Vasconcelos',
    email: 'juliana.vasconcelos@itcbio.org',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '0008567d451768c9134a11358da2a129078768929dbf2f53553a416775dd28cb',
  },
  {
    id: 'u-marcos',
    nome: 'Prof. Marcos Antônio Ferreira',
    email: 'marcos.ferreira@ufpe.br',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: 'af919b0f6d739b4890279653da853ed84fcc6d2250c2ec465e9acf9d54820285',
  },
  {
    id: 'u-camila',
    nome: 'Dra. Camila Torres',
    email: 'camila.torres@ufpe.br',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '110fde20a1987906395cdc6f854a99c66b48376f3fc4d5e51237d017259e297f',
  },
  {
    id: 'u-marcelo',
    nome: 'Eng. Marcelo Cavalcanti',
    email: 'marcelo.cavalcanti@itcbio.org',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: '6675f486fca40f3e59c772c64278e5455d5efb0831dd450ed85845b59e1ad1c7',
  },
  {
    id: 'u-mariana',
    nome: 'Mariana Prado',
    email: 'mariana.prado@bnb.gov.br',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: 'af900ae09c00f14a0e00b8a7d0b42248389d62e716374198a9ae0e6d69fea557',
  },
  {
    id: 'u-lucas',
    nome: 'Lucas Albuquerque',
    email: 'lucas.albuquerque@sigpro.org',
    status: 'INATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
    senhaHash: 'd85f665015059ec0ed9b8ff04f2b844183001b18ee3fa396ae14945ba66a49c2',
  },
]

// ---------------------------------------------------------------------------------------------------------
// Financiadores e contas (ITCBio também é financiador, para poder possuir contas próprias)
// ---------------------------------------------------------------------------------------------------------
export const financiadores = [
  {
    id: 'fin-bnb',
    nome: 'Banco do Nordeste do Brasil',
    sigla: 'BNB/FUNDECI',
    site: 'https://www.bnb.gov.br',
    logoUrl: null,
    descricao: 'Fundo de Desenvolvimento Econômico, Científico e Tecnológico do Nordeste',
    ativo: true,
  },
  {
    id: 'fin-caixa',
    nome: 'Caixa Econômica Federal',
    sigla: 'CAIXA',
    site: 'https://www.caixa.gov.br',
    logoUrl: null,
    descricao: 'Programas sociais e fomento ao desenvolvimento urbano e ambiental',
    ativo: true,
  },
  {
    id: 'fin-epesa',
    nome: 'Empresa Pernambucana de Energia Solar',
    sigla: 'EPESA',
    site: 'https://epesa.com.br',
    logoUrl: null,
    descricao: 'Parceiro corporativo no setor de energias renováveis e descarbonização',
    ativo: true,
  },
  {
    id: 'fin-axia',
    nome: 'AXIA Energia e Sustentabilidade',
    sigla: 'AXIA',
    site: 'https://axiaenergia.com.br',
    logoUrl: null,
    descricao: 'Fomento à transição energética e eficiência hídrica sustentável',
    ativo: true,
  },
  {
    id: 'fin-fade',
    nome: 'Fundação de Apoio ao Desenvolvimento da UFPE',
    sigla: 'FADE/UFPE',
    site: 'https://fade.org.br',
    logoUrl: null,
    descricao: 'Fundação de apoio à ciência, pesquisa acadêmica e inovação',
    ativo: true,
  },
  {
    id: 'fin-finep',
    nome: 'Financiadora de Estudos e Projetos',
    sigla: 'FINEP',
    site: 'https://www.finep.gov.br',
    logoUrl: null,
    descricao: 'Agência pública brasileira de financiamento da inovação e pesquisa',
    ativo: true,
  },
  {
    id: 'fin-cnpq',
    nome: 'Conselho Nacional de Desenvolvimento Científico e Tecnológico',
    sigla: 'CNPQ',
    site: 'https://www.gov.br/cnpq',
    logoUrl: null,
    descricao: 'Incentivo à formação de recursos humanos e pesquisa científica',
    ativo: true,
  },
  {
    id: 'fin-facepe',
    nome: 'Fundação de Amparo à Ciência e Tecnologia de Pernambuco',
    sigla: 'FACEPE',
    site: 'https://www.facepe.br',
    logoUrl: null,
    descricao: 'Fomento estadual a polos tecnológicos e formação científica avançada',
    ativo: true,
  },
  {
    id: 'fin-itcbio',
    nome: 'Instituto de Tecnologia e Pesquisa em Ciências Biológicas',
    sigla: 'ITCBio',
    site: null,
    logoUrl: null,
    descricao: 'Proponente e executora direta de projetos próprios.',
    ativo: true,
  },
]

export const contas = [
  {
    id: 'cta-bnb-carcini',
    financiadorId: 'fin-bnb',
    nome: 'CARCINI-BNB',
    banco: 'Banco do Nordeste',
    agencia: '0042',
    conta: '20000-2',
    observacao: 'Recursos FUNDECI',
    ativo: true,
  },
  {
    id: 'cta-bnb-smart',
    financiadorId: 'fin-bnb',
    nome: 'SMART-BNB',
    banco: 'Banco do Nordeste',
    agencia: '0042',
    conta: '20010-7',
    observacao: 'Conta vinculada',
    ativo: true,
  },
  {
    id: 'cta-caixa',
    financiadorId: 'fin-caixa',
    nome: 'COMUN-CAIXA',
    banco: 'Caixa',
    agencia: '1234',
    conta: '30000-3',
    observacao: 'Operação 003',
    ativo: true,
  },
  { id: 'cta-epesa', financiadorId: 'fin-epesa', nome: 'SOLAR-EPESA', banco: 'Itaú', agencia: '0911', conta: '40000-4', ativo: true },
  { id: 'cta-axia', financiadorId: 'fin-axia', nome: 'HIDRO-AXIA', banco: 'Bradesco', agencia: '2201', conta: '50000-5', ativo: true },
  {
    id: 'cta-fade',
    financiadorId: 'fin-fade',
    nome: 'NANOMAT-FADE',
    banco: 'Banco do Brasil',
    agencia: '3301',
    conta: '60000-6',
    observacao: 'Convênio FADE',
    ativo: true,
  },
  {
    id: 'cta-finep',
    financiadorId: 'fin-finep',
    nome: 'ROBO-FINEP',
    banco: 'Banco do Brasil',
    agencia: '3302',
    conta: '70000-7',
    observacao: 'Convênio FINEP',
    ativo: true,
  },
  {
    id: 'cta-cnpq',
    financiadorId: 'fin-cnpq',
    nome: 'GENOMA-CNPQ',
    banco: 'Banco do Brasil',
    agencia: '3303',
    conta: '80000-8',
    ativo: true,
  },
  {
    id: 'cta-facepe',
    financiadorId: 'fin-facepe',
    nome: 'BIOTEC-FACEPE',
    banco: 'Banco do Brasil',
    agencia: '3304',
    conta: '90000-9',
    observacao: 'Auxílio APQ',
    ativo: true,
  },
  {
    id: 'cta-itcbio',
    financiadorId: 'fin-itcbio',
    nome: 'ITCBio (recursos próprios)',
    banco: 'Banco do Brasil',
    agencia: '0001',
    conta: '10000-1',
    observacao: 'Contrapartida',
    ativo: true,
  },
  {
    id: 'cta-itcbio-antiga',
    financiadorId: 'fin-itcbio',
    nome: 'ITCBio (encerrada em 2025)',
    banco: 'Caixa',
    agencia: '0007',
    conta: '11000-0',
    ativo: false,
  },
]

// ---------------------------------------------------------------------------------------------------------
// Projetos (os 9 do seed) com as suas etapas financeiras
// ---------------------------------------------------------------------------------------------------------
const PROJETOS = [
  {
    chave: 'carcini',
    nome: 'Desenvolvimento Sustentável da Carcinicultura do Nordeste',
    apelido: 'CARCINI-BNB',
    coordenador: 'Dr. Roberto Cavalcanti',
    instituicao: 'ITCBIO',
    fin: 'fin-bnb',
    conta: 'cta-bnb-carcini',
    valor: 1500000,
    inicio: '2026-01-01',
    fim: '2027-12-31',
    status: ['EM_EXECUCAO', 'EM_PROCESSO'],
    descricao: 'Modernização tecnológica e biosseguridade em polos aquícolas do semiárido.',
    etapas: [
      { n: 1, ini: '2026-01-01', fim: '2026-06-30', valor: 600000, encerrada: true, exec: 0.93 },
      { n: 2, ini: '2026-07-01', fim: '2026-12-31', valor: 500000, exec: 0.62 },
      { n: 3, ini: '2027-01-01', fim: '2027-12-31', valor: 400000, exec: 0 },
    ],
  },
  {
    chave: 'solar',
    nome: 'Inovação e Eficiência em Microrredes Solares Fotovoltaicas',
    apelido: 'SOLAR-EPESA',
    coordenador: 'Dra. Juliana Vasconcelos',
    instituicao: 'ITCBIO',
    fin: 'fin-epesa',
    conta: 'cta-epesa',
    valor: 850000,
    inicio: '2026-03-01',
    fim: '2027-02-28',
    status: ['EM_EXECUCAO'],
    descricao: 'Implementação de microrredes inteligentes para comunidades isoladas.',
    etapas: [
      { n: 1, ini: '2026-03-01', fim: '2026-08-31', valor: 450000, encerrada: true, exec: 0.9 },
      { n: 2, ini: '2026-09-01', fim: '2027-02-28', valor: 400000, exec: 0.55 },
    ],
  },
  {
    chave: 'comun',
    nome: 'Capacitação Comunitária e Monitoramento Ambiental Integrado',
    apelido: 'COMUN-CAIXA',
    coordenador: 'Prof. Marcos Antônio Ferreira',
    instituicao: 'UFPE',
    fin: 'fin-caixa',
    conta: 'cta-caixa',
    valor: 620000,
    inicio: '2026-05-01',
    fim: '2026-12-31',
    status: ['EM_EXECUCAO', 'PRESTACAO_CONTAS_PARCIAL'],
    descricao: 'Qualificação profissional e preservação de bacias hidrográficas.',
    etapas: [
      // vigência já terminou, mas a etapa não foi encerrada: o front avisa que falta registrar o saldo
      { n: 1, ini: '2026-05-01', fim: '2026-08-31', valor: 320000, exec: 0.88 },
      { n: 2, ini: '2026-09-01', fim: '2026-12-31', valor: 300000, exec: 0.7 },
    ],
  },
  {
    chave: 'biotec',
    nome: 'Plataforma Biotecnológica para Produção de Biofármacos e Reagentes',
    apelido: 'BIOTEC-FACEPE',
    coordenador: 'Dra. Camila Torres',
    instituicao: 'UFPE',
    fin: 'fin-facepe',
    conta: 'cta-facepe',
    valor: 1200000,
    inicio: '2026-02-01',
    fim: '2028-01-31',
    status: ['EM_EXECUCAO', 'APOSTILAMENTO'],
    descricao: 'Desenvolvimento de anticorpos monoclonais e proteínas recombinantes para o SUS.',
    etapas: [
      { n: 1, ini: '2026-02-01', fim: '2026-07-31', valor: 400000, encerrada: true, igual: true, exec: 0.8 },
      { n: 2, ini: '2026-08-01', fim: '2027-01-31', valor: 300000, exec: 0.55 },
      { n: 3, ini: '2027-02-01', fim: '2027-07-31', valor: 300000, exec: 0 },
      { n: 4, ini: '2027-08-01', fim: '2028-01-31', valor: 200000, exec: 0 },
    ],
  },
  {
    chave: 'hidro',
    nome: 'Tecnologias Avançadas de Dessalinização e Gestão Hídrica no Sertão',
    apelido: 'HIDRO-AXIA',
    coordenador: 'Eng. Marcelo Cavalcanti',
    instituicao: 'ITCBIO',
    fin: 'fin-axia',
    conta: 'cta-axia',
    valor: 980000,
    inicio: '2026-04-01',
    fim: '2027-06-30',
    status: ['EM_EXECUCAO'],
    descricao: 'Usinas solares compactas de osmose reversa acopladas ao aproveitamento de rejeito.',
    etapas: [{ n: 1, ini: '2026-04-01', fim: '2027-06-30', valor: 980000, exec: 0.58 }],
  },
  {
    chave: 'robo',
    nome: 'Automação e Robótica Inteligente para Agricultura de Precisão',
    apelido: 'ROBO-FINEP',
    coordenador: 'Prof. Marcos Antônio Ferreira',
    instituicao: 'UFPE',
    fin: 'fin-finep',
    conta: 'cta-finep',
    valor: 2400000,
    inicio: '2026-01-15',
    fim: '2028-12-31',
    status: ['EM_EXECUCAO', 'EM_TERMO_ADITIVO'],
    descricao: 'Drones autônomos e visão computacional para monitoramento fitossanitário em larga escala.',
    etapas: [
      { n: 1, ini: '2026-01-15', fim: '2026-12-31', valor: 1000000, exec: 0.78 },
      { n: 2, ini: '2027-01-01', fim: '2027-12-31', valor: 800000, exec: 0 },
      { n: 3, ini: '2028-01-01', fim: '2028-12-31', valor: 600000, exec: 0 },
    ],
  },
  {
    chave: 'genoma',
    nome: 'Consórcio Genômico de Espécies Nativas e Endêmicas da Caatinga',
    apelido: 'GENOMA-CNPQ',
    coordenador: 'Dr. Roberto Cavalcanti',
    instituicao: 'ITCBIO',
    fin: 'fin-cnpq',
    conta: 'cta-cnpq',
    valor: 750000,
    inicio: '2026-07-01',
    fim: '2027-12-31',
    status: ['PENDENTE'],
    descricao: 'Catalogação genética e busca de metabólitos secundários com potencial farmacológico.',
    etapas: [{ n: 1, ini: '2026-07-01', fim: '2027-12-31', valor: 750000, exec: 0 }],
  },
  {
    chave: 'nanomat',
    nome: 'Desenvolvimento de Nanomateriais para Armazenamento Eletroquímico',
    apelido: 'NANOMAT-FADE',
    coordenador: 'Dra. Juliana Vasconcelos',
    instituicao: 'UFPE',
    fin: 'fin-fade',
    conta: 'cta-fade',
    valor: 540000,
    inicio: '2025-01-01',
    fim: '2026-03-31',
    status: ['FINALIZADO', 'PRESTACAO_CONTAS_FINAL'],
    descricao: 'Supercapacitores à base de grafeno e óxidos mistos para veículos elétricos leves.',
    etapas: [
      { n: 1, ini: '2025-01-01', fim: '2025-09-30', valor: 300000, encerrada: true, exec: 0.95 },
      { n: 2, ini: '2025-10-01', fim: '2026-03-31', valor: 240000, encerrada: true, exec: 0.97 },
    ],
  },
  {
    chave: 'smart',
    nome: 'Plataforma Integrada de Sensoriamento Urbano e Resiliência Climática',
    apelido: 'SMART-BNB',
    coordenador: 'Eng. Marcelo Cavalcanti',
    instituicao: 'ITCBIO',
    fin: 'fin-bnb',
    conta: 'cta-bnb-carcini',
    valor: 1100000,
    inicio: '2026-03-01',
    fim: '2027-08-31',
    status: ['EM_EXECUCAO'],
    descricao: 'Estações meteorológicas IoT e inteligência artificial para previsão de eventos extremos.',
    etapas: [
      { n: 1, ini: '2026-03-01', fim: '2026-12-31', valor: 700000, exec: 0.71 },
      { n: 2, ini: '2027-01-01', fim: '2027-08-31', valor: 400000, exec: 0 },
    ],
  },
]

// Cadastro global de responsáveis: um por nome que aparece como coordenador de projeto ou responsável de etapa.
const NOMES_RESPONSAVEIS = new Map()
const idResponsavel = (nome) => {
  if (!NOMES_RESPONSAVEIS.has(nome)) NOMES_RESPONSAVEIS.set(nome, `resp-${NOMES_RESPONSAVEIS.size + 1}`)
  return NOMES_RESPONSAVEIS.get(nome)
}

const idProjeto = (p) => `prj-${p.chave}`
export const projetos = PROJETOS.map((p) => ({
  id: idProjeto(p),
  nome: p.nome,
  apelido: p.apelido,
  coordenador: p.coordenador,
  coordenadorId: idResponsavel(p.coordenador),
  linkPasta: `https://drive.google.com/drive/folders/${p.apelido.toLowerCase()}`,
  descricao: p.descricao,
  financiadorId: p.fin,
  contaId: p.conta,
  instituicao: p.instituicao,
  dataInicio: p.inicio,
  dataFim: p.fim,
  valorOrcado: p.valor,
  status: p.status,
  ativo: true,
}))

// ---------------------------------------------------------------------------------------------------------
// Rubricas (as do seed; GENOMA e NANOMAT, que o seed deixa sem rubricas, ganham as suas aqui)
// `exec` (opcional) sobrescreve o ritmo de gasto da rubrica; `conta` troca a conta do projeto.
// ---------------------------------------------------------------------------------------------------------
const R = (chave, projeto, nome, categoria, natureza, valor, extra = {}) => ({ chave, projeto, nome, categoria, natureza, valor, ...extra })
const RUBRICAS = [
  R('carcini-bolsas', 'carcini', 'Bolsas de Pesquisa e Extensão Tecnológica', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 500000, {
    obs: 'Bolsas de DTI-A, Mestrado, Doutorado e Apoio Técnico de Campo.',
    tipo: 'beneficiario',
  }),
  R('carcini-analises', 'carcini', 'Serviços de Análise Genômica e Diagnóstico Viral', 'SERVICO_TERCEIRO', 'ANALISES', 350000, {
    obs: 'Sequenciamento de cepas resistentes em laboratório credenciado.',
  }),
  R('carcini-aeradores', 'carcini', 'Equipamentos e Aeradores Mecânicos', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 300000, {
    obs: 'Instalação de kits de aeração e motobombas nos tanques de cultivo.',
    fator: 1.04,
  }),
  R('carcini-insumos', 'carcini', 'Insumos Químicos, Probióticos e Testes Rápidos', 'MATERIAL_CONSUMO', 'INSUMOS_LABORATORIAIS', 200000, {
    gastoAnterior: 15000,
  }),
  R('carcini-diarias', 'carcini', 'Diárias e Deslocamento Técnico aos Polos', 'SERVICO_TERCEIRO', 'DIARIAS', 100000),
  R('carcini-taxa', 'carcini', 'Taxa de Gestão e Apoio Administrativo', 'SERVICO_TERCEIRO', 'OUTROS', 50000, { conta: 'cta-itcbio' }),

  R('solar-paineis', 'solar', 'Painéis Fotovoltaicos e Inversores Híbridos', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 450000, { fator: 1.12 }),
  R('solar-bolsas', 'solar', 'Bolsas de Pesquisadores Especialistas em Smart Grids', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 150000, {
    tipo: 'beneficiario',
  }),
  R('solar-servicos', 'solar', 'Serviços Especializados de Engenharia e Comissionamento', 'SERVICO_TERCEIRO', 'OUTROS', 150000, {
    conta: 'cta-itcbio',
  }),
  R('solar-cabos', 'solar', 'Cabos de Cobre, Conectores e Equipamentos de Proteção', 'MATERIAL_CONSUMO', 'CONSUMIVEIS_EPI', 100000),

  R(
    'comun-alimentacao',
    'comun',
    'Alimentação e Infraestrutura para Oficinas Comunitárias',
    'SERVICO_TERCEIRO',
    'ALIMENTACAO_CAPACITACAO',
    200000
  ),
  R('comun-bolsas', 'comun', 'Bolsas de Monitores e Educadores Ambientais', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 220000, {
    tipo: 'beneficiario',
  }),
  R('comun-cartilhas', 'comun', 'Cartilhas Educativas e Materiais Gráficos', 'SERVICO_TERCEIRO', 'MATERIAIS_GRAFICOS', 100000),
  R('comun-vans', 'comun', 'Locação de Vans e Transporte de Moradores', 'SERVICO_TERCEIRO', 'LOCACAO_VEICULAR', 100000),

  R('biotec-biorreatores', 'biotec', 'Biorreatores Automáticos e Cromatógrafo Líquido', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 550000),
  R('biotec-bolsas', 'biotec', 'Bolsas de Pós-Doutorado e Fixação de Doutores', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 350000, {
    tipo: 'beneficiario',
  }),
  R('biotec-meios', 'biotec', 'Meios de Cultura Celular, Enzimas e Colunas', 'MATERIAL_CONSUMO', 'INSUMOS_LABORATORIAIS', 200000),
  R('biotec-juridico', 'biotec', 'Assessoria Jurídica em Propriedade Intelectual e Patentes', 'SERVICO_TERCEIRO', 'JURIDICO', 100000),

  R('hidro-membranas', 'hidro', 'Membranas de Osmose Reversa e Módulos de Dessalinização', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 480000),
  R('hidro-bolsas', 'hidro', 'Bolsas de Iniciação Tecnológica e Pesquisadores de Campo', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 200000, {
    tipo: 'beneficiario',
  }),
  R(
    'hidro-manutencao',
    'hidro',
    'Manutenção Preventiva e Calibração dos Sensores de Condutividade',
    'SERVICO_TERCEIRO',
    'MANUTENCAO',
    180000
  ),
  R('hidro-combustivel', 'hidro', 'Combustíveis e Lubrificantes para Unidades Móveis', 'SERVICO_TERCEIRO', 'COMBUSTIVEIS', 120000),

  R('robo-vants', 'robo', 'VANTs Multirrotores, Sensores Hiperespectrais e Câmeras RGB', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 1100000),
  R(
    'robo-bolsas',
    'robo',
    'Bolsas de Mestrado e Doutorado em IA e Engenharia Mecatrônica',
    'RECURSOS_HUMANOS',
    'PAGAMENTO_BOLSAS',
    700000,
    { tipo: 'beneficiario' }
  ),
  R('robo-nuvem', 'robo', 'Infraestrutura de Processamento em Nuvem com GPUs Dedicadas', 'SERVICO_TERCEIRO', 'OUTROS', 350000),
  R(
    'robo-passagens',
    'robo',
    'Passagens Aéreas e Participação em Congressos Internacionais',
    'SERVICO_TERCEIRO',
    'PASSAGENS_AEREAS',
    250000
  ),

  R('genoma-sequenciamento', 'genoma', 'Sequenciamento e Bioinformática', 'SERVICO_TERCEIRO', 'ANALISES', 300000),
  R('genoma-bolsas', 'genoma', 'Bolsas de Iniciação Científica e Pós-Graduação', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 250000, {
    tipo: 'beneficiario',
  }),
  R('genoma-insumos', 'genoma', 'Reagentes e Kits de Extração de DNA', 'MATERIAL_CONSUMO', 'INSUMOS_LABORATORIAIS', 150000),
  R('genoma-equip', 'genoma', 'Ultrafreezer e Equipamentos de Coleta em Campo', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 50000),

  // NANOMAT: 520 mil de 540 mil — sobram 20 mil a alocar ("saldo a alocar")
  R('nanomat-equip', 'nanomat', 'Potenciostato e Equipamentos de Caracterização', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 200000),
  R('nanomat-bolsas', 'nanomat', 'Bolsas de Doutorado e Pós-Doutorado', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 180000, {
    tipo: 'beneficiario',
  }),
  R('nanomat-insumos', 'nanomat', 'Precursores de Grafeno e Reagentes', 'MATERIAL_CONSUMO', 'INSUMOS_LABORATORIAIS', 100000),
  R('nanomat-publicacoes', 'nanomat', 'Publicações e Taxas de Periódicos', 'SERVICO_TERCEIRO', 'OUTROS', 40000),

  R('smart-estacoes', 'smart', 'Estações Pluviométricas e Sensores Ambientais IoT', 'MATERIAL_PERMANENTE', 'EQUIPAMENTO', 500000),
  R('smart-bolsas', 'smart', 'Bolsas de Desenvolvedores e Cientistas de Dados', 'RECURSOS_HUMANOS', 'PAGAMENTO_BOLSAS', 350000, {
    tipo: 'beneficiario',
  }),
  R('smart-conectividade', 'smart', 'Conectividade LoRaWAN e Planos de Telemetria de Dados', 'SERVICO_TERCEIRO', 'COMUNICACAO', 250000, {
    conta: 'cta-bnb-smart',
  }),
]

const projetoPorChave = Object.fromEntries(PROJETOS.map((p) => [p.chave, p]))
export const rubricas = RUBRICAS.map((r) => {
  const p = projetoPorChave[r.projeto]
  return {
    id: `rub-${r.chave}`,
    projetoId: idProjeto(p),
    contaId: r.conta ?? null, // nulo = herda a conta do projeto
    nome: r.nome,
    categoria: r.categoria,
    naturezaDespesa: r.natureza,
    dataInicio: p.inicio,
    dataConclusao: p.fim,
    valorOrcado: r.valor,
    gastoAnterior: r.gastoAnterior ?? 0,
    observacao: r.obs ?? null,
    ativo: true,
  }
})

// ---------------------------------------------------------------------------------------------------------
// Etapas financeiras e fatias (rubrica por etapa)
// ---------------------------------------------------------------------------------------------------------
const idEtapaFin = (p, n) => `ef-${p.chave}-${n}`
const idFatia = (r, n) => `re-${r.chave}-${n}`

const etapasFinanceiroBase = PROJETOS.flatMap((p) =>
  p.etapas.map((e) => ({
    id: idEtapaFin(p, e.n),
    projetoId: idProjeto(p),
    numero: e.n,
    dataInicio: e.ini,
    dataFim: e.fim,
    valorDistribuido: e.valor,
    sobraRepassada: 0,
    saldoFinal: null,
    repasse: [],
    status: 'aberta',
    encerradaEm: null,
    encerradaPor: null,
  }))
)

const rubricasEtapaBase = RUBRICAS.flatMap((r) => {
  const p = projetoPorChave[r.projeto]
  const etapas = p.etapas.map((e) => ({ id: idEtapaFin(p, e.n), numero: e.n, valorDistribuido: e.valor }))
  return dividirPorEtapas(r.valor, etapas).map((f) => {
    const n = etapas.find((e) => e.id === f.etapaFinanceiroId).numero
    return {
      id: idFatia(r, n),
      rubricaId: `rub-${r.chave}`,
      etapaFinanceiroId: f.etapaFinanceiroId,
      valorBase: f.valorBase,
      sobraRecebida: 0,
      ajustadoManualmente: false,
    }
  })
})

// ---------------------------------------------------------------------------------------------------------
// Deduções: geradas por fatia, com ritmo de gasto por etapa (`exec`) e itens de produto ou beneficiário
// ---------------------------------------------------------------------------------------------------------
const BENEFICIARIOS = [
  ['Beneficiária A (Doutorado)', 0.4],
  ['Beneficiário B (Mestrado)', 0.3],
  ['Beneficiária C (Pós-doc)', 0.2],
  ['Beneficiário D (Apoio técnico)', 0.1],
]
const PRODUTOS = {
  EQUIPAMENTO: ['Equipamento principal (1 un.)', 'Kit de instalação e acessórios', 'Garantia estendida e frete'],
  ANALISES: ['Sequenciamento (lote)', 'Relatório técnico das análises', 'Controle de qualidade'],
  INSUMOS_LABORATORIAIS: ['Reagentes (lote)', 'Vidraria e consumíveis', 'Kits de teste rápido'],
  DIARIAS: ['Diárias de campo', 'Deslocamento terrestre', 'Hospedagem'],
  OUTROS: ['Serviço contratado', 'Taxas e emolumentos'],
  CONSUMIVEIS_EPI: ['Cabos e conectores', 'Equipamentos de proteção individual'],
  ALIMENTACAO_CAPACITACAO: ['Alimentação das oficinas', 'Estrutura (tendas e som)'],
  MATERIAIS_GRAFICOS: ['Impressão de cartilhas', 'Diagramação e arte final'],
  LOCACAO_VEICULAR: ['Locação de van (diárias)', 'Combustível e pedágios'],
  JURIDICO: ['Honorários de assessoria', 'Taxas de depósito de patente'],
  MANUTENCAO: ['Calibração de sensores', 'Manutenção preventiva'],
  COMBUSTIVEIS: ['Combustível das unidades móveis', 'Lubrificantes e filtros'],
  PASSAGENS_AEREAS: ['Passagens aéreas', 'Inscrição em congresso'],
  COMUNICACAO: ['Plano de telemetria', 'Gateways e licenças LoRaWAN'],
}

// "AAAA-MM" de cada mês entre duas datas, só até o "hoje" do mundo fictício.
function mesesDaEtapa(ini, fim) {
  const meses = []
  let [a, m] = ini.slice(0, 7).split('-').map(Number)
  const limite = (fim < HOJE ? fim : HOJE).slice(0, 7)
  for (;;) {
    const chave = `${a}-${pad(m)}`
    if (chave > limite) return meses
    meses.push(chave)
    m += 1
    if (m > 12) {
      m = 1
      a += 1
    }
  }
}

// Variação estável por rubrica/etapa, sem sorteio (0.85 a 1.15).
const variacao = (texto) => 0.85 + ([...texto].reduce((s, c) => s + c.charCodeAt(0), 0) % 31) / 100

const deducoesGeradas = []
let numeroDeducao = 0
for (const r of RUBRICAS) {
  const p = projetoPorChave[r.projeto]
  for (const e of p.etapas) {
    const fatia = rubricasEtapaBase.find((re) => re.id === idFatia(r, e.n))
    const meses = mesesDaEtapa(e.ini, e.fim)
    const ritmo = (e.exec ?? 0) * (r.fator ?? 1) * variacao(`${r.chave}${e.n}`)
    if (meses.length === 0 || ritmo <= 0) continue
    const alvo = arredondarCentavos(fatia.valorBase * Math.min(ritmo, 1.25))
    const quantidade = Math.max(1, Math.min(meses.length, r.tipo === 'beneficiario' ? meses.length : 4))
    const escolhidos = meses.slice(-quantidade)
    // parcelas iguais; a última leva a diferença de centavos
    const parcela = arredondarCentavos(alvo / escolhidos.length)
    escolhidos.forEach((mes, i) => {
      const valorParcela = i === escolhidos.length - 1 ? arredondarCentavos(alvo - parcela * (escolhidos.length - 1)) : parcela
      numeroDeducao += 1
      const aPagar = e.encerrada ? false : i === escolhidos.length - 1 && numeroDeducao % 3 === 0
      const dia = pad(8 + ((numeroDeducao * 5) % 20))
      let itens
      if (r.tipo === 'beneficiario') {
        itens = BENEFICIARIOS.map(([nome, peso]) => ({
          tipo: 'beneficiario',
          descricao: nome,
          valor: arredondarCentavos(valorParcela * peso),
        }))
      } else {
        const nomes = PRODUTOS[r.natureza] ?? PRODUTOS.OUTROS
        const usados = nomes.slice(0, 1 + (numeroDeducao % nomes.length))
        itens = usados.map((nome) => ({ tipo: 'produto', descricao: nome, valor: arredondarCentavos(valorParcela / usados.length) }))
      }
      // fecha a soma dos itens com o valor da parcela (diferença de centavos no último item)
      const somaItens = arredondarCentavos(itens.reduce((s, it) => s + it.valor, 0))
      itens[itens.length - 1].valor = arredondarCentavos(itens[itens.length - 1].valor + (valorParcela - somaItens))
      const documento =
        r.tipo === 'beneficiario'
          ? `FOLHA-${p.apelido}-${mes.slice(5)}/${mes.slice(2, 4)}`
          : `NF-${String(1000 + numeroDeducao)}-${r.chave.split('-')[1].toUpperCase()}`
      deducoesGeradas.push({
        id: `ded-${String(numeroDeducao).padStart(3, '0')}`,
        rubricaEtapaId: fatia.id,
        dataLancamento: `${mes}-${dia}`,
        competencia: mes,
        valor: valorParcela,
        situacaoFinanceira: aPagar ? 'A_PAGAR' : 'PAGO',
        situacaoEnvio: aPagar ? null : numeroDeducao % 4 === 0 ? 'A_RECEBER' : numeroDeducao % 4 === 1 ? 'RECEBIDO' : null,
        situacaoNotaFiscal: aPagar || r.tipo === 'beneficiario' ? null : numeroDeducao % 5 === 0 ? 'CARTA_CORRECAO_OK' : 'NOTA_FISCAL_OK',
        notaFiscal: documento,
        justificativa: null,
        observacao: `${r.nome} — competência ${mes}`,
        ativo: true,
        itens,
      })
    })
  }
}
export const deducoes = deducoesGeradas

// ---------------------------------------------------------------------------------------------------------
// Encerramento das etapas marcadas: grava o saldo, repassa para a etapa seguinte (rubrica por rubrica, ou
// igualmente entre as rubricas quando a etapa pede `igual`) e registra quem encerrou.
// ---------------------------------------------------------------------------------------------------------
const deduzidoDaFatia = (fatiaId) => deducoes.filter((d) => d.rubricaEtapaId === fatiaId).reduce((s, d) => s + d.valor, 0)
const etapasFinanceiro = etapasFinanceiroBase.map((e) => ({ ...e }))
const rubricasEtapa = rubricasEtapaBase.map((re) => ({ ...re }))

for (const p of PROJETOS) {
  for (const e of p.etapas) {
    if (!e.encerrada) continue
    const etapa = etapasFinanceiro.find((x) => x.id === idEtapaFin(p, e.n))
    const fatias = rubricasEtapa.filter((re) => re.etapaFinanceiroId === etapa.id)
    const saldos = fatias.map((re) => ({
      rubricaId: re.rubricaId,
      saldo: arredondarCentavos(re.valorBase + re.sobraRecebida - deduzidoDaFatia(re.id)),
    }))
    const total = arredondarCentavos(saldos.reduce((s, x) => s + x.saldo, 0))
    const seguinte = p.etapas.find((x) => x.n === e.n + 1)
    let repasse = []
    if (seguinte) {
      if (e.igual) {
        const parte = arredondarCentavos(total / saldos.length)
        repasse = saldos.map((x, i) => ({
          rubricaId: x.rubricaId,
          valor: i === saldos.length - 1 ? arredondarCentavos(total - parte * (saldos.length - 1)) : parte,
        }))
      } else {
        repasse = saldos.map((x) => ({ rubricaId: x.rubricaId, valor: x.saldo }))
      }
      for (const r of repasse) {
        const alvo = rubricasEtapa.find((re) => re.etapaFinanceiroId === idEtapaFin(p, seguinte.n) && re.rubricaId === r.rubricaId)
        alvo.sobraRecebida = arredondarCentavos(alvo.sobraRecebida + r.valor)
      }
    }
    Object.assign(etapa, {
      status: 'encerrada',
      sobraRepassada: seguinte ? total : 0,
      saldoFinal: total,
      repasse,
      encerradaEm: `${e.fim}T09:00:00`,
      encerradaPor: 'Coordenadora de Projetos',
    })
  }
}
export { etapasFinanceiro, rubricasEtapa }

// ---------------------------------------------------------------------------------------------------------
// Limiares: os 4 padrão do seed em cada projeto + limiares por rubrica, meta, etapa, produto e dedução
// ---------------------------------------------------------------------------------------------------------
const PADROES = [
  { sufixo: 'atencao', nome: 'Atenção Orçamentária (75%)', carater: 'FINANCEIRO', valor: 75, cor: '#D9A441' },
  { sufixo: 'critico', nome: 'Crítico Orçamentário (90%)', carater: 'FINANCEIRO', valor: 90, cor: '#E2735F' },
  { sufixo: 'aviso', nome: 'Aviso de Término (30 dias)', carater: 'CRONOGRAMA', valor: 30, cor: '#488399' },
  { sufixo: 'urgencia', nome: 'Urgência de Término (15 dias)', carater: 'CRONOGRAMA', valor: 15, cor: '#E2735F' },
]
const limiaresPadrao = PROJETOS.flatMap((p) =>
  PADROES.map((l) => ({
    id: `lim-${p.chave}-${l.sufixo}`,
    projetoId: idProjeto(p),
    nome: l.nome,
    valor: l.valor,
    carater: l.carater,
    escopo: 'PROJETO',
    escopoId: null,
    cor: l.cor,
    ativo: true,
  }))
)

// ---------------------------------------------------------------------------------------------------------
// Metas, etapas de cronograma e produtos (os títulos são os do seed)
// ---------------------------------------------------------------------------------------------------------
const M = (chave, projeto, numero, titulo, status, objetivo = null) => ({
  id: `meta-${chave}`,
  projetoId: `prj-${projeto}`,
  numero,
  titulo,
  objetivo,
  observacao: null,
  status,
})
export const metas = [
  M(
    'carcini-1',
    'carcini',
    1,
    'Diagnóstico Territorial e Mapeamento Sanitário dos Polos',
    'CONCLUIDA',
    'Mapear os polos aquícolas e o perfil sanitário dos viveiros.'
  ),
  M('carcini-2', 'carcini', 2, 'Instalação de Unidades Demonstrativas e Protocolos de Biosseguridade', 'EM_ANDAMENTO'),
  M('carcini-3', 'carcini', 3, 'Capacitação Técnica e Transferência de Tecnologia aos Produtores', 'A_INICIAR'),
  M('solar-1', 'solar', 1, 'Projeto Executivo e Homologação das Microrredes Fotovoltaicas', 'CONCLUIDA'),
  M('solar-2', 'solar', 2, 'Instalação Física e Comissionamento dos Inversores Inteligentes', 'EM_ANDAMENTO'),
  M('comun-1', 'comun', 1, 'Diagnóstico Participativo e Mapeamento dos Focos de Degradação', 'CONCLUIDA'),
  M('comun-2', 'comun', 2, 'Ciclos Formativos em Recuperação de Nascentes e Agroecologia', 'EM_ANDAMENTO'),
  M('biotec-1', 'biotec', 1, 'Construção e Validação dos Clones de Expressão Celular', 'CONCLUIDA'),
  M('biotec-2', 'biotec', 2, 'Otimização de Meios e Escalonamento em Biorreatores Piloto', 'EM_ANDAMENTO'),
  M('hidro-1', 'hidro', 1, 'Montagem da Planta Piloto de Dessalinização Solar', 'CONCLUIDA'),
  M('hidro-2', 'hidro', 2, 'Monitoramento da Qualidade da Água Tratada e Aproveitamento de Salmoura', 'EM_ANDAMENTO'),
  M('robo-1', 'robo', 1, 'Aquisição da Frota de Drones e Desenvolvimento dos Algoritmos de IA', 'CONCLUIDA'),
  M('robo-2', 'robo', 2, 'Validação em Voo Autônomo e Integração com Pulverização Localizada', 'EM_ANDAMENTO'),
  M('smart-1', 'smart', 1, 'Desenho da Arquitetura IoT e Distribuição dos Nós Sensores', 'CONCLUIDA'),
  M('smart-2', 'smart', 2, 'Treinamento do Modelo Preditivo de Inundações e App de Alertas', 'EM_ANDAMENTO'),
  M('genoma-1', 'genoma', 1, 'Coleta e Catalogação de Espécies Nativas', 'A_INICIAR'),
  M('nanomat-1', 'nanomat', 1, 'Síntese e Caracterização dos Eletrodos de Grafeno', 'CONCLUIDA'),
]

const E = (chave, meta, numero, titulo, status, resp, ini, fim, extra = {}) => ({
  id: `etp-${chave}`,
  metaId: `meta-${meta}`,
  numero,
  titulo,
  responsavel: resp,
  responsaveisIds: [idResponsavel(resp)],
  dataInicioPrevista: ini,
  dataFimPrevista: fim,
  dataInicioReal: status === 'A_INICIAR' ? null : ini,
  dataFimReal: status === 'CONCLUIDA' ? fim : null,
  status,
  descricao: null,
  acoes: null,
  justificativaAtraso: null,
  ...extra,
})
export const etapas = [
  E(
    'carcini-1',
    'carcini-1',
    1,
    'Levantamento Cartográfico e Cadastro dos Produtores',
    'CONCLUIDA',
    'Dr. Roberto Cavalcanti',
    '2026-01-10',
    '2026-03-31'
  ),
  E(
    'carcini-2',
    'carcini-1',
    2,
    'Coleta e Análise Microbiológica da Água dos Polos',
    'CONCLUIDA',
    'Dra. Juliana Vasconcelos',
    '2026-02-15',
    '2026-05-30',
    { justificativaAtraso: 'Chuvas atrasaram a última coleta em duas semanas.' }
  ),
  E(
    'carcini-3',
    'carcini-2',
    1,
    'Montagem da Rede Elétrica e Instalação dos Aeradores',
    'CONCLUIDA',
    'Eng. Marcelo Cavalcanti',
    '2026-03-01',
    '2026-08-31'
  ),
  E(
    'carcini-4',
    'carcini-2',
    2,
    'Povoamento de Pós-Larvas e Protocolo de Alimentação',
    'EM_ANDAMENTO',
    'Dr. Roberto Cavalcanti',
    '2026-08-01',
    '2026-11-20'
  ),
  E(
    'carcini-5',
    'carcini-3',
    1,
    'Elaboração dos Módulos Didáticos e Apostilas de Boas Práticas',
    'A_INICIAR',
    'Mariana Prado',
    '2026-12-01',
    '2027-04-30'
  ),
  E(
    'solar-1',
    'solar-1',
    1,
    'Simulação de Fluxo de Carga e Dimensionamento das Microrredes',
    'CONCLUIDA',
    'Dra. Juliana Vasconcelos',
    '2026-03-01',
    '2026-06-15'
  ),
  E(
    'solar-2',
    'solar-2',
    1,
    'Instalação das Estruturas de Fixação e Conexão dos Módulos',
    'EM_ANDAMENTO',
    'Eng. Marcelo Cavalcanti',
    '2026-09-01',
    '2026-11-30'
  ),
  E(
    'comun-1',
    'comun-1',
    1,
    'Reuniões de Articulação com Líderes Comunitários',
    'CONCLUIDA',
    'Prof. Marcos Antônio Ferreira',
    '2026-05-05',
    '2026-07-31'
  ),
  E(
    'comun-2',
    'comun-2',
    1,
    'Mutirões Práticos de Plantio e Proteção de Nascentes',
    'EM_ANDAMENTO',
    'Prof. Marcos Antônio Ferreira',
    '2026-08-10',
    '2026-12-15'
  ),
  E(
    'biotec-1',
    'biotec-1',
    1,
    'Clonagem Molecular e Triagem por Western Blot',
    'CONCLUIDA',
    'Dra. Camila Torres',
    '2026-02-10',
    '2026-07-15'
  ),
  E(
    'biotec-2',
    'biotec-2',
    1,
    'Bateladas Alimentadas e Purificação por Cromatografia de Afinidade',
    'EM_ANDAMENTO',
    'Dra. Camila Torres',
    '2026-08-01',
    '2027-01-15'
  ),
  E(
    'hidro-1',
    'hidro-1',
    1,
    'Montagem Mecânica do Skid e Pré-Tratamento por Filtros de Areia',
    'CONCLUIDA',
    'Eng. Marcelo Cavalcanti',
    '2026-04-10',
    '2026-08-30'
  ),
  E(
    'hidro-2',
    'hidro-2',
    1,
    'Ensaios de Concentração e Secagem Solar da Salmoura',
    'EM_ANDAMENTO',
    'Eng. Marcelo Cavalcanti',
    '2026-09-01',
    '2027-02-28'
  ),
  E(
    'robo-1',
    'robo-1',
    1,
    'Coleta de Datasets Aéreos e Anotação de Doenças Foliares',
    'CONCLUIDA',
    'Prof. Marcos Antônio Ferreira',
    '2026-01-20',
    '2026-06-30'
  ),
  E(
    'robo-2',
    'robo-2',
    1,
    'Embarque de Redes Neurais em Módulos Edge Computing nos Drones',
    'EM_ANDAMENTO',
    'Prof. Marcos Antônio Ferreira',
    '2026-07-01',
    '2026-11-30'
  ),
  E(
    'smart-1',
    'smart-1',
    1,
    'Instalação dos Gateways LoRaWAN e Testes de Alcance de Sinal',
    'CONCLUIDA',
    'Eng. Marcelo Cavalcanti',
    '2026-03-10',
    '2026-07-31'
  ),
  E(
    'smart-2',
    'smart-2',
    1,
    'Desenvolvimento do Dashboard Web e Painel da Defesa Civil',
    'EM_ANDAMENTO',
    'Eng. Marcelo Cavalcanti',
    '2026-08-15',
    '2026-12-20'
  ),
]

const PR = (chave, projeto, meta, etapa, titulo, status, ini, entrega, entregaReal = null) => ({
  id: `prod-${chave}`,
  projetoId: `prj-${projeto}`,
  metaId: meta ? `meta-${meta}` : null,
  etapaId: etapa ? `etp-${etapa}` : null,
  titulo,
  status,
  dataInicioPrevista: ini,
  dataEntregaPrevista: entrega,
  dataInicioReal: status === 'PLANEJADO' ? null : ini,
  dataEntregaReal: entregaReal,
  linkPasta: status === 'ENTREGUE' ? `https://drive.google.com/drive/folders/${chave}` : null,
  ativo: true,
})
export const produtos = [
  PR(
    'carcini-mapa',
    'carcini',
    'carcini-1',
    'carcini-1',
    'Mapa Sanitário dos Polos Aquícolas',
    'ENTREGUE',
    '2026-01-10',
    '2026-04-15',
    '2026-04-10'
  ),
  PR(
    'carcini-laudos',
    'carcini',
    'carcini-1',
    'carcini-2',
    'Laudos Microbiológicos da Água',
    'ENTREGUE',
    '2026-02-15',
    '2026-06-10',
    '2026-06-20'
  ),
  PR(
    'carcini-protocolo',
    'carcini',
    'carcini-2',
    'carcini-4',
    'Protocolo de Biosseguridade das Unidades Demonstrativas',
    'EM_ANDAMENTO',
    '2026-08-01',
    '2026-10-28'
  ),
  PR(
    'carcini-apostila',
    'carcini',
    'carcini-3',
    'carcini-5',
    'Apostila de Boas Práticas para Produtores',
    'PLANEJADO',
    '2026-12-01',
    '2027-05-15'
  ),
  PR('solar-projeto', 'solar', 'solar-1', 'solar-1', 'Projeto Executivo Homologado', 'ENTREGUE', '2026-03-01', '2026-06-30', '2026-06-25'),
  PR(
    'solar-comissionamento',
    'solar',
    'solar-2',
    'solar-2',
    'Relatório de Comissionamento dos Inversores',
    'EM_ANDAMENTO',
    '2026-09-01',
    '2026-11-30'
  ),
  PR(
    'comun-diagnostico',
    'comun',
    'comun-1',
    'comun-1',
    'Relatório do Diagnóstico Participativo',
    'ENTREGUE',
    '2026-05-05',
    '2026-08-15',
    '2026-08-12'
  ),
  PR('comun-cartilha', 'comun', 'comun-2', 'comun-2', 'Cartilha de Recuperação de Nascentes', 'EM_ANDAMENTO', '2026-08-10', '2026-10-05'),
  PR(
    'biotec-clones',
    'biotec',
    'biotec-1',
    'biotec-1',
    'Banco de Clones de Expressão Validados',
    'ENTREGUE',
    '2026-02-10',
    '2026-07-31',
    '2026-07-28'
  ),
  PR('biotec-lote', 'biotec', 'biotec-2', 'biotec-2', 'Lote Piloto de Anticorpo Monoclonal', 'EM_ANDAMENTO', '2026-08-01', '2027-01-31'),
  PR(
    'hidro-planta',
    'hidro',
    'hidro-1',
    'hidro-1',
    'Planta Piloto de Dessalinização Operacional',
    'ENTREGUE',
    '2026-04-10',
    '2026-09-15',
    '2026-09-12'
  ),
  PR(
    'robo-dataset',
    'robo',
    'robo-1',
    'robo-1',
    'Dataset Anotado de Doenças Foliares',
    'ENTREGUE',
    '2026-01-20',
    '2026-07-15',
    '2026-07-10'
  ),
  PR('robo-modelo', 'robo', 'robo-2', 'robo-2', 'Modelo Embarcado de Detecção Fitossanitária', 'EM_ANDAMENTO', '2026-07-01', '2026-11-30'),
  PR('smart-gateways', 'smart', 'smart-1', 'smart-1', 'Rede LoRaWAN Operacional', 'ENTREGUE', '2026-03-10', '2026-08-15', '2026-08-14'),
  PR('smart-dashboard', 'smart', 'smart-2', 'smart-2', 'Dashboard da Defesa Civil', 'EM_ANDAMENTO', '2026-08-15', '2026-12-20'),
  PR('genoma-catalogo', 'genoma', 'genoma-1', null, 'Catálogo Genético de Espécies da Caatinga', 'PLANEJADO', '2026-11-01', '2027-10-31'),
]

// Limiares específicos (rubrica, meta, etapa, produto, dedução), além dos padrão de cada projeto
const lim = (id, projeto, nome, valor, carater, escopo, escopoId, cor) => ({
  id: `lim-${id}`,
  projetoId: `prj-${projeto}`,
  nome,
  valor,
  carater,
  escopo,
  escopoId,
  cor,
  ativo: true,
})
const limiaresEspecificos = [
  lim(
    'carcini-aeradores',
    'carcini',
    'Aeradores: metade do orçamento (50%)',
    50,
    'FINANCEIRO',
    'RUBRICA',
    'rub-carcini-aeradores',
    '#8366C9'
  ),
  lim('solar-paineis', 'solar', 'Painéis: 85% do orçamento', 85, 'FINANCEIRO', 'RUBRICA', 'rub-solar-paineis', '#E2735F'),
  lim('biotec-meios', 'biotec', 'Meios de cultura em atenção (70%)', 70, 'FINANCEIRO', 'RUBRICA', 'rub-biotec-meios', '#D9A441'),
  lim('robo-vants', 'robo', 'VANTs: 85% do orçamento', 85, 'FINANCEIRO', 'RUBRICA', 'rub-robo-vants', '#4F7FBF'),
  lim('carcini-meta2', 'carcini', 'Meta 2 em risco de atraso (45 dias)', 45, 'CRONOGRAMA', 'META', 'meta-carcini-2', '#7ED957'),
  lim('carcini-etapa4', 'carcini', 'Povoamento: 40 dias para o fim', 40, 'CRONOGRAMA', 'ETAPA', 'etp-carcini-4', '#C45B8A'),
  lim('solar-etapa2', 'solar', 'Instalação das estruturas: 50 dias', 50, 'CRONOGRAMA', 'ETAPA', 'etp-solar-2', '#488399'),
  lim('comun-cartilha', 'comun', 'Cartilha: entrega em 10 dias', 10, 'CRONOGRAMA', 'PRODUTO', 'prod-comun-cartilha', '#E2735F'),
  lim(
    'carcini-protocolo',
    'carcini',
    'Protocolo de biosseguridade: 15 dias',
    15,
    'CRONOGRAMA',
    'PRODUTO',
    'prod-carcini-protocolo',
    '#D9A441'
  ),
  lim('biotec-lote', 'biotec', 'Lote piloto: 60 dias', 60, 'CRONOGRAMA', 'PRODUTO', 'prod-biotec-lote', '#9ABAC6'),
]
export const limiares = [...limiaresPadrao, ...limiaresEspecificos]

// ---------------------------------------------------------------------------------------------------------
// Notificações: o que o sistema já entregou (ultimoEnvio) dos limiares atingidos, mais algumas ainda não
// disparadas. Poucas pendentes (viram o alerta ao entrar no app) e várias resolvidas (histórico do sino).
// ---------------------------------------------------------------------------------------------------------
const N = (n, limiar, dias, envio, resolvidoEm = null) => ({
  id: `notif-${String(n).padStart(2, '0')}`,
  limiarId: `lim-${limiar}`,
  intervaloNotificacao: dias,
  ultimoEnvio: envio,
  resolvido: resolvidoEm != null,
  resolvidoEm,
})
export const notificacoes = [
  // pendentes entregues (4): viram o alerta ao entrar no app
  N(1, 'solar-paineis', 7, '2026-10-12T08:00:00'),
  N(2, 'carcini-etapa4', 3, '2026-10-13T08:00:00'),
  N(3, 'comun-cartilha', 3, '2026-10-14T08:00:00'),
  N(4, 'carcini-protocolo', 5, '2026-10-14T09:30:00'),
  // histórico (resolvidas): enchem o sino para testar o "Ver mais"
  N(5, 'solar-atencao', 7, '2026-09-28T08:00:00', '2026-10-05T10:00:00'),
  N(6, 'comun-atencao', 7, '2026-10-01T08:00:00', '2026-10-09T10:00:00'),
  N(7, 'nanomat-atencao', 7, '2025-09-10T08:00:00', '2025-10-05T10:00:00'),
  N(8, 'nanomat-critico', 7, '2025-12-05T08:00:00', '2026-01-10T10:00:00'),
  N(9, 'nanomat-aviso', 14, '2026-03-01T08:00:00', '2026-03-31T10:00:00'),
  N(10, 'nanomat-urgencia', 7, '2026-03-17T08:00:00', '2026-03-31T10:00:00'),
  N(11, 'carcini-aeradores', 7, '2026-09-08T08:00:00', '2026-09-22T10:00:00'),
  N(12, 'solar-etapa2', 5, '2026-10-01T08:00:00', '2026-10-08T10:00:00'),
  // configuradas, mas o limiar ainda não foi atingido
  N(13, 'robo-vants', 7, null),
  N(14, 'smart-critico', 7, null),
]

// Cadastro global de responsáveis (tabela `responsaveis` do backend): quem coordena um projeto ou responde por uma etapa.
// O e-mail é opcional: na base de demonstração ficam sem.
export const responsaveis = [...NOMES_RESPONSAVEIS].map(([nome, id]) => ({ id, nome, email: null, ativo: true }))

// Validade do token JWT (singleton `configuracoes_sistema` do backend) e tema de cada usuário (`/usuarios/me/preferencias`).
export const configuracaoSistema = [{ tokenValidadeHoras: 9, atualizadoEm: '2026-09-01T10:00:00' }]
export const preferencias = []

// ---------------------------------------------------------------------------------------------------------
// Trilha de auditoria (GET /logs; página "Histórico de atividades")
// ---------------------------------------------------------------------------------------------------------
// Mesmo formato de `logs_auditoria` no backend: `usuarioNome` guardado junto (não muda se o usuário for renomeado),
// `usuarioId` nulo nas ações do sistema, `entidade` com o nome do módulo (ou "sistema"/"NOTIFICACAO"). Dois tipos de
// descrição, como lá: as fixas do serviço ("Acessou o sistema") e as montadas pelo decorator `registrar_log`
// ("<acao> <entidade>: <nome>"), que hoje saem como "Acaoauditoria.criou projetos: SMART-BNB".
const nomeDe = (id) => usuarios.find((u) => u.id === id)?.nome ?? null
const L = (n, ocorridoEm, usuarioId, acao, entidade, descricao, entidadeId = null) => ({
  id: `log-${pad(n)}`,
  ocorridoEm,
  usuarioId,
  usuarioNome: nomeDe(usuarioId),
  acao,
  entidade,
  entidadeId,
  descricao,
  ipOrigem: usuarioId ? '10.0.0.15' : null,
})
const auto = (acao, entidade, nome) => `Acaoauditoria.${acao.toLowerCase()} ${entidade}: ${nome}`
export const logs = [
  L(1, '2026-09-21T08:12:04-03:00', 'u-admin', 'CRIOU', 'usuarios', auto('CRIOU', 'usuarios', 'Lucas Albuquerque'), 'u-lucas'),
  L(2, '2026-09-21T09:40:31-03:00', 'u-gestora', 'CRIOU', 'projetos', auto('CRIOU', 'projetos', 'SMART-BNB'), 'prj-smart'),
  L(3, '2026-09-23T14:05:12-03:00', 'u-lucas', 'CRIOU', 'rubricas', auto('CRIOU', 'rubricas', 'Sensores e estações IoT')),
  L(4, '2026-09-24T10:22:48-03:00', 'u-roberto', 'EDITOU', 'projetos', auto('EDITOU', 'projetos', 'GENOMA-CNPQ'), 'prj-genoma'),
  L(5, '2026-09-28T16:31:09-03:00', 'u-mariana', 'ENTROU', 'sistema', 'Acessou o sistema'),
  L(6, '2026-09-29T11:03:27-03:00', 'u-juliana', 'EDITOU', 'metas', auto('EDITOU', 'metas', 'Cultivo de nanomateriais')),
  L(7, '2026-10-01T13:47:33-03:00', 'u-marcos', 'CRIOU', 'etapas', auto('CRIOU', 'etapas', 'Integração dos drones')),
  L(8, '2026-10-02T15:20:18-03:00', 'u-lucas', 'INATIVOU', 'produtos', auto('INATIVOU', 'produtos', 'Protótipo de estação meteorológica')),
  L(9, '2026-10-02T17:55:02-03:00', 'u-admin', 'INATIVOU', 'usuarios', auto('INATIVOU', 'usuarios', 'Lucas Albuquerque'), 'u-lucas'),
  L(10, '2026-10-05T08:30:41-03:00', 'u-gestora', 'CRIOU', 'deducoes', auto('CRIOU', 'deducoes', 'Diárias de campo')),
  L(11, '2026-10-05T10:12:09-03:00', 'u-gestora', 'EDITOU', 'deducoes', auto('EDITOU', 'deducoes', 'Diárias de campo')),
  L(12, '2026-10-06T14:44:55-03:00', 'u-camila', 'EDITOU', 'projetos', auto('EDITOU', 'projetos', 'BIOTEC-FACEPE'), 'prj-biotec'),
  L(13, '2026-10-07T09:02:13-03:00', 'u-marcelo', 'CRIOU', 'produtos', auto('CRIOU', 'produtos', 'Relatório de qualidade da água')),
  L(14, '2026-10-08T11:27:20-03:00', 'u-gestora', 'EDITOU', 'financiadores', 'Atualizou logotipo do financiador', 'fin-facepe'),
  L(15, '2026-10-09T13:09:44-03:00', 'u-mariana', 'ENTROU', 'sistema', 'Acessou o sistema'),
  L(16, '2026-10-12T08:48:07-03:00', 'u-admin', 'CRIOU', 'financiadores', auto('CRIOU', 'financiadores', 'FACEPE'), 'fin-facepe'),
  L(17, '2026-10-12T10:35:29-03:00', 'u-gestora', 'INATIVOU', 'metas', auto('INATIVOU', 'metas', 'Monitoramento de qualidade')),
  L(18, '2026-10-13T08:00:03-03:00', null, 'DISPARAR_ALERTA', 'NOTIFICACAO', 'Alerta disparado: Painéis: 85% do orçamento'),
  L(19, '2026-10-14T09:33:42-03:00', 'u-auditor', 'ENTROU', 'sistema', 'Acessou o sistema'),
  L(20, '2026-10-14T14:12:51-03:00', 'u-marcos', 'EDITOU', 'rubricas', auto('EDITOU', 'rubricas', 'Drones e baterias')),
  L(21, '2026-10-15T08:05:23-03:00', 'u-gestora', 'ENTROU', 'sistema', 'Acessou o sistema'),
  L(22, '2026-10-15T08:22:37-03:00', 'u-gestora', 'EDITOU', 'etapasFinanceiro', 'Encerrou etapa financeira'),
  L(23, '2026-10-15T11:46:10-03:00', 'u-camila', 'CRIOU', 'deducoes', auto('CRIOU', 'deducoes', 'Reagentes')),
  L(24, '2026-10-15T16:59:48-03:00', 'u-marcelo', 'EDITOU', 'produtos', auto('EDITOU', 'produtos', 'Planta piloto de dessalinização')),
]
