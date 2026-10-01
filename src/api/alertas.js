import { listarTudo } from './colecoes'

// AlertaResponse: { id, projetoId, tipo, nivel, titulo, mensagem, criadoEm }.
// A tela agrupa em Cronograma x Orçamento a partir do `tipo`.
const GRUPO_DO_ALERTA = {
  ORCAMENTO_ATENCAO: 'orcamento',
  ORCAMENTO_CRITICO: 'orcamento',
  CONCILIACAO_PENDENTE: 'orcamento',
  VIGENCIA_VENCENDO: 'cronograma',
  VIGENCIA_EXPIRADA: 'cronograma',
  PRODUTO_ATRASADO: 'cronograma',
}

export async function listarAlertas() {
  const lista = await listarTudo('/alertas')
  return lista.map((a) => ({ ...a, grupo: GRUPO_DO_ALERTA[a.tipo] ?? 'orcamento', contexto: a.mensagem }))
}