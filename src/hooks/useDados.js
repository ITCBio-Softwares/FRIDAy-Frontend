import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { CHAVES, invalidarRecurso, invalidarRecursos } from '../api/chaves'

// Um hook por dado que as telas consomem. Cada um devolve o resultado do React Query:
// { data, isPending, isError, error, refetch }. As telas tratam carregando/erro/vazio
// com os componentes de src/components/Estados.jsx.
const useLista = (chave, fn, opcoes) => useQuery({ queryKey: [chave], queryFn: fn, ...opcoes })

export const useFinanciadores = (opcoes) => useLista(CHAVES.financiadores, servicos.financiadores.listar, opcoes)
export const useContas = (opcoes) => useLista(CHAVES.contas, servicos.contas.listar, opcoes)
export const useProjetos = (opcoes) => useLista(CHAVES.projetos, servicos.projetos.listar, opcoes)
// Etapas FINANCEIRAS (parcelas do financiador) e as fatias de rubrica em cada uma — entidades novas e
// diferentes de `useEtapas` (cronograma, abaixo). Sem filtro por projeto na API: quem usa filtra no
// cliente (mesmo padrão de `useLimiares`/`useLimiaresDoProjeto`).
export const useEtapasFinanceiro = (opcoes) => useLista(CHAVES.etapasFinanceiro, servicos.etapasFinanceiro.listar, opcoes)
export const useRubricasEtapa = (opcoes) => useLista(CHAVES.rubricasEtapa, servicos.rubricasEtapa.listar, opcoes)
export const useRubricas = (opcoes) => useLista(CHAVES.rubricas, servicos.rubricas.listar, opcoes)
export const useMetas = (opcoes) => useLista(CHAVES.metas, servicos.metas.listar, opcoes)
export const useEtapas = (opcoes) => useLista(CHAVES.etapas, servicos.etapas.listar, opcoes)
export const useProdutos = (opcoes) => useLista(CHAVES.produtos, servicos.produtos.listar, opcoes)
export const useUsuarios = (opcoes) => useLista(CHAVES.usuarios, servicos.usuarios.listar, opcoes)
export const useLogs = (opcoes) => useLista(CHAVES.logs, servicos.logs.listar, opcoes)
// Cadastro global de responsáveis (só os ativos; `inativos` junta os inativos, para a tela Responsáveis).
// Com os inativos incluídos (o "Mostrar inativos" das listas): a mesma lista crua em cache, sem esconder o `ativo: false`.
const useListaComInativos = (chave, fn, opcoes) => useQuery({ queryKey: [chave, 'comInativos'], queryFn: fn, ...opcoes })
export const useFinanciadoresComInativos = (opcoes) =>
  useListaComInativos(CHAVES.financiadores, servicos.financiadores.listarComInativos, opcoes)
export const useContasComInativos = (opcoes) => useListaComInativos(CHAVES.contas, servicos.contas.listarComInativos, opcoes)
export const useProjetosComInativos = (opcoes) => useListaComInativos(CHAVES.projetos, servicos.projetos.listarComInativos, opcoes)
export const useResponsaveis = (opcoes) => useLista(CHAVES.responsaveis, servicos.responsaveis.listar, opcoes)
export const useResponsaveisInativos = (opcoes) =>
  useQuery({ queryKey: [CHAVES.responsaveis, 'inativos'], queryFn: servicos.responsaveis.listarInativos, ...opcoes })
export const useLimiares = (opcoes) => useLista(CHAVES.limiares, servicos.limiares.listar, opcoes)
export const useNotificacoes = (opcoes) => useLista(CHAVES.notificacoes, servicos.notificacoes.listar, opcoes)
// `filtros`: { projetoId, carater, dataInicio, dataFim } — o backend filtra (GET /notificacoes).
export const useNotificacoesEntregues = (filtros = {}, opcoes) =>
  useQuery({ queryKey: [CHAVES.notificacoesEntregues, filtros], queryFn: () => servicos.notificacoes.listarEntregues(filtros), ...opcoes })
// Situação do agendador da rotina diária de alertas (ligado?, horário e última execução): rodapé da janela de alertas.
export const useStatusDaRotina = (opcoes) =>
  useQuery({ queryKey: [CHAVES.notificacoes, 'rotina-status'], queryFn: servicos.notificacoes.statusDaRotina, retry: false, ...opcoes })
// Números do painel; com `instituicao` (ITCBIO ou UFPE), só dos projetos dela.
export const useDashboard = (instituicao) =>
  useQuery({ queryKey: [CHAVES.dashboard, instituicao ?? null], queryFn: () => servicos.dashboard(instituicao) })

// Resumo contábil de uma etapa financeira (só pagos): o saldo que o encerramento confere (ver ModalEncerrarEtapa).
export const useResumoEtapa = (id, opcoes) =>
  useQuery({
    queryKey: [CHAVES.etapasFinanceiro, id, 'resumo'],
    queryFn: () => servicos.etapasFinanceiro.resumo(id),
    enabled: !!id,
    ...opcoes,
  })

export const useDeducoes = (opcoes) => useLista(CHAVES.deducoes, servicos.deducoes.listar, opcoes)

// Todos os limiares de um projeto (qualquer escopo), pela rota /limiares — não pela lista embutida em
// GET /projetos/{id} (Painel de Risco e os formulários com escopoLimiar, ver formSpecs.js, usam este hook).
export const useLimiaresDoProjeto = (projetoId) =>
  useQuery({
    queryKey: [CHAVES.limiares, 'porProjeto', projetoId],
    queryFn: () => servicos.limiares.porProjeto(projetoId),
    enabled: !!projetoId,
  })

