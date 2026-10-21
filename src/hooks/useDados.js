import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'

// Um hook por dado que as telas consomem. Cada um devolve o resultado do React Query:
// { data, isPending, isError, error, refetch }. As telas tratam carregando/erro/vazio
// com os componentes de src/components/Estados.jsx.
const useLista = (chave, fn, opcoes) => useQuery({ queryKey: [chave], queryFn: fn, ...opcoes })

export const useFinanciadores = (opcoes) => useLista('financiadores', servicos.financiadores.listar, opcoes)
export const useContas = (opcoes) => useLista('contas', servicos.contas.listar, opcoes)
export const useProjetos = (opcoes) => useLista('projetos', servicos.projetos.listar, opcoes)
// Etapas FINANCEIRAS (parcelas do financiador) e as fatias de rubrica em cada uma — entidades novas e
// diferentes de `useEtapas` (cronograma, abaixo). Sem filtro por projeto na API: quem usa filtra no
// cliente (mesmo padrão de `useLimiares`/`useLimiaresDoProjeto`).
export const useEtapasFinanceiro = (opcoes) => useLista('etapas-financeiro', servicos.etapasFinanceiro.listar, opcoes)
export const useRubricasEtapa = (opcoes) => useLista('rubricas-etapa', servicos.rubricasEtapa.listar, opcoes)
export const useRubricas = (opcoes) => useLista('rubricas', servicos.rubricas.listar, opcoes)
export const useMetas = (opcoes) => useLista('metas', servicos.metas.listar, opcoes)
export const useEtapas = (opcoes) => useLista('etapas', servicos.etapas.listar, opcoes)
export const useProdutos = (opcoes) => useLista('produtos', servicos.produtos.listar, opcoes)
export const useUsuarios = (opcoes) => useLista('usuarios', servicos.usuarios.listar, opcoes)
export const useLimiares = (opcoes) => useLista('limiares', servicos.limiares.listar, opcoes)
export const useNotificacoes = (opcoes) => useLista('notificacoes', servicos.notificacoes.listar, opcoes)
// `filtros`: { projetoId, carater, dataInicio, dataFim } — o backend filtra (GET /notificacoes).
export const useNotificacoesEntregues = (filtros = {}, opcoes) =>
  useQuery({ queryKey: ['notificacoes-entregues', filtros], queryFn: () => servicos.notificacoes.listarEntregues(filtros), ...opcoes })
// Números do painel; com `instituicao` (ITCBIO ou UFPE), só dos projetos dela.
export const useDashboard = (instituicao) =>
  useQuery({ queryKey: ['dashboard', instituicao ?? null], queryFn: () => servicos.dashboard(instituicao) })
export const useGantt = (opcoes) => useLista('cronograma', servicos.cronograma, opcoes)

export const useDeducoes = (opcoes) => useLista('deducoes', servicos.deducoes.listar, opcoes)

// Todos os limiares de um projeto (qualquer escopo), pela rota /limiares — não pela lista embutida em
// GET /projetos/{id} (Painel de Risco e os formulários com escopoLimiar, ver formSpecs.js, usam este hook).
export const useLimiaresDoProjeto = (projetoId) =>
  useQuery({ queryKey: ['limiares', 'porProjeto', projetoId], queryFn: () => servicos.limiares.porProjeto(projetoId), enabled: !!projetoId })

// Um registro qualquer, para a tela de edição (GET /recurso/{id}).
export const useRegistro = (recurso, id) =>
  useQuery({ queryKey: [recurso, id], queryFn: () => servicos[recurso].obter(id), enabled: !!id })

export const useProjeto = (id) =>
  useQuery({ queryKey: ['projetos', id], queryFn: () => servicos.projetos.obter(id), enabled: !!id })
export const useRubricasDoProjeto = (id) =>
  useQuery({ queryKey: ['projetos', id, 'rubricas'], queryFn: () => servicos.projetos.rubricas(id) })
// Conciliação financeira calculada pelo backend: { valorOrcado, totalExecutado, saldo, porcentagemExecutada }
// (GET /projetos/{id}/dados-financeiros e GET /rubricas/{id}/dados-financeiros). Só conta o executado
// pago e ativo, a mesma regra de `valorExecutado`.
export const useDadosFinanceirosProjeto = (id) =>
  useQuery({ queryKey: ['projetos', id, 'dados-financeiros'], queryFn: () => servicos.projetos.dadosFinanceiros(id), enabled: !!id })
export const useDadosFinanceirosRubrica = (id) =>
  useQuery({ queryKey: ['rubricas', id, 'dados-financeiros'], queryFn: () => servicos.rubricas.dadosFinanceiros(id), enabled: !!id })
export const useCronogramaDoProjeto = (id) =>
  useQuery({ queryKey: ['projetos', id, 'cronograma'], queryFn: () => servicos.projetos.cronograma(id) })

export const useSaudeDaApi = () =>
  useQuery({ queryKey: ['saude'], queryFn: servicos.saude, retry: false, refetchInterval: 60000 })

// Criar (sem id) ou atualizar (com id) um registro de qualquer recurso de servicos.js.
// Depois de gravar, invalida o cache inteiro: várias telas mostram o mesmo dado
// (ex.: um projeto aparece em Dashboard, Projetos, Cronograma e alertas).
export function useSalvarRegistro() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ recurso, id, dados }) =>
      id ? servicos[recurso].atualizar(id, dados) : servicos[recurso].criar(dados),
    onSuccess: () => cliente.invalidateQueries(),
  })
}

// Excluir um registro (DELETE /recurso/{id}). O backend pode recusar (409/400) quando há dependências.
export function useExcluirRegistro() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ recurso, id }) => servicos[recurso].remover(id),
    onSuccess: (_resposta, { recurso, id }) => {
      cliente.removeQueries({ queryKey: [recurso, id] })
      cliente.invalidateQueries()
    },
  })
}

// Alteração parcial (PUT com corpo parcial, como toda edição): hoje só para ativar/inativar usuário.
export function useAtualizarParcial(recurso) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dados }) => servicos[recurso].atualizar(id, dados),
    onSuccess: () => cliente.invalidateQueries(),
  })
}

