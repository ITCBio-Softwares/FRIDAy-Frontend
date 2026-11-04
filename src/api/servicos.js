import { api, ApiError } from './client'
import { crud, gravando, listarTudo } from './colecoes'
import {
  listarComProjeto,
  listarContas,
  listarDeducoes,
  listarEtapas,
  listarFinanciadores,
  listarMetas,
  listarProdutos,
  listarProjetos,
  listarRubricas,
  listarRubricasEtapa,
  obterProjeto,
  proximoNumero,
} from './listagens'
import { cronogramaDoProjeto, tarefasGantt } from './cronograma'
import { buscarDashboard } from './dashboard'

// ÚNICO lugar que conhece as URLs do backend e monta, por recurso, o que as telas chamam.
// Os objetos que entram e saem daqui já estão em camelCase, com datas em AAAA-MM-DD (o client.js converte).
//
// Cada peça tem o seu arquivo:
//   colecoes.js    paginação por skip/limit, esconder inativos, CRUD genérico
//   listagens.js   listagens com nomes no lugar de ids (financiador, projeto, meta)
//   cronograma.js  árvore meta/etapa do projeto e tarefas do Gantt
//   dashboard.js   números do Dashboard (GET /dashboard, ou calculados aqui quando a rota não existe)
//
// O que o backend define (src/routers, src/services, src/schemas, docs/diagrams/schema.dbml):
//   routers de usuários, financiadores, projetos, rubricas, deduções, metas, etapas, produtos, alertas e logs.
//   Editar é PUT (o corpo é parcial: os schemas *Update têm todos os campos opcionais), as listas são arrays
//   paginados por `skip`/`limit` (máx. 500), e excluir é `inativar` (ativo=false) em projetos, financiadores,
//   rubricas, deduções, produtos, metas e etapas; em alertas é exclusão física.
// O que ainda NÃO existe no backend: /usuarios/exportar (e as
// exportações de financiadores, projetos e deduções, mesmo padrão). O dashboard e a planilha têm reserva
// no próprio front.

// XLSX gerado pelo backend e devolvido como anexo: GET {recurso}/exportar?formato=xlsx, mais a query string dos
// filtros da tela (`consulta`). Só /usuarios/exportar foi desenhado; os demais seguem o mesmo padrão e, se o
// backend não tiver a rota, a tela gera a planilha local (useExportarPlanilha).
const exportador =
  (recurso, nomePadrao) =>
  (consulta = '') =>
    api.baixar(`${recurso}/exportar?formato=xlsx${consulta ? `&${consulta}` : ''}`, nomePadrao)

// O backend só grava limiares em lote e só os do projeto inteiro: `PUT /limiares/projeto/{id}/sincronizar` com
// `{ limiares: [{ id?, nome, valor, carater, cor, ativo }] }` (com `id` atualiza, sem `id` cria; o que ficar de fora não
// muda). Não há `POST`, `PUT` nem `DELETE` de um limiar. `criar` e `atualizar` abaixo montam esse lote por cima do que
// o projeto já tem, para as telas continuarem chamando um limiar por vez; limiar de rubrica, meta, etapa ou produto
// (que o backend ainda lê, mas não grava) é recusado aqui mesmo.
function limiares() {
  const base = crud('/limiares')
  const itemDoLote = (l) => ({ id: l.id, nome: l.nome, valor: l.valor, carater: l.carater, cor: l.cor, ativo: l.ativo ?? true })
  const doProjetoInteiro = (lista) => lista.filter((l) => l.escopo === 'PROJETO' && !l.escopoId)
  const recusa = () => {
    throw new ApiError(
      400,
      'O backend só grava limiares do projeto inteiro; os de rubrica, meta, etapa ou produto não podem ser alterados.'
    )
  }
  const porProjeto = (projetoId) => listarTudo(`/limiares?projeto_id=${projetoId}`)
  const sincronizar = (projetoId, lote) => gravando(api.put(`/limiares/projeto/${projetoId}/sincronizar`, { limiares: lote }), '/limiares')
  return {
    listar: base.listar,
    obter: base.obter,
    // Todos os limiares de um projeto (qualquer escopo): usado no Painel de Risco e nos formulários.
    porProjeto,
    sincronizar,
    criar: async (dados) => {
      if ((dados.escopo ?? 'PROJETO') !== 'PROJETO') recusa()
      const existentes = doProjetoInteiro(await porProjeto(dados.projetoId))
      const novo = itemDoLote({ ...dados, id: undefined })
      const salvos = await sincronizar(dados.projetoId, [...existentes.map(itemDoLote), novo])
      return salvos[salvos.length - 1]
    },
    atualizar: async (id, dados) => {
      const atual = await base.obter(id)
      if (atual.escopo !== 'PROJETO') recusa()
      const existentes = doProjetoInteiro(await porProjeto(atual.projetoId))
      const lote = existentes.map((l) => itemDoLote(l.id === id ? { ...l, ...dados } : l))
      return (await sincronizar(atual.projetoId, lote)).find((l) => l.id === id)
    },
  }
}

