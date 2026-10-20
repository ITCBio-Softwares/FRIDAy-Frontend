import { hashSenha, verificarSenha } from './senhas'
import { ApiError } from '../client'
import * as fixturesTeste from './fixtures'
import * as fixturesDemo from './fixturesDemo'

// Backend falso em memória, com as mesmas regras visíveis nos schemas do backend
// (src/schemas/*.py): só os campos conhecidos são aceitos (o Pydantic descarta o resto em
// silêncio), datas saem como DD/MM/AAAA, Decimal como texto, as listas são arrays paginados por
// skip/limit, editar é PUT e excluir inativa (ativo=false) projetos, financiadores, rubricas, deduções e
// produtos (como os services do backend). Duplicados dão 400; travas de exclusão dão 409. Como no backend,
// ainda NÃO existe /dashboard. O estado vale até recarregar a página.
// Qual conjunto de dados fictícios usar: o enxuto dos testes (padrão) ou o completo de demonstração
// (VITE_MOCK_DADOS=demo, ligado em .env.mock por `npm run dev:mock`) — ver src/api/mock/fixturesDemo.js.
const fx = import.meta.env.VITE_MOCK_DADOS === 'demo' ? fixturesDemo : fixturesTeste

// Latência simulada (ms). Os testes usam VITE_MOCK_LATENCIA_MS=0.
const LATENCIA_MS = Number(import.meta.env.VITE_MOCK_LATENCIA_MS ?? 300)

// Campos aceitos em POST/PUT de cada recurso (Create/Update do backend).
const CAMPOS = {
  financiadores: ['nome', 'sigla', 'descricao', 'site', 'logoUrl', 'ativo'],
  // `identificador` é o campo de verdade (schema do backend, um texto só); banco/agencia/numeroConta/
  // observacoes só existem aqui no mock — a leitura (`ler`, abaixo) compõe um a partir dos outros.
  contas: ['financiadorId', 'nome', 'identificador', 'banco', 'agencia', 'numeroConta', 'observacoes', 'ativo'],
  projetos: ['nome', 'apelido', 'coordenador', 'linkPasta', 'descricao', 'financiadorId', 'contaId', 'instituicao', 'dataInicio', 'dataFim', 'valorOrcado', 'status', 'ativo'],
  limiares: ['projetoId', 'nome', 'valor', 'carater', 'escopo', 'escopoId', 'cor', 'ativo'],
  // Entidade nova "Etapa Financeiro" (parcela do financiador) — diferente de `etapas` (cronograma), mais abaixo.
  etapasFinanceiro: ['projetoId', 'numero', 'dataInicio', 'dataFim', 'valorDistribuido', 'sobraRepassada', 'status', 'encerradaEm', 'encerradaPor'],
  // Fatia de uma rubrica geral numa etapa financeira — auto-gerada na maior parte do tempo (ver criarRubricasEtapa).
  rubricasEtapa: ['rubricaId', 'etapaFinanceiroId', 'valorBase', 'sobraRecebida', 'ajustadoManualmente'],
  rubricas: ['projetoId', 'contaId', 'nome', 'categoria', 'naturezaDespesa', 'dataInicio', 'dataConclusao', 'valorOrcado', 'gastoAnterior', 'observacao', 'ativo'],
  deducoes: [
    'rubricaEtapaId',
    'dataLancamento',
    'competencia',
    'valor',
    'itens',
    'situacaoFinanceira',
    'situacaoEnvio',
    'situacaoNotaFiscal',
    'notaFiscal',
    'justificativa',
    'observacao',
    'ativo',
  ],
  metas: ['projetoId', 'numero', 'titulo', 'objetivo', 'status'],
  etapas: ['metaId', 'numero', 'titulo', 'responsavel', 'responsaveis', 'dataInicioPrevista', 'dataFimPrevista', 'dataInicioReal', 'dataFimReal', 'status', 'descricao', 'acoes', 'justificativaAtraso'],
  produtos: ['projetoId', 'metaId', 'etapaId', 'titulo', 'status', 'dataInicioPrevista', 'dataEntregaPrevista', 'dataInicioReal', 'dataEntregaReal', 'linkPasta', 'ativo'],
  usuarios: ['nome', 'email', 'status', 'senha'],
  notificacoes: ['limiarId', 'intervaloNotificacao', 'ultimoEnvio', 'resolvido', 'resolvidoEm'],
}

