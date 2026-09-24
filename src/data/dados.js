export const corPorcentagem = (n) =>
  n >= 90 ? 'var(--color-critical)' : n >= 75 ? 'var(--color-warn)' : 'var(--color-ok)'

export const corPrioridade = {
  Desejável: 'var(--color-info)',
  Baixa: 'var(--color-ok)',
  Média: 'var(--color-warn)',
  Alta: '#e07b00',
  Altíssima: 'var(--color-critical)',
}

export const financiadores = []

export const projetos = []

export const rubricas = []

export const alertas = []

export const usuarios = []

export const produtos = []

// [{ id, name, start: '2026-01-01', end: '2026-01-31', progress: 0, dependencies: '' }]
// — alimenta o Gantt de Cronograma (biblioteca frappe-gantt); start/end aceitam string 'AAAA-MM-DD' ou Date
export const gantt = []

export const cronogramaProjeto = []

// [{ nome: 'BNB', valor: 1000000 }] — alimenta o donut "Orçamento por financiador" no Dashboard
export const distribuicaoFinanciadores = []

// [{ trimestre: '1º tri', orcado: 0, executado: 0 }] — alimenta o gráfico de barras do Dashboard
export const execucaoTrimestral = []

// [{ competencia: '2026-01', orcado: 0, executado: 0 }] — alimenta a linha "Evolução Financeira" do Dashboard
export const evolucaoFinanceira = []
