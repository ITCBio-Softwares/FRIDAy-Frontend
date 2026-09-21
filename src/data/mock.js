export const corPorcentagem = (n) =>
  n >= 90 ? 'var(--color-critical)' : n >= 75 ? 'var(--color-warn)' : 'var(--color-ok)'

export const corStatus = {
  Planejado: 'var(--color-muted-2)',
  'Em andamento': 'var(--color-warn)',
  'Sob análise': 'var(--color-info)',
  Concluído: 'var(--color-ok)',
  Concluída: 'var(--color-ok)',
  Entregue: 'var(--color-accent)',
  Cancelado: 'var(--color-critical)',
}

export const financiadores = [
  { nome: 'Financiador-01', sigla: 'FIN-01' },
  { nome: 'Financiador-02', sigla: 'FIN-02' },
  { nome: 'Financiador-03', sigla: 'FIN-03' },
  { nome: 'Financiador-04', sigla: 'FIN-04' },
  { nome: 'Financiador-05', sigla: 'FIN-05' },
]

export const projetos = [
  { id: 'PROJ-01', financiador: 'Financiador-01', inicio: '05/01/2026', fim: '18/12/2026', responsavel: 'Maria Andrade', status: 'Em andamento', escopo: 'UFPE', consumo: 62 },
  { id: 'PROJ-02', financiador: 'Financiador-02', inicio: '02/03/2026', fim: '26/02/2027', responsavel: 'João Beltrão', status: 'Em andamento', escopo: 'INTERNO ITCBIO', consumo: 78 },
  { id: 'PROJ-03', financiador: 'Financiador-03', inicio: '11/08/2025', fim: '30/09/2026', responsavel: 'Ana Ribeiro', status: 'Sob análise', escopo: 'UFPE', consumo: 41 },
  { id: 'PROJ-04', financiador: 'Financiador-05', inicio: '01/06/2026', fim: '28/05/2027', responsavel: 'Carlos Menezes', status: 'Planejado', escopo: 'INTERNO ITCBIO', consumo: 12 },
  { id: 'PROJ-05', financiador: 'Financiador-04', inicio: '17/02/2025', fim: '16/02/2026', responsavel: 'Renata Lima', status: 'Concluído', escopo: 'UFPE', consumo: 97 },
  { id: 'PROJ-06', financiador: 'Financiador-02', inicio: '20/04/2026', fim: '19/04/2027', responsavel: 'Pedro Sales', status: 'Em andamento', escopo: 'INTERNO ITCBIO', consumo: 55 },
]

export const rubricas = [
  { nome: 'Rubrica 1', status: 'OK' },
  { nome: 'Rubrica 2', status: 'ATENÇÃO' },
  { nome: 'Rubrica 3', status: 'OK' },
  { nome: 'Rubrica 4', status: 'CRÍTICO' },
]

export const alertas = [
  { id: 'a1', grupo: 'orcamento', titulo: 'Rubrica 2 — PROJ-03', contexto: 'Consumo dentro do previsto para a competência.', pct: 27 },
  { id: 'a2', grupo: 'orcamento', titulo: 'Rubrica 1 — PROJ-01', contexto: 'Atingiu o limiar de atenção definido no projeto.', pct: 78 },
  { id: 'a3', grupo: 'orcamento', titulo: 'Rubrica 4 — PROJ-02', contexto: 'Consumo crítico. Revisar plano de desembolso.', pct: 96 },
  { id: 'a4', grupo: 'cronograma', titulo: 'Etapa 2.1 — PROJ-02', contexto: 'Execução em dia conforme plano de trabalho.', pct: 27 },
  { id: 'a5', grupo: 'cronograma', titulo: 'Etapa 1.2 — PROJ-01', contexto: 'Prazo previsto vence nesta competência.', pct: 78 },
  { id: 'a6', grupo: 'cronograma', titulo: 'Produto 02 — PROJ-01', contexto: 'Entrega em atraso sem justificativa registrada.', pct: 96 },
]

export const usuarios = [
  { nome: 'Usuário 01', email: 'usuario01@email.com', status: 'Ativo' },
  { nome: 'Usuário 02', email: 'usuario02@email.com', status: 'Ativo' },
  { nome: 'Usuário 03', email: 'usuario03@email.com', status: 'Inativo' },
  { nome: 'Usuário 04', email: 'usuario04@email.com', status: 'Ativo' },
  { nome: 'Usuário 05', email: 'usuario05@email.com', status: 'Inativo' },
]

export const produtos = [
  { nome: 'Produto 01', projeto: 'PROJ-01', prioridade: 'Alta' },
  { nome: 'Produto 02', projeto: 'PROJ-01', prioridade: 'Média' },
  { nome: 'Produto 03', projeto: 'PROJ-05', prioridade: 'Desejável' },
  { nome: 'Produto 04', projeto: 'PROJ-02', prioridade: 'Baixa' },
  { nome: 'Produto 05', projeto: 'PROJ-04', prioridade: 'Alta' },
  { nome: 'Produto 06', projeto: 'PROJ-01', prioridade: 'Altíssima' },
]

export const corPrioridade = {
  Desejável: 'var(--color-info)',
  Baixa: 'var(--color-ok)',
  Média: 'var(--color-warn)',
  Alta: '#e07b00',
  Altíssima: 'var(--color-critical)',
}

export const gantt = {
  hoje: '58%',
  linhas: [
    { rotulo: 'Meta 01', tipo: 'meta', planL: 2, planW: 58 },
    { rotulo: 'Etapa 1.1', tipo: 'etapa', planL: 2, planW: 24, realL: 2, realW: 23 },
    { rotulo: 'Etapa 1.2', tipo: 'etapa', planL: 23, planW: 46, realL: 23, realW: 45, atrasoL: 68, atrasoW: 5 },
    { rotulo: 'Meta 02', tipo: 'meta', planL: 36, planW: 62 },
    { rotulo: 'Etapa 2.1', tipo: 'etapa', planL: 36, planW: 34, realL: 36, realW: 30 },
    { rotulo: 'Etapa 2.2', tipo: 'etapa', planL: 70, planW: 28, realL: 70, realW: 6 },
  ],
}

export const cronogramaProjeto = [
  { id: 'm1', nivel: 0, rotulo: 'Meta 01', tipo: 'meta' },
  { id: 'm1e1', nivel: 1, rotulo: 'Etapa 01', tipo: 'etapa' },
  { id: 'm1e1p1', nivel: 2, rotulo: 'Produto 02', tipo: 'produto' },
  { id: 'm1e2', nivel: 1, rotulo: 'Etapa 02', tipo: 'etapa' },
  { id: 'm2', nivel: 0, rotulo: 'Meta 02', tipo: 'meta' },
  { id: 'm2e1', nivel: 1, rotulo: 'Etapa 01', tipo: 'etapa' },
]