// Obrigatórios ao criar e tamanho mínimo do texto.
const OBRIGATORIOS = {
  financiadores: { nome: 2 },
  contas: { financiadorId: 0, nome: 2 },
  projetos: { nome: 3 },
  limiares: { projetoId: 0, nome: 2, valor: 0, carater: 0 },
  etapasFinanceiro: { projetoId: 0, numero: 0, valorDistribuido: 0 },
  rubricasEtapa: { rubricaId: 0, etapaFinanceiroId: 0 },
  rubricas: { projetoId: 0, nome: 2 },
  deducoes: { rubricaEtapaId: 0 },
  metas: { projetoId: 0, numero: 0, titulo: 3 },
  etapas: { metaId: 0, numero: 0, titulo: 3 },
  produtos: { projetoId: 0, titulo: 3 },
  usuarios: { nome: 2, email: 0, senha: 8 },
  notificacoes: { limiarId: 0, intervaloNotificacao: 0 },
}

const UNICOS = { financiadores: ['nome'], projetos: ['nome', 'apelido'], usuarios: ['email'] }

const PADROES = {
  financiadores: { ativo: true },
  contas: { ativo: true },
  projetos: { ativo: true, instituicao: 'ITCBIO', status: ['EM_PROCESSO'], valorOrcado: 0 },
  limiares: { escopo: 'PROJETO', ativo: true },
  etapasFinanceiro: { sobraRepassada: 0, status: 'aberta', encerradaEm: null, encerradaPor: null },
  rubricasEtapa: { sobraRecebida: 0, ajustadoManualmente: false },
  rubricas: { ativo: true, gastoAnterior: 0 },
  deducoes: { ativo: true, situacaoFinanceira: 'A_PAGAR', itens: [] },
  metas: { status: 'A_INICIAR', ativo: true },
  etapas: { status: 'A_INICIAR', ativo: true },
  produtos: { metaId: null, etapaId: null, status: 'PLANEJADO', ativo: true },
  usuarios: { status: 'ATIVO' },
  notificacoes: { ultimoEnvio: null, resolvido: false, resolvidoEm: null },
}

const criarTabelas = () =>
  Object.fromEntries(Object.keys(CAMPOS).map((nome) => [nome, structuredClone(fx[nome])]))

let tabelas = criarTabelas()
let sequencia = 1000

// Volta o backend falso ao estado das fixtures (usado entre os testes automatizados).
export function reiniciarMock() {
  tabelas = criarTabelas()
  sequencia = 1000
}

const espera = () => new Promise((r) => setTimeout(r, LATENCIA_MS))
const achar = (tabela, id) => tabelas[tabela].find((i) => i.id === id)
const agora = () => new Date().toISOString().slice(0, 19)

// --- Formato de saída do backend --------------------------------------------------------------
const CHAVES_DECIMAL = new Set([
  'valorOrcado',
  'gastoAnterior',
  'valor',
  'valorExecutado',
  'totalExecutado',
  'saldoDisponivel',
  'valorDistribuido',
  'sobraRepassada',
  'saldoFinal',
  'sobraRecebida',
  'valorBase',
  'gastoTodasEtapas',
  'saldoGeral',
  'orcado',
  'deduzido',
  'saldo',
])
const BR = (iso) => iso.replace(/^(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1')

function comoBackend(valor, chave = '') {
  if (Array.isArray(valor)) return valor.map((v) => comoBackend(v, chave))
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, comoBackend(v, k)]))
  }
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}/.test(valor) && (chave.startsWith('data') || ['criadoEm', 'atualizadoEm', 'ultimoEnvio', 'resolvidoEm'].includes(chave))) {
    return valor.length > 10 ? `${BR(valor.slice(0, 10))} ${valor.slice(11, 19)}` : BR(valor)
  }
  if (CHAVES_DECIMAL.has(chave) && valor !== null && valor !== undefined) return Number(valor).toFixed(2)
  return valor
}

