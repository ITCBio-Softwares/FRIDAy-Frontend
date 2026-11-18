import { ApiError } from '../client'
import * as fixturesTeste from './fixtures'
import * as fixturesDemo from './fixturesDemo'
import { dividirPorEtapas } from '../../data/financeiro'
import { aplicarPlano, ehManual, planejarManual, planejarReescala } from './divisao'
import { BR, CAMPOS, CHAVES_DECIMAL, FILTROS, OBRIGATORIOS, PADROES, PAIS, UNICOS } from './esquemas'

// Tabelas em memória do backend falso e o CRUD genérico: validação dos campos, listar/filtrar/paginar, ler no
// formato de saída do backend e as regras de exclusão. Encerrar/reabrir etapa financeira fica em financeiro.js.
// Qual conjunto de dados fictícios usar: o enxuto dos testes (padrão) ou o completo de demonstração
// (VITE_MOCK_DADOS=demo, com VITE_USE_MOCKS=true) — ver src/api/mock/fixturesDemo.js.
const fx = import.meta.env.VITE_MOCK_DADOS === 'demo' ? fixturesDemo : fixturesTeste

// Além das tabelas de CAMPOS, o singleton das configurações do sistema e as preferências (tema) por usuário.
const criarTabelas = () => ({
  ...Object.fromEntries(Object.keys(CAMPOS).map((nome) => [nome, structuredClone(fx[nome] ?? [])])),
  configuracaoSistema: structuredClone(fx.configuracaoSistema),
  preferencias: structuredClone(fx.preferencias),
})

export const tabelas = criarTabelas()
let sequencia = 1000
// Contas inativadas junto com o financiador (cascata da lixeira do backend): só estas voltam quando ele é reativado.
const contasEmCascata = new Set()

// Volta as tabelas às fixtures (usado entre os testes automatizados). Muda o objeto no lugar: quem importou
// `tabelas` continua vendo o mesmo objeto.
export function reiniciarTabelas() {
  Object.assign(tabelas, criarTabelas())
  sequencia = 1000
  contasEmCascata.clear()
}

export const achar = (tabela, id) => tabelas[tabela].find((i) => i.id === id)
export const agora = () => new Date().toISOString().slice(0, 19)

export function comoBackend(valor, chave = '') {
  if (Array.isArray(valor)) return valor.map((v) => comoBackend(v, chave))
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, comoBackend(v, k)]))
  }
  if (
    typeof valor === 'string' &&
    /^\d{4}-\d{2}-\d{2}/.test(valor) &&
    (chave.startsWith('data') || ['criadoEm', 'atualizadoEm', 'ultimoEnvio', 'resolvidoEm'].includes(chave))
  ) {
    return valor.length > 10 ? `${BR(valor.slice(0, 10))} ${valor.slice(11, 19)}` : BR(valor)
  }
  if (CHAVES_DECIMAL.has(chave) && valor !== null && valor !== undefined) return Number(valor).toFixed(2)
  return valor
}

// As listas do backend são arrays paginados por skip/limit (limit máximo 500).
export function fatiar(itens, params, limitePadrao = 100) {
  const skip = Number(params.get('skip')) || 0
  const limit = Math.min(Number(params.get('limit')) || limitePadrao, 500)
  return itens.slice(skip, skip + limit)
}

// --- Regras -----------------------------------------------------------------------------------
export const naoEncontrado = () => new ApiError(404, 'Registro não encontrado.')

function filtrarCampos(tabela, corpo = {}) {
  return Object.fromEntries(Object.entries(corpo).filter(([k]) => CAMPOS[tabela].includes(k)))
}

// Períodos que não podem acabar antes de começar (validar_periodo dos schemas do backend). Na edição `dados` já traz o
// registro mesclado com o corpo, então enviar só uma das datas confere contra a outra, já gravada (o service do backend
// faz a mesma conta): responde 422 com a mensagem, sem gravar nada.
const PERIODOS = {
  etapas: [
    ['dataInicioPrevista', 'dataFimPrevista', 'A data de término prevista não pode ser anterior à data de início prevista.'],
    ['dataInicioReal', 'dataFimReal', 'A data de término real não pode ser anterior à data de início real.'],
  ],
  produtos: [
    ['dataInicioPrevista', 'dataEntregaPrevista', 'A data de entrega prevista não pode ser anterior à data de início prevista.'],
    ['dataInicioReal', 'dataEntregaReal', 'A data de entrega real não pode ser anterior à data de início real.'],
  ],
  projetos: [['dataInicio', 'dataFim', 'A data de término (data_fim) não pode ser anterior à data de início (data_inicio).']],
}

