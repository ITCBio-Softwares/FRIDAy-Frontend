import { api } from './client'
import { crud } from './colecoes'
import {
  listarComProjeto,
  listarDeducoes,
  listarEtapas,
  listarFinanciadores,
  listarMetas,
  listarProdutos,
  listarProjetos,
  obterProjeto,
  proximoNumero,
} from './listagens'
import { cronogramaDoProjeto, tarefasGantt } from './cronograma'
import { listarAlertas } from './alertas'
import { buscarDashboard } from './dashboard'

// ÚNICO lugar que conhece as URLs do backend e monta, por recurso, o que as telas chamam.
// Os objetos que entram e saem daqui já estão em camelCase, com datas em AAAA-MM-DD (o client.js converte).
//
// Cada peça tem o seu arquivo:
//   colecoes.js    paginação por skip/limit, esconder inativos, CRUD genérico
//   listagens.js   listagens com nomes no lugar de ids (financiador, projeto, meta)
//   cronograma.js  árvore meta/etapa do projeto e tarefas do Gantt
//   alertas.js     alertas agrupados por tipo
//   dashboard.js   números do Dashboard (GET /dashboard, ou calculados aqui quando a rota não existe)
//
// O que o backend define (src/routers, src/services, src/schemas, docs/diagrams/schema.dbml):
//   routers de usuários, financiadores, projetos, rubricas, deduções, metas, etapas, produtos, alertas e logs.
//   Editar é PUT (o corpo é parcial: os schemas *Update têm todos os campos opcionais), as listas são arrays
//   paginados por `skip`/`limit` (máx. 500), e excluir é `inativar` (ativo=false) em projetos, financiadores,
//   rubricas, deduções e produtos; em metas, etapas e alertas é exclusão física.
// O que ainda NÃO existe no backend (ver docs/TODO.md, seção 2): /limiares (CRUD), /dashboard e
// /usuarios/exportar. O dashboard e o CSV têm reserva no próprio front.

export const servicos = {
  saude: () => api.get('/health'),

  financiadores: { ...crud('/financiadores'), listar: listarFinanciadores },
  projetos: {
    ...crud('/projetos'),
    listar: listarProjetos,
    obter: obterProjeto,
    // Não há rota aninhada no backend (ainda): filtra as coleções no cliente.
    rubricas: async (projetoId) => (await listarComProjeto('/rubricas')).filter((r) => r.projetoId === projetoId),
    cronograma: cronogramaDoProjeto,
  },
  rubricas: { ...crud('/rubricas'), listar: () => listarComProjeto('/rubricas') },
  deducoes: { ...crud('/deducoes'), listar: listarDeducoes },
  metas: {
    ...crud('/metas'),
    listar: listarMetas,
    // O schema MetaCreate ainda exige `numero` (o serviço não numera sozinho): sem número, usa o próximo do projeto.
    criar: async (dados) =>
      api.post('/metas', { ...dados, numero: dados.numero ?? (await proximoNumero(`/metas?projeto_id=${dados.projetoId}`)) }),
  },
  etapas: {
    ...crud('/etapas'),
    listar: listarEtapas,
    criar: async (dados) =>
      api.post('/etapas', { ...dados, numero: dados.numero ?? (await proximoNumero(`/etapas?meta_id=${dados.metaId}`)) }),
  },
  produtos: { ...crud('/produtos'), listar: listarProdutos },
  // O backend ainda não tem o router de limiares (os 4 padrão são criados junto com o projeto); a tela fica
  // escondida por RECURSOS.limiares (src/config/recursos.js).
  limiares: crud('/limiares'),
  usuarios: {
    ...crud('/usuarios'),
    // O backend gera o arquivo (CSV) e devolve como anexo: GET /usuarios/exportar
    exportar: () => api.baixar('/usuarios/exportar?formato=csv', 'usuarios.csv'),
  },

  alertas: listarAlertas,
  dashboard: buscarDashboard,
  // Tarefas do Gantt: [{ id, name, start, end, progress, dependencies, projetoId }]
  cronograma: tarefasGantt,
}