// As listas do backend são arrays paginados por skip/limit (limit máximo 500).
function fatiar(itens, params, limitePadrao = 100) {
  const skip = Number(params.get('skip')) || 0
  const limit = Math.min(Number(params.get('limit')) || limitePadrao, 500)
  return itens.slice(skip, skip + limit)
}

// --- Regras -----------------------------------------------------------------------------------
const naoEncontrado = () => new ApiError(404, 'Registro não encontrado.')

function filtrarCampos(tabela, corpo = {}) {
  return Object.fromEntries(Object.entries(corpo).filter(([k]) => CAMPOS[tabela].includes(k)))
}

function validar(tabela, dados, { criando, idAtual }) {
  const campos = {}
  const exigidos = OBRIGATORIOS[tabela]
  for (const [chave, minimo] of Object.entries(exigidos)) {
    const v = dados[chave]
    const ausente = v === undefined || v === null || v === ''
    if ((criando && ausente) || (!criando && chave in dados && ausente)) campos[chave] = 'Field required'
    else if (!ausente && typeof v === 'string' && v.trim().length < minimo) campos[chave] = `String should have at least ${minimo} characters`
  }
  if (tabela === 'notificacoes' && dados.intervaloNotificacao != null && !(Number(dados.intervaloNotificacao) > 0)) campos.intervaloNotificacao = 'Input should be greater than 0'
  if (tabela === 'deducoes' && dados.valor != null && Number(dados.valor) <= 0) campos.valor = 'Input should be greater than 0'
  if (tabela === 'usuarios' && dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) campos.email = 'value is not a valid email address'
  if (tabela === 'usuarios' && dados.senha && !campos.senha) {
    // validar_formato_senha do backend: 8+ caracteres, 1 maiúscula, 1 minúscula e 1 número.
    const faltas = []
    if (!/[A-Z]/.test(dados.senha)) faltas.push('ao menos 1 letra maiúscula')
    if (!/[a-z]/.test(dados.senha)) faltas.push('ao menos 1 letra minúscula')
    if (!/\d/.test(dados.senha)) faltas.push('ao menos 1 número')
    if (faltas.length > 0) campos.senha = `Value error, Formato de senha inválido: deve conter ${faltas.join(', ')}.`
  }
  if (Object.keys(campos).length > 0) throw new ApiError(422, 'Alguns campos estão inválidos.', campos)

  // Nome/apelido/e-mail repetidos: os services do backend respondem 400 com a mensagem no `detail`.
  for (const chave of UNICOS[tabela] ?? []) {
    const valor = dados[chave]
    if (valor && tabelas[tabela].some((i) => i.id !== idAtual && String(i[chave]).toLowerCase() === String(valor).toLowerCase())) {
      throw new ApiError(400, `Já existe um registro com este valor em "${chave}".`)
    }
  }
}