function validar(tabela, dados, { criando, idAtual }) {
  for (const [inicio, fim, mensagem] of PERIODOS[tabela] ?? []) {
    if (dados[inicio] && dados[fim] && dados[fim] < dados[inicio]) throw new ApiError(422, mensagem)
  }
  const campos = {}
  const exigidos = OBRIGATORIOS[tabela]
  for (const [chave, minimo] of Object.entries(exigidos)) {
    const v = dados[chave]
    const ausente = v === undefined || v === null || v === ''
    if ((criando && ausente) || (!criando && chave in dados && ausente)) campos[chave] = 'Field required'
    else if (!ausente && typeof v === 'string' && v.trim().length < minimo)
      campos[chave] = `String should have at least ${minimo} characters`
  }
  if (tabela === 'notificacoes' && dados.intervaloNotificacao != null && !(Number(dados.intervaloNotificacao) > 0))
    campos.intervaloNotificacao = 'Input should be greater than 0'
  if (tabela === 'deducoes' && dados.valor != null && Number(dados.valor) <= 0) campos.valor = 'Input should be greater than 0'
  if (tabela === 'deducoes' && dados.lembrarPagamento === true) {
    // validar_regras_lembrete_e_previsao do DeducaoBase: pago não tem lembrete; lembrete pede data prevista, não passada.
    if (dados.situacaoFinanceira === 'PAGO')
      campos.lembrarPagamento = 'Value error, Não é permitido ativar lembrete de pagamento para uma despesa que já consta como PAGO.'
    else if (!dados.dataPrevistaPagamento)
      campos.dataPrevistaPagamento = 'Value error, Para ativar o lembrete de pagamento, informe a data prevista de pagamento.'
    else if (dados.dataPrevistaPagamento < new Date().toISOString().slice(0, 10))
      campos.dataPrevistaPagamento = 'Value error, A data prevista para lembrete de pagamento não pode ser anterior à data de hoje.'
  }
  if ((tabela === 'usuarios' || tabela === 'responsaveis') && dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email))
    campos.email = 'value is not a valid email address'
  if (tabela === 'usuarios' && dados.senha && !campos.senha) {
    // validar_formato_senha do backend: 8+ caracteres, 1 maiúscula, 1 minúscula e 1 número.
    const faltas = []
    if (!/[A-Z]/.test(dados.senha)) faltas.push('ao menos 1 letra maiúscula')
    if (!/[a-z]/.test(dados.senha)) faltas.push('ao menos 1 letra minúscula')
    if (!/\d/.test(dados.senha)) faltas.push('ao menos 1 número')
    if (faltas.length > 0) campos.senha = `Value error, Formato de senha inválido: deve conter ${faltas.join(', ')}.`
  }
  if (Object.keys(campos).length > 0) throw new ApiError(422, 'Alguns campos estão inválidos.', campos)

  // ResponsavelService: e-mail único (sem diferenciar maiúsculas) ou, sem e-mail, nome único. 400 com a mensagem no `detail`.
  if (tabela === 'responsaveis') {
    const email = dados.email ? String(dados.email).trim().toLowerCase() : null
    const nome = String(dados.nome ?? '').trim()
    const outros = tabelas.responsaveis.filter((r) => r.id !== idAtual)
    if (email && outros.some((r) => r.email && r.email.toLowerCase() === email))
      throw new ApiError(400, `Já existe ${idAtual ? 'outro ' : ''}responsável cadastrado com o e-mail '${email}'.`)
    if (!email && outros.some((r) => r.nome.trim().toLowerCase() === nome.toLowerCase()))
      throw new ApiError(400, `Já existe ${idAtual ? 'outro ' : ''}responsável cadastrado com o nome '${nome}'.`)
  }

  // Nome/apelido/e-mail repetidos: os services do backend respondem 400 com a mensagem no `detail`.
  for (const chave of UNICOS[tabela] ?? []) {
    const valor = dados[chave]
    if (valor && tabelas[tabela].some((i) => i.id !== idAtual && String(i[chave]).toLowerCase() === String(valor).toLowerCase())) {
      throw new ApiError(400, `Já existe um registro com este valor em "${chave}".`)
    }
  }
}