// Um registro qualquer, para a tela de edição (GET /recurso/{id}).
export const useRegistro = (recurso, id) =>
  useQuery({ queryKey: [CHAVES[recurso] ?? recurso, id], queryFn: () => servicos[recurso].obter(id), enabled: !!id })

export const useProjeto = (id) => useQuery({ queryKey: [CHAVES.projetos, id], queryFn: () => servicos.projetos.obter(id), enabled: !!id })
export const useRubricasDoProjeto = (id) =>
  useQuery({ queryKey: [CHAVES.projetos, id, 'rubricas'], queryFn: () => servicos.projetos.rubricas(id) })
// Conciliação financeira calculada pelo backend: { valorOrcado, totalExecutado, saldo, porcentagemExecutada }
// (GET /projetos/{id}/dados-financeiros e GET /rubricas/{id}/dados-financeiros). Só conta o executado
// pago e ativo, a mesma regra de `valorExecutado`.
export const useDadosFinanceirosProjeto = (id) =>
  useQuery({ queryKey: [CHAVES.projetos, id, 'dados-financeiros'], queryFn: () => servicos.projetos.dadosFinanceiros(id), enabled: !!id })
export const useDadosFinanceirosRubrica = (id) =>
  useQuery({ queryKey: [CHAVES.rubricas, id, 'dados-financeiros'], queryFn: () => servicos.rubricas.dadosFinanceiros(id), enabled: !!id })
export const useCronogramaDoProjeto = (id) =>
  useQuery({ queryKey: [CHAVES.projetos, id, 'cronograma'], queryFn: () => servicos.projetos.cronograma(id) })

// Criar (sem id) ou atualizar (com id) um registro de qualquer recurso de servicos.js. Depois de gravar,
// invalida só o que esse recurso afeta (AFETA em api/chaves.js): várias telas mostram o mesmo dado (um projeto
// aparece em Dashboard, Projetos, Cronograma e alertas), mas não todas dependem de todos os recursos.
// `invalidar: false` deixa a invalidação para quem chama (o formulário invalida uma vez só, depois de
// sincronizar limiares, etapas financeiras e fatias).
export function useSalvarRegistro({ invalidar = true } = {}) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ recurso, id, dados }) => (id ? servicos[recurso].atualizar(id, dados) : servicos[recurso].criar(dados)),
    onSuccess: (_resposta, { recurso }) => {
      if (invalidar) invalidarRecurso(cliente, recurso)
    },
  })
}

// Excluir um registro (DELETE /recurso/{id}). O backend pode recusar (409/400) quando há dependências.
export function useExcluirRegistro() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ recurso, id }) => servicos[recurso].remover(id),
    onSuccess: (_resposta, { recurso, id }) => {
      cliente.removeQueries({ queryKey: [CHAVES[recurso] ?? recurso, id] })
      invalidarRecurso(cliente, recurso)
    },
  })
}

// Alteração parcial (PUT com corpo parcial, como toda edição): hoje só para ativar/inativar usuário.
export function useAtualizarParcial(recurso) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dados }) => servicos[recurso].atualizar(id, dados),
    onSuccess: () => invalidarRecurso(cliente, recurso),
  })
}

// Encerrar uma etapa financeira: grava o repasse de saldo na etapa seguinte (ver ExecucaoFinanceira.jsx).
export function useEncerrarEtapa() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ id, corpo }) => servicos.etapasFinanceiro.encerrar(id, corpo),
    onSuccess: () => invalidarRecurso(cliente, 'etapasFinanceiro'),
  })
}

// Reabrir uma etapa financeira encerrada: desfaz o repasse que o encerramento tinha gravado.
export function useReabrirEtapa() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (id) => servicos.etapasFinanceiro.reabrir(id),
    onSuccess: () => invalidarRecurso(cliente, 'etapasFinanceiro'),
  })
}

// Reativar um financiador, projeto ou conta inativo (POST /recurso/{id}/reativar), direto do card. Reativar um projeto
// pode reativar o financiador dele, e reativar um financiador reativa as contas que caíram junto: além do próprio
// recurso, invalida os que o outro lado afeta (AFETA em api/chaves.js já traz o Dashboard e os alertas).
const REATIVAR_AFETA = {
  financiadores: ['financiadores', 'contas', 'projetos'],
  projetos: ['projetos', 'financiadores'],
  contas: ['contas'],
}
export function useReativarRegistro() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ recurso, id }) => servicos[recurso].reativar(id),
    onSuccess: (_resposta, { recurso, id }) => {
      cliente.removeQueries({ queryKey: [CHAVES[recurso] ?? recurso, id] })
      invalidarRecursos(cliente, REATIVAR_AFETA[recurso] ?? [recurso])
    },
  })
}

// "Quero ser notificado sobre esse projeto" (visão geral): estado da pessoa logada e o toggle. Mexer nele pode ligar o canal
// sistema e mudar "todos os projetos", então também atualiza as preferências do menu, o estado dos outros projetos e a lista de alertas.
export const useAlertasDoProjeto = (id) =>
  useQuery({ queryKey: [CHAVES.projetos, id, 'alertas'], queryFn: () => servicos.projetos.alertas(id), enabled: !!id })

export function useDefinirAlertasDoProjeto(id) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (notificar) => servicos.projetos.definirAlertas(id, notificar),
    onSuccess: (resposta) => {
      cliente.setQueryData([CHAVES.projetos, id, 'alertas'], resposta)
      cliente.invalidateQueries({ queryKey: [CHAVES.preferencias] })
      invalidarRecurso(cliente, 'notificacoes') // o sino e a janela de alertas dependem dos projetos que a pessoa recebe
      cliente.invalidateQueries({
        predicate: ({ queryKey: [raiz, outro, terceiro] }) => raiz === CHAVES.projetos && outro !== id && terceiro === 'alertas',
      })
    },
  })
}
