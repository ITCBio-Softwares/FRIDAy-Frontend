// Formatadores e rótulos de apresentação (cores moram em data/cores.js). Nenhum registro do sistema mora
// aqui: os dados vêm da API (src/api/servicos.js) através dos hooks de src/hooks/useDados.js.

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

// Nome de exibição de um projeto: o apelido é o "código" curto (ex.: PROJ-01).
export const rotuloProjeto = (p) => p?.apelido || p?.nome || p?.id

// Meta e etapa são numeradas dentro do pai ("Meta 1 — Título").
export const rotuloMeta = (m) => (m?.numero != null ? `Meta ${m.numero} — ${m.titulo}` : m?.titulo)
export const rotuloEtapa = (e) => (e?.numero != null ? `Etapa ${e.numero} — ${e.titulo}` : e?.titulo)

// "Etapa 2" (etapa financeira), diferente da etapa de cronograma acima.
export const rotuloEtapaFinanceiro = (ef) => (ef?.numero != null ? `Etapa ${ef.numero}` : '—')

// Módulo (entidade do log de atividades) como aparece no Histórico.
const MODULOS = {
  sistema: 'Sistema',
  usuarios: 'Usuários',
  financiadores: 'Financiadores',
  projetos: 'Projetos',
  rubricas: 'Rubricas',
  deducoes: 'Lançamentos',
  etapasfinanceiro: 'Etapas financeiras',
  metas: 'Metas',
  etapas: 'Etapas',
  produtos: 'Produtos',
  notificacao: 'Notificações',
  // Singular, como a carga inicial do backend grava (em maiúsculas): "PROJETO", "DEDUCAO"...
  usuario: 'Usuários',
  financiador: 'Financiadores',
  projeto: 'Projetos',
  rubrica: 'Rubricas',
  deducao: 'Lançamentos',
  etapafinanceiro: 'Etapas financeiras',
  meta: 'Metas',
  etapa: 'Etapas',
  produto: 'Produtos',
}

// O backend não padroniza a caixa da entidade ("projetos" nos logs reais, "PROJETO" na carga inicial): procura sem
// diferenciar maiúsculas e, se for um nome desconhecido, mostra só com a primeira letra maiúscula.
export const rotuloDoModulo = (entidade) => {
  const texto = String(entidade ?? '')
  return MODULOS[texto.toLowerCase()] ?? texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase()
}