function checarPais(tabela, dados) {
  for (const [chave, [tabelaPai, rotulo]] of Object.entries(PAIS[tabela] ?? {})) {
    if (dados[chave] && !achar(tabelaPai, dados[chave])) {
      throw new ApiError(404, `${rotulo} com ID '${dados[chave]}' não encontrado(a).`)
    }
  }
}

function listaVisivel(tabela, itens, params) {
  let lista = itens
  // Como o backend: `GET /rubricas` só esconde as inativas quando vem `projeto_id`; sem ele devolve todas (o front
  // filtra, ver listarRubricas em api/listagens.js). Nas deduções o filtro vale sempre.
  const filtraInativas = tabela === 'deducoes' || (tabela === 'rubricas' && params.get('projeto_id'))
  if (filtraInativas && params.get('apenas_ativas') !== 'false') lista = lista.filter((i) => i.ativo !== false)
  if (params.get('apenas_ativos') === 'true') lista = lista.filter((i) => (i.ativo ?? i.status === 'ATIVO') !== false)
  if (tabela === 'notificacoes') {
    if (params.get('resolvido')) lista = lista.filter((i) => String(i.resolvido) === params.get('resolvido'))
    if (params.get('limiar_id')) lista = lista.filter((i) => i.limiarId === params.get('limiar_id'))
    // Como o backend: projeto e caráter vêm do limiar; a data é a do último envio (ou a de criação, se nunca disparou).
    const limiarDe = (n) => tabelas.limiares.find((l) => l.id === n.limiarId)
    if (params.get('projeto_id')) lista = lista.filter((i) => limiarDe(i)?.projetoId === params.get('projeto_id'))
    if (params.get('carater')) lista = lista.filter((i) => limiarDe(i)?.carater === params.get('carater'))
    const diaDe = (n) => String(n.ultimoEnvio ?? ler('notificacoes', n).criadoEm).slice(0, 10)
    if (params.get('data_inicio')) lista = lista.filter((i) => diaDe(i) >= params.get('data_inicio'))
    if (params.get('data_fim')) lista = lista.filter((i) => diaDe(i) <= params.get('data_fim'))
  }
  if (tabela === 'responsaveis') {
    // Como ResponsavelRepository.listar_com_filtros: sem `ativo`, só as ativas; `q` busca em nome e e-mail; `projeto_id`
    // restringe a quem coordena o projeto ou atua em etapas dele; ordem alfabética por nome.
    const ativo = params.get('ativo')
    lista = lista.filter((r) => (ativo === null ? r.ativo !== false : String(r.ativo !== false) === ativo))
    const q = params.get('q')?.trim().toLowerCase()
    if (q) lista = lista.filter((r) => r.nome.toLowerCase().includes(q) || (r.email ?? '').toLowerCase().includes(q))
    const projetoId = params.get('projeto_id')
    if (projetoId) {
      const doProjeto = new Set([tabelas.projetos.find((p) => p.id === projetoId)?.coordenadorId])
      const metas = new Set(tabelas.metas.filter((m) => m.projetoId === projetoId).map((m) => m.id))
      for (const e of tabelas.etapas.filter((e) => metas.has(e.metaId))) for (const rid of e.responsaveisIds ?? []) doProjeto.add(rid)
      lista = lista.filter((r) => doProjeto.has(r.id))
    }
    lista = [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }
  for (const [param, campo] of Object.entries(FILTROS)) {
    if (tabela === 'notificacoes' && param === 'projeto_id') continue
    if (tabela === 'responsaveis' && param === 'projeto_id') continue
    if (params.get(param)) lista = lista.filter((i) => i[campo] === params.get(param))
  }
  return lista
}

// Soma das deduções de uma rubrica-etapa (fatia). As deduções hoje são ligadas à FATIA (`rubricaEtapaId`),
// não mais direto à rubrica geral. Conta TODAS as deduções, pagas ou "a
// pagar" (é o que os cartões da aba Orçamento mostram como "Deduzido" — diferente da regra de
// `valorExecutado`, abaixo, que é só o que já foi efetivamente pago).
export function deduzidoDaRubricaEtapa(rubricaEtapaId) {
  return tabelas.deducoes
    .filter((d) => d.rubricaEtapaId === rubricaEtapaId && d.ativo !== false)
    .reduce((s, d) => s + Number(d.valor ?? 0), 0)
}

const rubricasEtapaDaRubrica = (rubricaId) => tabelas.rubricasEtapa.filter((re) => re.rubricaId === rubricaId)

// Soma das deduções ativas e PAGAS de uma rubrica, entre todas as suas fatias (rubricasEtapa) — mesma regra
// do DeducaoService real (_debitar_execucao/_estornar_execucao só mexem em valorExecutado quando
// ativo=true e PAGO). É o que Dashboard, Painel de Risco e o saldo do formulário de dedução usam.
function executadoDaRubrica(rubricaId) {
  const idsEtapa = new Set(rubricasEtapaDaRubrica(rubricaId).map((re) => re.id))
  return tabelas.deducoes
    .filter((d) => idsEtapa.has(d.rubricaEtapaId) && d.ativo !== false && d.situacaoFinanceira === 'PAGO')
    .reduce((s, d) => s + Number(d.valor ?? 0), 0)
}

// Devolve o registro como o backend: sem senha, com carimbos de data. Rubrica e projeto ganham
// `valorExecutado`/`saldoDisponivel` computados na hora (campos do backend real, RubricaService —
// ProjetoResponse só tem o id do financiador; ProjetoDetalhadoResponse (GET /projetos/{id}) acrescenta o
// objeto. `rubricasEtapa`, e a rubrica geral com `gastoTodasEtapas`/`saldoGeral`, são específicos da aba
// Orçamento nova (contam toda dedução lançada, não só paga — ver deduzidoDaRubricaEtapa acima).
export function ler(tabela, item) {
  // A senha (e o hash dela) nunca voltam na resposta — UsuarioResponse do backend garante o mesmo.
  const {
    senha: _senha,
    senhaHash: _senhaHash,
    todosOsProjetos: _todos,
    projetosAlertas: _marcados,
    receberAlertasSistema: _sistema,
    ...resto
  } = item
  const base = { criadoEm: '2026-09-01T10:00:00', atualizadoEm: '2026-09-01T10:00:00', ...resto }
  if (tabela === 'etapas') {
    // EtapaResponse devolve `responsaveis` (objetos completos); a lista de ids é só a ligação N–N do banco.
    const { responsaveisIds = [], ...etapa } = base
    return {
      ...etapa,
      responsaveis: responsaveisIds
        .map((rid) => achar('responsaveis', rid))
        .filter(Boolean)
        .map((r) => ler('responsaveis', r)),
    }
  }
  if (tabela === 'rubricasEtapa') {
    const deduzido = deduzidoDaRubricaEtapa(item.id)
    const orcado = Number(item.valorBase ?? 0) + Number(item.sobraRecebida ?? 0)
    return { ...base, orcado, deduzido, saldo: orcado - deduzido }
  }
  if (tabela === 'rubricas') {
    const valorExecutado = executadoDaRubrica(item.id)
    return {
      ...base,
      valorExecutado,
      saldoDisponivel: Number(item.valorOrcado ?? 0) - valorExecutado,
    }
  }
  if (tabela === 'projetos') {
    const valorExecutado = tabelas.rubricas.filter((r) => r.projetoId === item.id).reduce((s, r) => s + executadoDaRubrica(r.id), 0)
    return { ...base, valorExecutado, saldoDisponivel: Number(item.valorOrcado ?? 0) - valorExecutado }
  }
  return base
}

function detalharProjeto(projeto) {
  return {
    ...ler('projetos', projeto),
    financiador: projeto.financiadorId ? ler('financiadores', achar('financiadores', projeto.financiadorId)) : null,
    conta: projeto.contaId ? ler('contas', achar('contas', projeto.contaId)) : null,
    limiares: tabelas.limiares.filter((l) => l.projetoId === projeto.id).map((l) => ler('limiares', l)),
  }
}

// Não dá pra lançar (nem mudar uma dedução pra) uma fatia de etapa já encerrada — só reabrindo a etapa
// primeiro. Editar uma dedução que já pertencia a uma etapa encerrada SEM trocar a fatia continua permitido
// (corrigir um lançamento antigo não é "lançar uma dedução nela"); por isso só entra em ação quando o
// `rubricaEtapaId` é novo ou está mudando. `itemAtual`: o registro de antes, null ao criar.
function checarEtapaAberta(tabela, dados, itemAtual) {
  if (tabela !== 'deducoes' || !dados.rubricaEtapaId) return
  if (itemAtual && dados.rubricaEtapaId === itemAtual.rubricaEtapaId) return
  const fatia = achar('rubricasEtapa', dados.rubricaEtapaId)
  const etapa = fatia ? achar('etapasFinanceiro', fatia.etapaFinanceiroId) : null
  if (etapa?.status === 'encerrada') {
    throw new ApiError(409, `A Etapa ${etapa.numero} já foi encerrada — não é possível lançar uma dedução nela. Reabra a etapa primeiro.`)
  }
}

// RubricaService do backend: criar a rubrica, ou mudar o valor aprovado dela, gera ou recalcula uma fatia por etapa
// financeira do projeto (proporcional ao valor distribuído de cada etapa), sem tocar na sobra recebida.
export function dividirRubricaPorEtapas(rubrica, { preservarManual = true } = {}) {
  // Divisão manual: só reescala (mantém as proporções); se as etapas não batem mais com as fatias, ou `preservarManual` é falso,
  // volta ao automático e a rubrica deixa de ser "manual".
  if (preservarManual && ehManual(rubrica.id)) {
    const plano = planejarReescala(rubrica.id, rubrica.valorOrcado, rubrica.projetoId)
    if (plano) return aplicarPlano(rubrica, plano, true, novoIdDeFatia, agora)
  }
  const etapas = tabelas.etapasFinanceiro.filter((e) => e.projetoId === rubrica.projetoId)
  for (const f of dividirPorEtapas(Number(rubrica.valorOrcado) || 0, etapas)) {
    const existente = tabelas.rubricasEtapa.find((re) => re.rubricaId === rubrica.id && re.etapaFinanceiroId === f.etapaFinanceiroId)
    if (existente) Object.assign(existente, { valorBase: f.valorBase, ajustadoManualmente: false, atualizadoEm: agora() })
    else {
      tabelas.rubricasEtapa.push({
        id: novoIdDeFatia(),
        rubricaId: rubrica.id,
        etapaFinanceiroId: f.etapaFinanceiroId,
        valorBase: f.valorBase,
        sobraRecebida: 0,
        ajustadoManualmente: false,
        criadoEm: agora(),
        atualizadoEm: agora(),
      })
    }
  }
}
const novoIdDeFatia = () => `rubricasEtapa${++sequencia}`

// EtapaResponsavelService: só entram responsáveis que existem e estão ativos (ou já estavam ligados à etapa); 422 senão.
function checarResponsaveisDaEtapa(ids, etapaAtual) {
  if (!ids) return
  const atuais = new Set(etapaAtual?.responsaveisIds ?? [])
  for (const rid of ids) {
    const r = achar('responsaveis', rid)
    if (!r) throw new ApiError(422, `Responsável com ID '${rid}' não encontrado.`)
    if (r.ativo === false && !atuais.has(rid)) throw new ApiError(422, `Responsável '${r.nome}' está inativo e não pode ser associado.`)
  }
}

// ProjetoService: `coordenadorId` escolhe um responsável e o backend copia o nome para `coordenador`; null limpa os dois.
function aplicarCoordenador(dados) {
  if (!('coordenadorId' in dados)) return
  if (dados.coordenadorId) {
    const r = achar('responsaveis', dados.coordenadorId)
    if (!r) throw new ApiError(422, `Responsável coordenador com ID '${dados.coordenadorId}' não encontrado.`)
    dados.coordenador = r.nome
  } else {
    dados.coordenadorId = null
    if (!('coordenador' in dados)) dados.coordenador = null
  }
}

// Normaliza o que o ResponsavelService grava: nome sem espaços nas pontas, e-mail em minúsculas (ou null).
function normalizarResponsavel(dados) {
  if (typeof dados.nome === 'string') dados.nome = dados.nome.trim()
  if ('email' in dados) dados.email = dados.email ? String(dados.email).trim().toLowerCase() : null
}

export function crud(metodo, tabela, id, corpo, params) {
  const itens = tabelas[tabela]

  if (!id) {
    if (metodo === 'GET')
      return fatiar(
        listaVisivel(tabela, itens, params).map((i) => ler(tabela, i)),
        params
      )
    if (metodo === 'POST') {
      const dados = { ...PADROES[tabela], ...filtrarCampos(tabela, corpo) }
      validar(tabela, dados, { criando: true })
      checarPais(tabela, dados)
      checarEtapaAberta(tabela, dados, null)
      if (tabela === 'responsaveis') normalizarResponsavel(dados)
      if (tabela === 'etapas') checarResponsaveisDaEtapa(dados.responsaveisIds, null)
      if (tabela === 'projetos') aplicarCoordenador(dados)
      // Rubrica com divisão manual: valida antes de criar (soma 100%, etapas encerradas), como o RubricaService.
      let plano = null
      if (tabela === 'rubricas' && corpo?.fatias?.length) {
        if (!tabelas.etapasFinanceiro.some((e) => e.projetoId === dados.projetoId))
          throw new ApiError(422, 'O projeto não tem etapas financeiras para distribuir a rubrica.')
        plano = planejarManual(null, dados.valorOrcado, dados.projetoId, corpo.fatias)
      }
      const novo = { id: `${tabela[0]}${++sequencia}`, ...dados, criadoEm: agora(), atualizadoEm: agora() }
      itens.push(novo)
      if (tabela === 'rubricas') {
        if (plano) aplicarPlano(novo, plano, true, novoIdDeFatia, agora)
        else dividirRubricaPorEtapas(novo)
      }
      return ler(tabela, novo)
    }
  }

  const item = achar(tabela, id)
  if (!item) throw naoEncontrado()
  // Como o backend: financiador e projeto inativos respondem 404 em GET, PUT e DELETE (só a conta ainda abre). O caminho
  // de volta é `POST /{recurso}/{id}/reativar` (ver reativarRegistro).
  if (['financiadores', 'projetos'].includes(tabela) && item.ativo === false) throw naoEncontrado()
  if (metodo === 'GET') return tabela === 'projetos' ? detalharProjeto(item) : ler(tabela, item)
  if (metodo === 'PATCH' || metodo === 'PUT') {
    const dados = filtrarCampos(tabela, corpo)
    validar(tabela, { ...item, ...dados }, { criando: false, idAtual: id })
    checarPais(tabela, dados)
    if (tabela === 'usuarios' && dados.senha) dados.senha = undefined // a senha nunca volta
    // Depois de criado, só o próprio usuário muda o recebimento de alertas (preferências); o PUT do cadastro ignora o campo.
    if (tabela === 'usuarios') delete dados.receberAlertasEmail
    checarEtapaAberta(tabela, dados, item)
    if (tabela === 'responsaveis') normalizarResponsavel(dados)
    if (tabela === 'etapas' && 'responsaveisIds' in dados) {
      dados.responsaveisIds = dados.responsaveisIds ?? [] // `[]` tira todos; o backend só mexe quando o campo vem
      checarResponsaveisDaEtapa(dados.responsaveisIds, item)
    }
    if (tabela === 'projetos') aplicarCoordenador(dados)
    // Como o RubricaEtapaService real: mudar o valor-base sem dizer `ajustadoManualmente` marca a fatia como ajustada à mão.
    if (tabela === 'rubricasEtapa' && 'valorBase' in dados && !('ajustadoManualmente' in dados)) dados.ajustadoManualmente = true
    const valorMudou = tabela === 'rubricas' && 'valorOrcado' in dados && Number(dados.valorOrcado) !== Number(item.valorOrcado)
    // Rubrica: valida a divisão antes de gravar qualquer coisa (a rubrica não fica com o valor novo e a divisão recusada).
    let plano = null
    let voltarAoAutomatico = false
    if (tabela === 'rubricas') {
      const valorFinal = dados.valorOrcado ?? item.valorOrcado
      if (corpo?.fatias?.length) plano = planejarManual(item.id, valorFinal, item.projetoId, corpo.fatias)
      else if (corpo?.redistribuicaoAutomatica) voltarAoAutomatico = true
      else if (valorMudou && ehManual(item.id)) planejarReescala(item.id, valorFinal, item.projetoId)
    }
    const nomeAntigo = item.nome
    Object.assign(item, dados, { atualizadoEm: agora() })
    // Renomear um responsável atualiza o nome de coordenador dos projetos que ele coordena (ProjetoRepository).
    if (tabela === 'responsaveis' && item.nome !== nomeAntigo) {
      for (const p of tabelas.projetos) if (p.coordenadorId === item.id) p.coordenador = item.nome
    }
    if (tabela === 'rubricas') {
      if (plano) aplicarPlano(item, plano, true, novoIdDeFatia, agora)
      else if (voltarAoAutomatico) dividirRubricaPorEtapas(item, { preservarManual: false })
      else if (valorMudou) dividirRubricaPorEtapas(item)
    }
    return ler(tabela, item)
  }
  if (metodo === 'DELETE') {
    excluir(tabela, item)
    return null
  }
  throw new ApiError(405, 'Método não permitido.')
}

const remover = (tabela, predicado) => {
  tabelas[tabela] = tabelas[tabela].filter((i) => !predicado(i))
}

// Regras de exclusão dos services do backend: projetos, financiadores, rubricas, deduções e produtos são
// INATIVADOS (ativo=false); metas e etapas são excluídas de verdade; usuários passam a INATIVO.
export function excluir(tabela, item) {
  if (tabela === 'usuarios') {
    item.status = 'INATIVO'
    return
  }
  // ResponsavelService.excluir apaga o registro: as ligações com etapas (ON DELETE CASCADE) e a de coordenador (SET NULL)
  // se desfazem; o texto `coordenador` dos projetos fica como estava.
  if (tabela === 'responsaveis') {
    for (const e of tabelas.etapas) e.responsaveisIds = (e.responsaveisIds ?? []).filter((rid) => rid !== item.id)
    for (const p of tabelas.projetos) if (p.coordenadorId === item.id) p.coordenadorId = null
  }
  if (tabela === 'financiadores') {
    const vinculados = tabelas.projetos.filter((p) => p.financiadorId === item.id).length
    if (vinculados > 0) {
      throw new ApiError(
        409,
        `Não é possível excluir o financiador ${item.sigla ?? item.nome}: existem ${vinculados} projeto(s) vinculado(s) a ele.`
      )
    }
  }
  if (tabela === 'projetos') {
    const rubricasDoProjeto = tabelas.rubricas.filter((r) => r.projetoId === item.id).map((r) => r.id)
    const idsEtapaDoProjeto = new Set(tabelas.rubricasEtapa.filter((re) => rubricasDoProjeto.includes(re.rubricaId)).map((re) => re.id))
    if (tabelas.deducoes.some((d) => d.ativo !== false && idsEtapaDoProjeto.has(d.rubricaEtapaId))) {
      throw new ApiError(409, 'Não é permitido excluir um projeto com histórico de execução financeira. Altere o status para CANCELADO.')
    }
  }
  if (tabela === 'rubricas') {
    const idsEtapaDaRubrica = new Set(rubricasEtapaDaRubrica(item.id).map((re) => re.id))
    if (tabelas.deducoes.some((d) => d.ativo !== false && idsEtapaDaRubrica.has(d.rubricaEtapaId))) {
      throw new ApiError(
        409,
        'Não é possível excluir uma rubrica que já possui pagamentos lançados. Remova ou transfira os lançamentos primeiro.'
      )
    }
  }
  if (tabela === 'etapasFinanceiro') {
    if (temDeducoes(item.id)) throw new ApiError(409, 'Não é possível excluir uma etapa que já tem lançamentos.')
    remover('rubricasEtapa', (re) => re.etapaFinanceiroId === item.id) // as fatias das rubricas nessa etapa vão junto
  }
  // Meta e etapa agora são inativadas (ativo=false, como todo o resto), não mais apagadas de verdade — o
  // backend move pra uma "lixeira" com cascata (inativa metas/etapas/produtos/limiares dependentes e
  // renumera o que sobrou); o mock fica só com o essencial: a mesma trava de negócio e as etapas da meta
  // indo junto, mas sem a lixeira nem a renumeração automática.
  if (tabela === 'metas') {
    const entregues = tabelas.produtos.filter((p) => p.metaId === item.id && ['ENTREGUE', 'CONCLUIDO'].includes(p.status)).length
    if (entregues > 0) {
      throw new ApiError(409, `Não é permitido excluir esta meta pois ela possui ${entregues} produto(s) já entregue(s) ou concluído(s).`)
    }
    for (const e of tabelas.etapas) if (e.metaId === item.id) e.ativo = false
    for (const p of tabelas.produtos) if (p.metaId === item.id) p.ativo = false
  }
  if (tabela === 'etapas') {
    const produtosAtivos = tabelas.produtos.filter((p) => p.etapaId === item.id && p.ativo !== false).length
    if (produtosAtivos > 0) {
      throw new ApiError(409, `Não é permitido excluir esta etapa pois ela possui ${produtosAtivos} produto(s) vinculado(s).`)
    }
  }
  // Inativar o financiador inativa, em cascata, as contas ativas dele.
  if (tabela === 'financiadores') {
    for (const c of tabelas.contas) {
      if (c.financiadorId === item.id && c.ativo !== false) {
        c.ativo = false
        contasEmCascata.add(c.id)
      }
    }
  }
  if (['projetos', 'financiadores', 'contas', 'rubricas', 'deducoes', 'produtos', 'metas', 'etapas'].includes(tabela)) {
    item.ativo = false // soft delete
    return
  }
  remover(tabela, (i) => i.id === item.id)
}

export const fatiasDaEtapa = (etapaId) => tabelas.rubricasEtapa.filter((re) => re.etapaFinanceiroId === etapaId)
export const temDeducoes = (etapaId) => {
  const ids = new Set(fatiasDaEtapa(etapaId).map((re) => re.id))
  return tabelas.deducoes.some((d) => d.ativo !== false && ids.has(d.rubricaEtapaId))
}

// POST /financiadores|projetos|contas/{id}/reativar (ReativacaoService do backend): reaproveita as regras da lixeira. O projeto
// reativa também o financiador, se estiver inativo; o financiador reativa as contas que foram inativadas junto com ele; a conta
// exige o financiador ativo (400). Reativar um registro já ativo devolve o registro (200).
export function reativarRegistro(tabela, id) {
  const item = achar(tabela, id)
  if (!item) throw new ApiError(404, `${{ financiadores: 'Financiador', projetos: 'Projeto', contas: 'Conta' }[tabela]} não encontrado.`)
  if (item.ativo !== false) return tabela === 'projetos' ? detalharProjeto(item) : ler(tabela, item)

  if (tabela === 'contas') {
    const financiador = achar('financiadores', item.financiadorId)
    if (!financiador || financiador.ativo === false) {
      throw new ApiError(
        400,
        `Não é possível restaurar esta conta diretamente. Você precisa primeiro restaurar o Financiador '${financiador?.nome ?? 'desconhecido'}'.`
      )
    }
  }
  item.ativo = true
  item.atualizadoEm = agora()
  if (tabela === 'projetos' && item.financiadorId) {
    const financiador = achar('financiadores', item.financiadorId)
    if (financiador && financiador.ativo === false) financiador.ativo = true
  }
  if (tabela === 'financiadores') {
    for (const c of tabelas.contas) {
      if (c.financiadorId === item.id && contasEmCascata.has(c.id)) {
        c.ativo = true
        contasEmCascata.delete(c.id)
      }
    }
  }
  return tabela === 'projetos' ? detalharProjeto(item) : ler(tabela, item)
}
