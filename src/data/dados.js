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

export const gantt = { hoje: null, linhas: [] }

export const cronogramaProjeto = []
