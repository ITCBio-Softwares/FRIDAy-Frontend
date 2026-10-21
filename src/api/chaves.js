// Chaves de cache do React Query, uma por coleção. Telas e formulários que pedem a mesma coleção usam a mesma
// chave, então o dado é baixado e guardado uma vez só (antes o formulário guardava `etapasFinanceiro` e o hook
// `etapas-financeiro`, e as duas cópias eram baixadas).
export const CHAVES = {
  financiadores: 'financiadores',
  contas: 'contas',
  projetos: 'projetos',
  etapasFinanceiro: 'etapas-financeiro',
  rubricasEtapa: 'rubricas-etapa',
  rubricas: 'rubricas',
  metas: 'metas',
  etapas: 'etapas',
  produtos: 'produtos',
  usuarios: 'usuarios',
  limiares: 'limiares',
  notificacoes: 'notificacoes',
  notificacoesEntregues: 'notificacoes-entregues',
  deducoes: 'deducoes',
  dashboard: 'dashboard',
  cronograma: 'cronograma',
  saude: 'saude',
}
