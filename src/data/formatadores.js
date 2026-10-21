// Formatadores, rótulos e cores de apresentação. Nenhum registro do sistema mora aqui: os dados vêm da API
// (src/api/servicos.js) através dos hooks de src/hooks/useDados.js.

export const corPorcentagem = (n) =>
  n >= 90 ? 'var(--color-critical)' : n >= 75 ? 'var(--color-warn)' : 'var(--color-ok)'

const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const MOEDA_COMPACTA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })

// A API devolve valores Decimal como texto ("1500000.00"); Number() cobre número e texto.
export const formatarMoeda = (valor) => MOEDA.format(Number(valor))

// Eixos de gráfico: 1200000 -> "R$ 1,2 mi" (o número inteiro estoura o espaço do eixo).
export const formatarMoedaCompacta = (valor) => MOEDA_COMPACTA.format(Number(valor))

// '2026-03-01' -> '01/03/2026' (sem passar por Date, para não deslocar o dia por fuso horário).
// O src/api/client.js já converte as datas da API (DD/MM/AAAA) para AAAA-MM-DD.
export const formatarData = (iso) => {
  if (!iso) return '—'
  const [ano, mes, dia] = String(iso).slice(0, 10).split('-')
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : String(iso)
}

// Data de hoje em AAAA-MM-DD no fuso horário local — NÃO usar new Date().toISOString(), que é em UTC e
// troca de dia 3h antes do horário de Recife: depois das 21h já mostra o dia seguinte, errando a etapa
// atual, o status da etapa (statusDaEtapa/situacaoDaEtapa/etapaAtual em data/financeiro.js) e a data
// padrão dos formulários.
export const hojeLocal = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const rotuloDe = (lista, valor) => lista.find((o) => o.valor === valor)?.rotulo ?? valor ?? '—'

// Cor por instituição, para dar uma pista visual rápida nos cartões de projeto.
export const corInstituicao = { ITCBIO: 'var(--color-accent-blue)', UFPE: 'var(--color-accent-violet)' }
export const corInstituicaoSoft = { ITCBIO: 'var(--color-accent-blue-soft)', UFPE: 'var(--color-accent-violet-soft)' }

// Cor por módulo do menu/tela inicial — mesmo "name" usado em components/Icon.jsx.
// 'cronograma' é SVG solto em public/ (sem máscara PNG): quem for colorir precisa tratar à parte.
export const coresModulo = {
  dashboard: { cor: 'var(--color-accent)', fundo: 'var(--color-accent-soft)' },
  usuarios: { cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
  financiadores: { cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  contas: { cor: 'var(--color-ok)', fundo: 'var(--color-ok-soft)' },
  projetos: { cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  produtos: { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
  filtro: { cor: 'var(--color-accent-rose)', fundo: 'var(--color-accent-rose-soft)' },
  cronograma: { cor: 'var(--color-highlight)', fundo: 'var(--color-highlight-soft)' },
}

// Rotação de cores "neutras" (sem significado fixo), para dar variedade a listas de cartões
// onde cada item não tem uma cor própria no domínio (ex.: financiadores).
export const rotacaoCores = [
  { cor: 'var(--color-accent)', fundo: 'var(--color-accent-soft)' },
  { cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
  { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
  { cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  { cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  { cor: 'var(--color-highlight)', fundo: 'var(--color-highlight-soft)' },
]

// Cor de um financiador: a da rotação pela posição dele na lista completa (sem busca nem página), pra ser a
// mesma na tela de Financiadores e nos cartões de Contas. `null` sem financiador.
export function corDoFinanciador(financiadores, financiadorId) {
  const posicao = (financiadores ?? []).findIndex((f) => f.id === financiadorId)
  return posicao < 0 ? null : rotacaoCores[posicao % rotacaoCores.length]
}

// Cor de um projeto: mesma ideia de corDoFinanciador — a posição dele na lista completa (sem busca nem
// página), pra a cor ser sempre a mesma em Projetos e em qualquer outro lugar que mostre algo ligado a um
// projeto (Consulta Financeira). `null` sem projeto.
export function corDoProjeto(projetos, projetoId) {
  const posicao = (projetos ?? []).findIndex((p) => p.id === projetoId)
  return posicao < 0 ? null : rotacaoCores[posicao % rotacaoCores.length]
}

export const corStatusProduto = {
  PLANEJADO: 'var(--color-muted-2)',
  EM_ANDAMENTO: 'var(--color-warn)',
  CONCLUIDO: 'var(--color-ok)',
  ENTREGUE: 'var(--color-accent)',
  CANCELADO: 'var(--color-critical)',
}

// Status de meta e etapa (A_INICIAR, EM_ANDAMENTO, CONCLUIDA), mesmas cores do status de produto.
// Semáforo da rubrica (o backend ainda não o calcula: BACK-04).
export const corSemaforo = { OK: 'var(--color-ok)', 'ATENÇÃO': 'var(--color-warn)', 'CRÍTICO': 'var(--color-critical)' }

export const corStatusMetaOuEtapa = {
  A_INICIAR: 'var(--color-muted-2)',
  EM_ANDAMENTO: 'var(--color-warn)',
  CONCLUIDA: 'var(--color-ok)',
}

export const iconeStatusProduto = {
  PLANEJADO: '□',
  EM_ANDAMENTO: '⚡',
  CONCLUIDO: '✓',
  ENTREGUE: '✓',
  CANCELADO: '✕',
}

// Nome de exibição de um projeto: o apelido é o "código" curto (ex.: PROJ-01).
export const rotuloProjeto = (p) => p?.apelido || p?.nome || p?.id

// Meta e etapa são numeradas dentro do pai ("Meta 1 — Título").
export const rotuloMeta = (m) => (m?.numero != null ? `Meta ${m.numero} — ${m.titulo}` : m?.titulo)
export const rotuloEtapa = (e) => (e?.numero != null ? `Etapa ${e.numero} — ${e.titulo}` : e?.titulo)

// "Etapa 2" (etapa financeira — ver docs/propostas/PROPOSTA_ROTAS_FINANCEIRO.md), diferente da etapa de cronograma acima.
export const rotuloEtapaFinanceiro = (ef) => (ef?.numero != null ? `Etapa ${ef.numero}` : '—')