// Registros-pai que têm de existir (404 com a mensagem dos services do backend).
const PAIS = {
  contas: { financiadorId: ['financiadores', 'Financiador'] },
  projetos: { financiadorId: ['financiadores', 'Órgão financiador'], contaId: ['contas', 'Conta'] },
  limiares: { projetoId: ['projetos', 'Projeto'] },
  etapasFinanceiro: { projetoId: ['projetos', 'Projeto'] },
  rubricasEtapa: { rubricaId: ['rubricas', 'Rubrica'], etapaFinanceiroId: ['etapasFinanceiro', 'Etapa financeira'] },
  rubricas: { projetoId: ['projetos', 'Projeto'], contaId: ['contas', 'Conta'] },
  deducoes: { rubricaEtapaId: ['rubricasEtapa', 'Rubrica (fatia da etapa)'] },
  metas: { projetoId: ['projetos', 'Projeto'] },
  etapas: { metaId: ['metas', 'Meta'] },
  produtos: { projetoId: ['projetos', 'Projeto'], metaId: ['metas', 'Meta'], etapaId: ['etapas', 'Etapa'] },
}

function checarPais(tabela, dados) {
  for (const [chave, [tabelaPai, rotulo]] of Object.entries(PAIS[tabela] ?? {})) {
    if (dados[chave] && !achar(tabelaPai, dados[chave])) {
      throw new ApiError(404, `${rotulo} com ID '${dados[chave]}' não encontrado(a).`)
    }
  }
}

// Filtros de consulta que os routers aceitam e o que as listas escondem por padrão: rubricas e deduções
// só trazem as ativas (apenas_ativas=true é o padrão); as demais trazem tudo (o front esconde as inativas).
const FILTROS = {
  projeto_id: 'projetoId',
  meta_id: 'metaId',
  etapa_id: 'etapaId',
  rubrica_id: 'rubricaId',
  financiador_id: 'financiadorId',
  instituicao: 'instituicao',
  conta_id: 'contaId',
  etapa_financeiro_id: 'etapaFinanceiroId',
  rubrica_etapa_id: 'rubricaEtapaId',
}

function listaVisivel(tabela, itens, params) {
  let lista = itens
  if ((tabela === 'rubricas' || tabela === 'deducoes') && params.get('apenas_ativas') !== 'false') lista = lista.filter((i) => i.ativo !== false)
  if (params.get('apenas_ativos') === 'true') lista = lista.filter((i) => (i.ativo ?? i.status === 'ATIVO') !== false)
  if (tabela === 'notificacoes') {
    if (params.get('resolvido')) lista = lista.filter((i) => String(i.resolvido) === params.get('resolvido'))
    if (params.get('limiar_id')) lista = lista.filter((i) => i.limiarId === params.get('limiar_id'))
  }
  for (const [param, campo] of Object.entries(FILTROS)) {
    if (params.get(param)) lista = lista.filter((i) => i[campo] === params.get(param))
  }
  return lista
}