export const servicos = {
  saude: () => api.get('/health'),

  // `listar` não passa os argumentos direto: o React Query chama a função da consulta com um objeto de contexto.
  financiadores: {
    ...crud('/financiadores'),
    listar: () => listarFinanciadores(),
    listarComInativos: () => listarFinanciadores(true),
    exportar: exportador('/financiadores', 'financiadores.xlsx'),
  },
  // Conta bancária (de quem é o dinheiro): pertence a um financiador (ITCBio também é um, pra poder "possuir"
  // contas próprias).
  contas: {
    ...crud('/contas'),
    listar: () => listarContas(),
    listarComInativos: () => listarContas(true),
    exportar: exportador('/contas', 'contas.xlsx'),
  },
  projetos: {
    ...crud('/projetos'),
    listar: () => listarProjetos(),
    listarComInativos: () => listarProjetos(true),
    exportar: exportador('/projetos', 'projetos.xlsx'),
    obter: obterProjeto,
    // Conciliação do projeto: { valorOrcado, totalExecutado, saldo, porcentagemExecutada } (calculada no backend).
    dadosFinanceiros: (id) => api.get(`/projetos/${id}/dados-financeiros`),
    // Não há rota aninhada no backend: filtra no servidor por `?projeto_id=` (GET /rubricas).
    rubricas: (projetoId) => listarComProjeto(`/rubricas?projeto_id=${projetoId}`),
    cronograma: cronogramaDoProjeto,
  },
  rubricas: {
    ...crud('/rubricas'),
    listar: listarRubricas,
    // Criar a rubrica, ou mudar o valor orçado dela, faz o backend gerar e recalcular as fatias por etapa.
    criar: (dados) => gravando(api.post('/rubricas', dados), '/rubricas', '/rubricas-etapa'),
    atualizar: (id, dados) => gravando(api.put(`/rubricas/${id}`, dados), '/rubricas', '/rubricas-etapa'),
    exportar: exportador('/rubricas', 'rubricas.xlsx'),
    // Conciliação da rubrica: { valorOrcado, totalExecutado, saldo, porcentagemExecutada } (calculada no backend).
    dadosFinanceiros: (id) => api.get(`/rubricas/${id}/dados-financeiros`),
  },
  // Etapa FINANCEIRA (parcela liberada pelo financiador) — entidade nova e diferente de `etapas`
  // (cronograma, mais abaixo).
  // O backend não tem POST, PUT nem DELETE de uma etapa só: as etapas de um projeto se gravam em lote, por `sincronizar`.
  etapasFinanceiro: {
    listar: crud('/etapas-financeiro').listar,
    obter: crud('/etapas-financeiro').obter,
    // `corpo`: { projetoId, etapas: [{ id?, numero?, dataInicio, dataFim, valorDistribuido }] }. Atômico: valida a soma
    // (= valor orçado do projeto), as datas (dentro da vigência do projeto, em sequência e sem sobreposição) e apaga as
    // etapas omitidas (409 se já tiverem deduções). Casa por `id` e, sem ele, por `numero`. Devolve as etapas gravadas.
    sincronizar: (projetoId, etapas) =>
      gravando(api.post('/etapas-financeiro/sincronizar', { projetoId, etapas }), '/etapas-financeiro', '/rubricas-etapa'),
    porProjeto: (projetoId) => listarTudo(`/etapas-financeiro?projeto_id=${projetoId}`),
    // `corpo` de encerrar: { repassar, distribuicao: [{ rubricaId, valor }] }. Reabrir não recebe corpo: sempre
    // reabre em cascata as etapas seguintes que já estiverem encerradas (decisão do backend, sem escolha).
    // As duas mexem nas etapas e nas fatias (repasse de sobra): descartam as listas cruas dessas coleções.
    encerrar: (id, corpo) => gravando(api.post(`/etapas-financeiro/${id}/encerrar`, corpo), '/etapas-financeiro', '/rubricas-etapa'),
    reabrir: (id) => gravando(api.post(`/etapas-financeiro/${id}/reabrir`), '/etapas-financeiro', '/rubricas-etapa'),
  },
  // Fatia de uma rubrica geral numa etapa financeira — auto-gerada na maior parte do tempo (ver
  // PaginaFormulario.jsx); só o ajuste manual por etapa edita um registro existente. Sem filtro por
  // projeto na API (a fatia só tem rubricaId/etapaFinanceiroId): quem usa filtra no cliente pelas rubricas
  // do projeto já carregadas.
  // Só leitura: o backend gera e recalcula as fatias sozinho (ao salvar a rubrica e ao sincronizar as etapas) e não tem
  // `POST`, `PUT` nem `DELETE` de fatia.
  rubricasEtapa: {
    listar: listarRubricasEtapa,
    obter: (id) => api.get(`/rubricas-etapa/${id}`),
  },
  deducoes: { ...crud('/deducoes'), listar: listarDeducoes, exportar: exportador('/deducoes', 'deducoes.xlsx') },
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
    // Responsáveis de uma etapa (N–N com o cadastro global): `GET` lista; `PUT { responsaveisIds }` sincroniza o lote
    // inteiro (`[]` desassocia todos). O formulário da etapa grava o mesmo `responsaveisIds` junto com a etapa.
    responsaveis: (id) => api.get(`/etapas/${id}/responsaveis`),
    sincronizarResponsaveis: (id, responsaveisIds) =>
      gravando(api.put(`/etapas/${id}/responsaveis`, { responsaveisIds }), '/etapas', '/responsaveis'),
    criar: async (dados) =>
      api.post('/etapas', { ...dados, numero: dados.numero ?? (await proximoNumero(`/etapas?meta_id=${dados.metaId}`)) }),
  },
  produtos: { ...crud('/produtos'), listar: listarProdutos, exportar: exportador('/produtos', 'produtos.xlsx') },
  // Não há limiares padrão: valem só os cadastrados no banco. O atalho no hub de cadastro fica escondido por
  // RECURSOS.limiares (src/config/recursos.js); o botão do Painel de Risco do projeto não depende dela.
  limiares: limiares(),
  // Configuração de disparo de um limiar (intervalo em dias, último envio, resolvida). Só as pendentes.
  notificacoes: {
    ...crud('/notificacoes'),
    listar: () => listarTudo('/notificacoes?resolvido=false'),
    // Histórico do sino: as que o sistema já entregou (`ultimoEnvio`), resolvidas ou não.
    // Filtros do backend (GET /notificacoes): projetoId, carater, dataInicio e dataFim (AAAA-MM-DD, comparados ao
    // dia do último envio). Vazios não vão na consulta.
    listarEntregues: async ({ projetoId, carater, dataInicio, dataFim } = {}) => {
      const consulta = new URLSearchParams()
      for (const [chave, valor] of Object.entries({ projeto_id: projetoId, carater, data_inicio: dataInicio, data_fim: dataFim })) {
        if (valor) consulta.set(chave, valor)
      }
      const texto = consulta.toString()
      return (await listarTudo(`/notificacoes${texto ? `?${texto}` : ''}`)).filter((n) => n.ultimoEnvio)
    },
  },
  // Cadastro global de pessoas (nome, e-mail único, `ativo`). `GET /responsaveis` sem `ativo` só traz as ativas;
  // `?ativo=false` traz as inativas. Filtros: `q` (nome ou e-mail) e `projeto_id` (coordenador ou atuante em etapas).
  // Renomear atualiza o coordenador dos projetos dele; excluir apaga o registro e desfaz as ligações.
  responsaveis: {
    ...crud('/responsaveis'),
    listarInativos: () => listarTudo('/responsaveis?ativo=false'),
  },
  // Validade do token JWT (`GET`/`PUT /configuracoes/sistema`, `{ tokenValidadeHoras }`, 1 a 168). Vale para os
  // tokens emitidos depois da mudança. Só quem está logado alcança a rota.
  configuracoes: {
    sistema: () => api.get('/configuracoes/sistema'),
    atualizarSistema: (tokenValidadeHoras) => api.put('/configuracoes/sistema', { tokenValidadeHoras }),
  },
  // Tema da pessoa logada (`GET`/`PUT /usuarios/me/preferencias`, `{ tema: 'claro' | 'escuro' }`).
  preferencias: {
    obter: () => api.get('/usuarios/me/preferencias'),
    atualizar: (tema) => api.put('/usuarios/me/preferencias', { tema }),
  },
  usuarios: {
    ...crud('/usuarios'),
    exportar: exportador('/usuarios', 'usuarios.xlsx'),
  },
  // Autenticação (autenticacao_router.py do backend). Públicas: /login, /auth/esqueci-senha e /auth/redefinir-senha;
  // /usuarios/me e /auth/primeiro-acesso exigem o token (o client o envia sozinho).
  auth: {
    login: (email, senha) => api.post('/login', { email, senha }),
    eu: () => api.get('/usuarios/me'),
    esqueciSenha: (email) => api.post('/auth/esqueci-senha', { email }),
    redefinirSenha: (token, novaSenha) => api.post('/auth/redefinir-senha', { token, novaSenha }),
    primeiroAcesso: (novaSenha) => api.post('/auth/primeiro-acesso', { novaSenha }),
  },

  // Trilha de auditoria (quem fez o quê e quando): GET /logs do backend, mais recentes primeiro. Alimenta a tela
  // Histórico de atividades (RECURSOS.historico).
  logs: { listar: () => listarTudo('/logs') },

  dashboard: buscarDashboard,
  // Tarefas do Gantt: [{ id, name, start, end, progress, dependencies, projetoId }]
  cronograma: tarefasGantt,
}
