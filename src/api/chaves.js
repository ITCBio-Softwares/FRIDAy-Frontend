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
  atividades: 'atividades',
  responsaveis: 'responsaveis',
  configuracaoSistema: 'configuracao-sistema',
  preferencias: 'preferencias',
  limiares: 'limiares',
  notificacoes: 'notificacoes',
  notificacoesEntregues: 'notificacoes-entregues',
  deducoes: 'deducoes',
  dashboard: 'dashboard',
  cronograma: 'cronograma',
  saude: 'saude',
}

// Marca, em AFETA, a árvore meta/etapa que a aba Cronograma do projeto guarda sob `['projetos', id, 'cronograma']`:
// invalidar só ela não deve recarregar a lista inteira de projetos.
const CRONOGRAMA_DO_PROJETO = 'cronograma-do-projeto'

const C = CHAVES

// O que precisa ser baixado de novo quando um recurso é gravado (criar, editar, excluir ou uma ação como
// encerrar etapa). A chave de cada coleção invalida também as aninhadas (`['projetos', id, …]`, `['rubricas', id,
// …]`, `['limiares', 'porProjeto', id]`) e o registro aberto no formulário (`[chave, id]`), porque o React Query
// compara por prefixo; as listas cruas (`['crua', '/projetos']`, ver colecaoCrua) seguem as mesmas chaves.
// Na dúvida a chave entra: invalidar a mais custa uma requisição, invalidar a menos mostra dado velho.
export const AFETA = {
  // Sigla e nome do financiador aparecem em projetos, contas, deduções e na distribuição do dashboard.
  financiadores: [C.financiadores, C.projetos, C.contas, C.deducoes, C.dashboard],
  // O detalhe do projeto e as deduções mostram o nome da conta.
  contas: [C.contas, C.projetos, C.deducoes],
  // Excluir um projeto inativa o que depende dele; criar um traz limiares e etapas financeiras.
  projetos: [
    C.projetos,
    C.rubricas,
    C.metas,
    C.etapas,
    C.produtos,
    C.deducoes,
    C.dashboard,
    C.cronograma,
    C.limiares,
    C.notificacoes,
    C.notificacoesEntregues,
    C.etapasFinanceiro,
    C.rubricasEtapa,
  ],
  // Salvar a rubrica refaz as fatias por etapa; o orçado dela entra no saldo do projeto e no dashboard.
  rubricas: [C.rubricas, C.projetos, C.rubricasEtapa, C.deducoes, C.dashboard, C.limiares, C.notificacoes, C.notificacoesEntregues],
  // A dedução muda o saldo da fatia, o executado da rubrica e do projeto, o dashboard e os alertas.
  deducoes: [C.deducoes, C.rubricasEtapa, C.rubricas, C.projetos, C.dashboard, C.notificacoes, C.notificacoesEntregues],
  // Excluir uma meta inativa as etapas e os produtos dela.
  metas: [C.metas, C.etapas, C.produtos, C.cronograma, CRONOGRAMA_DO_PROJETO, C.limiares, C.notificacoes, C.notificacoesEntregues],
  etapas: [C.etapas, C.produtos, C.cronograma, CRONOGRAMA_DO_PROJETO, C.limiares, C.notificacoes, C.notificacoesEntregues],
  produtos: [C.produtos, C.limiares, C.notificacoes, C.notificacoesEntregues],
  limiares: [C.limiares, C.notificacoes, C.notificacoesEntregues],
  notificacoes: [C.notificacoes, C.notificacoesEntregues],
  usuarios: [C.usuarios],
  // Renomear ou apagar um responsável mexe no nome de coordenador dos projetos e nas etapas em que ele atua.
  responsaveis: [C.responsaveis, C.projetos, C.etapas, C.cronograma, CRONOGRAMA_DO_PROJETO],
  configuracaoSistema: [C.configuracaoSistema],
  preferencias: [C.preferencias],
  // Encerrar e reabrir mexem nas etapas e nas sobras repassadas às fatias; as deduções mostram o número da etapa.
  etapasFinanceiro: [C.etapasFinanceiro, C.rubricasEtapa, C.rubricas, C.deducoes, C.dashboard],
  rubricasEtapa: [C.rubricasEtapa, C.rubricas, C.deducoes, C.dashboard, C.projetos],
}

// Invalida de uma vez só (uma requisição por consulta ativa) tudo o que a gravação de `recursos` afeta.
export function invalidarRecursos(queryClient, recursos) {
  const chaves = new Set()
  for (const recurso of recursos) for (const chave of AFETA[recurso] ?? [CHAVES[recurso] ?? recurso]) chaves.add(chave)
  const cruas = new Set([...chaves].map((chave) => `/${chave}`))
  return queryClient.invalidateQueries({
    predicate: ({ queryKey: [raiz, segundo, terceiro] }) => {
      if (raiz === 'crua') return cruas.has(segundo)
      if (chaves.has(raiz)) return true
      return chaves.has(CRONOGRAMA_DO_PROJETO) && raiz === CHAVES.projetos && terceiro === 'cronograma'
    },
  })
}

export const invalidarRecurso = (queryClient, recurso) => invalidarRecursos(queryClient, [recurso])