// Soma das deduções de uma rubrica-etapa (fatia). As deduções hoje são ligadas à FATIA (`rubricaEtapaId`),
// não mais direto à rubrica geral — ver Adaptação do Financeiro.md. Conta TODAS as deduções, pagas ou "a
// pagar" (é o que os cartões da aba Orçamento mostram como "Deduzido" — diferente da regra de
// `valorExecutado`, abaixo, que é só o que já foi efetivamente pago).
function deduzidoDaRubricaEtapa(rubricaEtapaId) {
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
function ler(tabela, item) {
  // A senha (e o hash dela) nunca voltam na resposta — UsuarioResponse do backend garante o mesmo.
  const { senha: _senha, senhaHash: _senhaHash, ...resto } = item
  const base = { criadoEm: '2026-09-01T10:00:00', atualizadoEm: '2026-09-01T10:00:00', ...resto }
  if (tabela === 'rubricasEtapa') {
    const deduzido = deduzidoDaRubricaEtapa(item.id)
    const orcado = Number(item.valorBase ?? 0) + Number(item.sobraRecebida ?? 0)
    return { ...base, orcado, deduzido, saldo: orcado - deduzido }
  }
  if (tabela === 'rubricas') {
    const valorExecutado = executadoDaRubrica(item.id)
    const gastoTodasEtapas = rubricasEtapaDaRubrica(item.id).reduce((s, re) => s + deduzidoDaRubricaEtapa(re.id), 0)
    return {
      ...base,
      valorExecutado,
      saldoDisponivel: Number(item.valorOrcado ?? 0) - valorExecutado,
      gastoTodasEtapas,
      saldoGeral: Number(item.valorOrcado ?? 0) - gastoTodasEtapas,
    }
  }
  if (tabela === 'projetos') {
    const valorExecutado = tabelas.rubricas
      .filter((r) => r.projetoId === item.id)
      .reduce((s, r) => s + executadoDaRubrica(r.id), 0)
    return { ...base, valorExecutado, saldoDisponivel: Number(item.valorOrcado ?? 0) - valorExecutado }
  }
  if (tabela === 'contas') {
    // `identificador` é o único campo que existe de verdade (schema do backend); banco/agencia/numeroConta/
    // observacoes são só da seed do mock, pra ficar mais fácil de editar — nunca saem da resposta.
    const { banco, agencia, numeroConta, observacoes, ...contaBase } = base
    const partes = [banco, agencia ? `Ag. ${agencia}` : null, numeroConta ? `CC ${numeroConta}` : null, observacoes].filter(Boolean)
    return partes.length > 0 ? { ...contaBase, identificador: partes.join(' · ') } : contaBase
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

// `senha` nunca é guardada: vira `senhaHash` (ver hashSenha acima) antes de entrar na tabela, tanto ao
// criar quanto ao editar — mesma regra do UsuarioService real ("gera um novo hash Bcrypt" na atualização).
async function trocarSenhaPorHash(dados) {
  if (dados.senha) {
    dados.senhaHash = await hashSenha(dados.senha)
    delete dados.senha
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

async function crud(metodo, tabela, id, corpo, params) {
  const itens = tabelas[tabela]

  if (!id) {
    if (metodo === 'GET') return fatiar(listaVisivel(tabela, itens, params).map((i) => ler(tabela, i)), params)
    if (metodo === 'POST') {
      const dados = { ...PADROES[tabela], ...filtrarCampos(tabela, corpo) }
      validar(tabela, dados, { criando: true })
      checarPais(tabela, dados)
      if (tabela === 'usuarios') await trocarSenhaPorHash(dados)
      checarEtapaAberta(tabela, dados, null)
      const novo = { id: `${tabela[0]}${++sequencia}`, ...dados, criadoEm: agora(), atualizadoEm: agora() }
      itens.push(novo)
      return ler(tabela, novo)
    }
  }

  const item = achar(tabela, id)
  if (!item) throw naoEncontrado()
  if (metodo === 'GET') return tabela === 'projetos' ? detalharProjeto(item) : ler(tabela, item)
  if (metodo === 'PATCH' || metodo === 'PUT') {
    const dados = filtrarCampos(tabela, corpo)
    validar(tabela, { ...item, ...dados }, { criando: false, idAtual: id })
    checarPais(tabela, dados)
    if (tabela === 'usuarios') await trocarSenhaPorHash(dados)
    checarEtapaAberta(tabela, dados, item)
    Object.assign(item, dados, { atualizadoEm: agora() })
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
function excluir(tabela, item) {
  if (tabela === 'usuarios') {
    item.status = 'INATIVO'
    return
  }
  if (tabela === 'financiadores') {
    const vinculados = tabelas.projetos.filter((p) => p.financiadorId === item.id).length
    if (vinculados > 0) {
      throw new ApiError(409, `Não é possível excluir o financiador ${item.sigla ?? item.nome}: existem ${vinculados} projeto(s) vinculado(s) a ele.`)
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
      throw new ApiError(409, 'Não é possível excluir uma rubrica que já possui pagamentos deduzidos. Remova ou transfira as deduções primeiro.')
    }
  }
  if (tabela === 'etapasFinanceiro') {
    if (temDeducoes(item.id)) throw new ApiError(409, 'Não é possível excluir uma etapa que já tem deduções lançadas.')
    remover('rubricasEtapa', (re) => re.etapaFinanceiroId === item.id) // as fatias das rubricas nessa etapa vão junto
  }
  // Meta e etapa agora são inativadas (ativo=false, como todo o resto), não mais apagadas de verdade — o
  // backend move pra uma "lixeira" com cascata (inativa metas/etapas/produtos/limiares dependentes e
  // renumera o que sobrou); o mock fica só com o essencial: a mesma trava de negócio e as etapas da meta
  // indo junto, mas sem a lixeira nem a renumeração automática (ver docs/TODO.md).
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
  if (['projetos', 'financiadores', 'contas', 'rubricas', 'deducoes', 'produtos', 'metas', 'etapas'].includes(tabela)) {
    item.ativo = false // soft delete
    return
  }
  remover(tabela, (i) => i.id === item.id)
}

// Encerrar/reabrir etapa financeira: únicas rotas que não são CRUD genérico (ver proposta em
// docs/PROPOSTA_ROTAS_FINANCEIRO.md). Repassa o saldo ATUAL de cada rubrica (orçado da etapa − deduzido,
// pode ser negativo — reduz a etapa seguinte, mesma convenção do documento) pra `sobraRecebida` da fatia
// correspondente na próxima etapa (mesma rubrica), pulando as marcadas `ajustadoManualmente`.
function proximaEtapa(etapaFinanceiroId) {
  const atual = achar('etapasFinanceiro', etapaFinanceiroId)
  const doProjeto = tabelas.etapasFinanceiro.filter((ef) => ef.projetoId === atual.projetoId).sort((a, b) => a.numero - b.numero)
  return doProjeto.find((ef) => ef.numero === atual.numero + 1) ?? null
}

const arredondar = (v) => Math.round(v * 100) / 100
const saldoAtualDaFatia = (re) => Number(re.valorBase ?? 0) + Number(re.sobraRecebida ?? 0) - deduzidoDaRubricaEtapa(re.id)
const fatiasDaEtapa = (etapaId) => tabelas.rubricasEtapa.filter((re) => re.etapaFinanceiroId === etapaId)
const temDeducoes = (etapaId) => {
  const ids = new Set(fatiasDaEtapa(etapaId).map((re) => re.id))
  return tabelas.deducoes.some((d) => d.ativo !== false && ids.has(d.rubricaEtapaId))
}

// Encerra a etapa: registra o saldo final (soma do saldo de cada rubrica nela) e, se houver próxima etapa e a
// pessoa pediu (`repassar`), soma `distribuicao` ([{ rubricaId, valor }]) às fatias da próxima — a soma dos
// valores tem que fechar com o saldo (pode ser igual entre as rubricas ou editada à mão, decisão da tela).
// Sem corpo, repassa o saldo de cada rubrica para a mesma rubrica na etapa seguinte. Última etapa: nada a
// repassar; o saldo fica registrado como saldo final do projeto (`saldoFinal`).
function encerrarEtapaFinanceiro(id, corpo = {}) {
  const etapa = achar('etapasFinanceiro', id)
  if (!etapa) throw naoEncontrado()
  if (etapa.status === 'encerrada') throw new ApiError(400, 'Esta etapa já está encerrada.')
  const seguinte = proximaEtapa(id)
  const fatias = fatiasDaEtapa(id)
  const saldoTotal = arredondar(fatias.reduce((s, re) => s + saldoAtualDaFatia(re), 0))

  const repassar = seguinte ? corpo.repassar !== false : false
  let repasse = []
  if (repassar) {
    repasse = corpo.distribuicao ?? fatias.map((re) => ({ rubricaId: re.rubricaId, valor: arredondar(saldoAtualDaFatia(re)) }))
    const soma = arredondar(repasse.reduce((s, r) => s + Number(r.valor ?? 0), 0))
    if (Math.abs(soma - saldoTotal) > 0.01) {
      throw new ApiError(400, `A distribuição do saldo precisa somar ${saldoTotal.toFixed(2)} (soma recebida: ${soma.toFixed(2)}).`)
    }
    for (const r of repasse) {
      const alvo = tabelas.rubricasEtapa.find((x) => x.etapaFinanceiroId === seguinte.id && x.rubricaId === r.rubricaId)
      if (!alvo) throw new ApiError(400, 'Uma das rubricas não tem fatia na etapa seguinte.')
      alvo.sobraRecebida = arredondar(Number(alvo.sobraRecebida ?? 0) + Number(r.valor ?? 0))
    }
  }

  Object.assign(etapa, {
    status: 'encerrada',
    sobraRepassada: repassar ? saldoTotal : 0,
    saldoFinal: saldoTotal,
    repasse,
    encerradaEm: agora(),
    encerradaPor: 'Usuário Financeiro (mock)',
  })
  return ler('etapasFinanceiro', etapa)
}

// Reabre a etapa e desfaz o repasse que ela fez. Sem escolha de cascata (o backend real não aceita corpo
// nem pergunta): se a seguinte também estiver encerrada, reabre ela primeiro, sempre — mesmo que já tenha
// deduções lançadas em cima do repasse (o backend real também não bloqueia esse caso).
function reabrirEtapaFinanceiro(id) {
  const etapa = achar('etapasFinanceiro', id)
  if (!etapa) throw naoEncontrado()
  if (etapa.status !== 'encerrada') throw new ApiError(400, 'Esta etapa não está encerrada.')
  const seguinte = proximaEtapa(id)
  if (seguinte?.status === 'encerrada') reabrirEtapaFinanceiro(seguinte.id)
  // Desfaz o repasse: tira de volta, das fatias da etapa seguinte, o que ESTA etapa tinha somado — sem deixar
  // negativo (se a seguinte já tiver sido reduzida por outro ajuste, o desfazimento só zera, não inverte).
  const repasse = etapa.repasse ?? fatiasDaEtapa(id).map((re) => ({ rubricaId: re.rubricaId, valor: Number(etapa.sobraRepassada) ? saldoAtualDaFatia(re) : 0 }))
  if (seguinte) {
    for (const r of repasse) {
      const alvo = tabelas.rubricasEtapa.find((x) => x.etapaFinanceiroId === seguinte.id && x.rubricaId === r.rubricaId)
      if (alvo) alvo.sobraRecebida = Math.max(0, arredondar(Number(alvo.sobraRecebida ?? 0) - Number(r.valor ?? 0)))
    }
  }
  Object.assign(etapa, { status: 'aberta', sobraRepassada: 0, saldoFinal: null, repasse: [], encerradaEm: null, encerradaPor: null })
  return ler('etapasFinanceiro', etapa)
}

// Devolve à etapa anterior (a que encerrou e repassou) o saldo negativo que uma fatia recebeu dela — pra quando
// a pessoa decide que o estouro de orçamento fica registrado na etapa que o causou, em vez de reduzir a etapa
// seguinte. Só vale para `sobraRecebida` negativa (devolver uma sobra positiva poderia deixar a fatia sem
// orçamento pro que já foi deduzido nela, então essa ação não existe). Zera a `sobraRecebida` aqui e também o
// valor correspondente no `repasse` guardado na etapa anterior, pra reabri-la depois não descontar de novo.
function devolverSaldoNegativo(rubricaEtapaId) {
  const fatia = achar('rubricasEtapa', rubricaEtapaId)
  if (!fatia) throw naoEncontrado()
  if (Number(fatia.sobraRecebida ?? 0) >= 0) {
    throw new ApiError(400, 'Esta fatia não tem saldo negativo herdado de outra etapa para devolver.')
  }
  const etapa = achar('etapasFinanceiro', fatia.etapaFinanceiroId)
  if (etapa.status === 'encerrada') {
    throw new ApiError(409, `A Etapa ${etapa.numero} já foi encerrada — reabra-a antes de devolver o saldo recebido.`)
  }
  const anterior = tabelas.etapasFinanceiro.find((ef) => ef.projetoId === etapa.projetoId && ef.numero === etapa.numero - 1)
  if (anterior?.repasse) anterior.repasse = anterior.repasse.map((r) => (r.rubricaId === fatia.rubricaId ? { ...r, valor: 0 } : r))
  fatia.sobraRecebida = 0
  return ler('rubricasEtapa', fatia)
}

// Rotas com mais de uma palavra usam kebab-case na URL (como o resto da API), mas a tabela interna é
// camelCase (como todo o resto do código). Só precisa listar as que divergem.
const TABELA_DA_ROTA = { 'etapas-financeiro': 'etapasFinanceiro', 'rubricas-etapa': 'rubricasEtapa' }

export async function tratar(metodo, caminho, corpo) {
  await espera()
  const [rota, consulta = ''] = caminho.split('?')
  const params = new URLSearchParams(consulta)
  const [recursoNaUrl, id, acao] = rota.split('/').filter(Boolean)
  const recurso = TABELA_DA_ROTA[recursoNaUrl] ?? recursoNaUrl

  if (recurso === 'health') return { status: 'ok', bancoDados: 'conectado', ambiente: 'mock' }

  // POST /login (proposto — ver docs/PROPOSTA_ROTAS_AUTH.md; o backend real tem os schemas UsuarioLogin/
  // TokenResponse e as primitivas de hash/JWT em src/core/security.py, mas nenhum router os usa ainda).
  if (recurso === 'login' && metodo === 'POST') {
    const email = String(corpo?.email ?? '').trim().toLowerCase()
    const senha = String(corpo?.senha ?? '')
    const usuario = tabelas.usuarios.find((u) => u.email.toLowerCase() === email)
    const senhaOk = await verificarSenha(senha, usuario?.senhaHash)
    if (!usuario || !senhaOk) throw new ApiError(401, 'E-mail ou senha incorretos.')
    if (usuario.status !== 'ATIVO') throw new ApiError(403, 'Este usuário está inativo. Fale com um administrador.')
    return comoBackend({ token: `mock-token-${usuario.id}`, usuario: ler('usuarios', usuario) })
  }

  if (recurso === 'etapasFinanceiro' && id && acao === 'encerrar' && metodo === 'POST') return comoBackend(encerrarEtapaFinanceiro(id, corpo))
  if (recurso === 'etapasFinanceiro' && id && acao === 'reabrir' && metodo === 'POST') return comoBackend(reabrirEtapaFinanceiro(id))
  if (recurso === 'rubricasEtapa' && id && acao === 'devolver-saldo-negativo' && metodo === 'POST') return comoBackend(devolverSaldoNegativo(id))

  // GET /rubricas/{id}/dados-financeiros e /projetos/{id}/dados-financeiros (FinanceiroService do backend):
  // orçado, total executado (só deduções ativas e PAGO), saldo e porcentagem executada (2 casas).
  if ((recurso === 'rubricas' || recurso === 'projetos') && id && acao === 'dados-financeiros' && metodo === 'GET') {
    const item = tabelas[recurso].find((x) => x.id === id && x.ativo !== false)
    if (!item) throw naoEncontrado()
    const lido = ler(recurso, item)
    const orcado = Number(item.valorOrcado ?? 0)
    const executado = Number(lido.valorExecutado)
    return comoBackend({
      valorOrcado: orcado,
      totalExecutado: executado,
      saldo: orcado - executado,
      porcentagemExecutada: orcado > 0 ? Math.round((executado / orcado) * 10000) / 100 : 0,
    })
  }

  if (tabelas[recurso]) return comoBackend(await crud(metodo, recurso, id, corpo, params))

  throw new ApiError(404, `Rota inexistente no mock: ${metodo} ${caminho}`)
}
