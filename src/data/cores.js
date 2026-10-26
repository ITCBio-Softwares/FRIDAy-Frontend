// Cores de apresentação (status, módulos, paletas de gráfico). Nenhum registro do sistema mora aqui.

export const corPorcentagem = (n) => (n >= 90 ? 'var(--color-critical)' : n >= 75 ? 'var(--color-warn)' : 'var(--color-ok)')

// Cor por instituição, para dar uma pista visual rápida nos cartões de projeto.
export const corInstituicao = { ITCBIO: 'var(--color-accent-blue)', UFPE: 'var(--color-accent-violet)' }
export const corInstituicaoSoft = { ITCBIO: 'var(--color-accent-blue-soft)', UFPE: 'var(--color-accent-violet-soft)' }

// Cor por módulo do menu/tela inicial — mesmo "name" usado em components/Icon.jsx.
// 'cronograma' é SVG (só os PNG servem de máscara): quem for colorir precisa tratar à parte.
export const coresModulo = {
  dashboard: { cor: 'var(--color-accent)', fundo: 'var(--color-accent-soft)' },
  usuarios: { cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
  financiadores: { cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  contas: { cor: 'var(--color-ok)', fundo: 'var(--color-ok-soft)' },
  projetos: { cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  produtos: { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
  filtro: { cor: 'var(--color-accent-rose)', fundo: 'var(--color-accent-rose-soft)' },
  cronograma: { cor: 'var(--color-highlight)', fundo: 'var(--color-highlight-soft)' },
  responsaveis: { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
}

// Rotação de cores "neutras" (sem significado fixo), para dar variedade a listas de cartões
// onde cada item não tem uma cor própria no domínio (ex.: financiadores).
const rotacaoCores = [
  { cor: 'var(--color-accent)', fundo: 'var(--color-accent-soft)' },
  { cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
  { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
  { cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  { cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  { cor: 'var(--color-highlight)', fundo: 'var(--color-highlight-soft)' },
]

// Cor de um item (financiador ou projeto) pela posição dele numa lista completa (sem busca nem página), pra
// ser sempre a mesma em toda tela que mostrar algo ligado àquele item (ex.: financiador na tela de
// Financiadores e nos cartões de Contas; projeto em Projetos e na Consulta Financeira). `null` se o id não
// estiver na lista.
export function corPorPosicao(lista, id) {
  const posicao = (lista ?? []).findIndex((item) => item.id === id)
  return posicao < 0 ? null : rotacaoCores[posicao % rotacaoCores.length]
}

export const corStatusProduto = {
  PLANEJADO: 'var(--color-muted-2)',
  EM_ANDAMENTO: 'var(--color-warn)',
  CONCLUIDO: 'var(--color-ok)',
  ENTREGUE: 'var(--color-accent)',
  CANCELADO: 'var(--color-critical)',
}

// Semáforo da rubrica (o backend ainda não o calcula: BACK-04).
export const corSemaforo = { OK: 'var(--color-ok)', ATENÇÃO: 'var(--color-warn)', CRÍTICO: 'var(--color-critical)' }

// Status de meta e etapa (A_INICIAR, EM_ANDAMENTO, CONCLUIDA), mesmas cores do status de produto.
export const corStatusMetaOuEtapa = {
  A_INICIAR: 'var(--color-muted-2)',
  EM_ANDAMENTO: 'var(--color-warn)',
  CONCLUIDA: 'var(--color-ok)',
}

// Paleta do gráfico "Natureza das Rubricas de cada Projeto" (11 cores escolhidas, 13/10/2026) — em
// hexadecimal: o recharts desenha em SVG puro e nem todo navegador resolve var(--...) num atributo fill de
// biblioteca externa.
const PALETA = ['#AACC96', '#25533F', '#F4BEAE', '#52A5CE', '#FF7BAC', '#876029', '#6D1F42', '#D3B6D3', '#EFCE7B', '#B8CEE8', '#EF6F3C']

// Uma cor pra cada um dos `quantidade` itens (na ordem deles), repetindo as cores da paleta quando há mais
// itens do que cores (há 21 naturezas de despesa pra 11 cores — ver GraficoNaturezaRubricas.jsx): a cada
// item, escolhe a cor MENOS usada até ali (nunca a mesma da posição anterior, pra repetições nunca ficarem
// lado a lado). Monte o array uma vez, pela quantidade fixa de itens, e indexe pela posição fixa de cada um
// nela — assim a cor de um item não muda se outros desaparecerem de um recorte filtrado.
export function distribuirCores(quantidade, paleta = PALETA) {
  const usos = new Array(paleta.length).fill(0)
  const cores = []
  let anterior = -1
  for (let i = 0; i < quantidade; i++) {
    const porUso = paleta.map((_, indice) => indice).sort((a, b) => usos[a] - usos[b])
    const escolhida = porUso.find((indice) => indice !== anterior) ?? porUso[0]
    cores.push(paleta[escolhida])
    usos[escolhida]++
    anterior = escolhida
  }
  return cores
}
