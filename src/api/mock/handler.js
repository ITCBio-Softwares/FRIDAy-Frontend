import { ApiError } from '../client'
import * as fx from './fixtures'

// Backend falso em memória, com as mesmas regras visíveis nos schemas do backend
// (src/schemas/*.py): só os campos conhecidos são aceitos (o Pydantic descarta o resto em
// silêncio), datas saem como DD/MM/AAAA, Decimal como texto, as listas são arrays paginados por
// skip/limit, editar é PUT e excluir inativa (ativo=false) projetos, financiadores, rubricas, deduções e
// produtos (como os services do backend). Duplicados dão 400; travas de exclusão dão 409. Como no backend,
// ainda NÃO existe /dashboard. O estado vale até recarregar a página.
// Latência simulada (ms). Os testes usam VITE_MOCK_LATENCIA_MS=0.
const LATENCIA_MS = Number(import.meta.env.VITE_MOCK_LATENCIA_MS ?? 300)

// Campos aceitos em POST/PUT de cada recurso (Create/Update do backend).
const CAMPOS = {
  financiadores: ['nome', 'sigla', 'descricao', 'site', 'logoUrl', 'ativo'],
  projetos: ['nome', 'apelido', 'coordenador', 'linkPasta', 'descricao', 'financiadorId', 'instituicao', 'dataInicio', 'dataFim', 'valorOrcado', 'status', 'ativo'],
  limiares: ['projetoId', 'nome', 'valor', 'carater', 'escopo', 'escopoId', 'cor', 'ativo'],
  rubricas: ['projetoId', 'nome', 'categoria', 'naturezaDespesa', 'dataInicio', 'dataConclusao', 'valorOrcado', 'gastoAnterior', 'observacao', 'ativo'],
  deducoes: [
    'rubricaId',
    'dataLancamento',
    'competencia',
    'valor',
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
  projetos: { nome: 3 },
  limiares: { projetoId: 0, nome: 2, valor: 0, carater: 0 },
  rubricas: { projetoId: 0, nome: 2 },
  deducoes: { rubricaId: 0, valor: 0 },
  metas: { projetoId: 0, numero: 0, titulo: 3 },
  etapas: { metaId: 0, numero: 0, titulo: 3 },
  produtos: { projetoId: 0, titulo: 3 },
  usuarios: { nome: 2, email: 0, senha: 8 },
  notificacoes: { limiarId: 0, intervaloNotificacao: 0 },
}

const UNICOS = { financiadores: ['nome'], projetos: ['nome', 'apelido'], usuarios: ['email'] }

const PADROES = {
  financiadores: { ativo: true },
  projetos: { ativo: true, instituicao: 'ITCBIO', status: ['EM_PROCESSO'], valorOrcado: 0 },
  limiares: { escopo: 'PROJETO', ativo: true },
  rubricas: { ativo: true, gastoAnterior: 0 },
  deducoes: { ativo: true, situacaoFinanceira: 'A_PAGAR' },
  metas: { status: 'A_INICIAR' },
  etapas: { status: 'A_INICIAR' },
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
const CHAVES_DECIMAL = new Set(['valorOrcado', 'gastoAnterior', 'valor', 'valorExecutado', 'saldoDisponivel'])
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
  projetos: { financiadorId: ['financiadores', 'Órgão financiador'] },
  limiares: { projetoId: ['projetos', 'Projeto'] },
  notificacoes: { limiarId: ['limiares', 'Limiar'] },
  rubricas: { projetoId: ['projetos', 'Projeto'] },
  deducoes: { rubricaId: ['rubricas', 'Rubrica'] },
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
const FILTROS = { projeto_id: 'projetoId', meta_id: 'metaId', etapa_id: 'etapaId', rubrica_id: 'rubricaId', financiador_id: 'financiadorId', instituicao: 'instituicao' }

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

// Soma das deduções ativas e PAGAS de uma rubrica — mesma regra do DeducaoService real
// (_debitar_execucao/_estornar_execucao só mexem em valorExecutado quando ativo=true e PAGO).
function executadoDaRubrica(rubricaId) {
  return tabelas.deducoes
    .filter((d) => d.rubricaId === rubricaId && d.ativo !== false && d.situacaoFinanceira === 'PAGO')
    .reduce((s, d) => s + Number(d.valor ?? 0), 0)
}

// Devolve o registro como o backend: sem senha, com carimbos de data. Rubrica e projeto ganham
// `valorExecutado`/`saldoDisponivel` computados na hora (campos novos do backend real, RubricaService —
// ProjetoResponse só tem o id do financiador; ProjetoDetalhadoResponse (GET /projetos/{id}) acrescenta o objeto.
function ler(tabela, item) {
  const { senha: _senha, ...resto } = item
  const base = { criadoEm: '2026-09-01T10:00:00', atualizadoEm: '2026-09-01T10:00:00', ...resto }
  if (tabela === 'rubricas') {
    const valorExecutado = executadoDaRubrica(item.id)
    return { ...base, valorExecutado, saldoDisponivel: Number(item.valorOrcado ?? 0) - valorExecutado }
  }
  if (tabela === 'projetos') {
    const valorExecutado = tabelas.rubricas
      .filter((r) => r.projetoId === item.id)
      .reduce((s, r) => s + executadoDaRubrica(r.id), 0)
    return { ...base, valorExecutado, saldoDisponivel: Number(item.valorOrcado ?? 0) - valorExecutado }
  }
  return base
}

function detalharProjeto(projeto) {
  return {
    ...ler('projetos', projeto),
    financiador: projeto.financiadorId ? ler('financiadores', achar('financiadores', projeto.financiadorId)) : null,
    limiares: tabelas.limiares.filter((l) => l.projetoId === projeto.id).map((l) => ler('limiares', l)),
  }
}

function crud(metodo, tabela, id, corpo, params) {
  const itens = tabelas[tabela]

  if (!id) {
    if (metodo === 'GET') return fatiar(listaVisivel(tabela, itens, params).map((i) => ler(tabela, i)), params)
    if (metodo === 'POST') {
      const dados = { ...PADROES[tabela], ...filtrarCampos(tabela, corpo) }
      validar(tabela, dados, { criando: true })
      checarPais(tabela, dados)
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
    if (tabela === 'usuarios' && dados.senha) dados.senha = undefined // a senha nunca volta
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
    if (tabelas.deducoes.some((d) => d.ativo !== false && rubricasDoProjeto.includes(d.rubricaId))) {
      throw new ApiError(409, 'Não é permitido excluir um projeto com histórico de execução financeira. Altere o status para CANCELADO.')
    }
  }
  if (tabela === 'rubricas' && tabelas.deducoes.some((d) => d.ativo !== false && d.rubricaId === item.id)) {
    throw new ApiError(409, 'Não é possível excluir uma rubrica que já possui pagamentos deduzidos. Remova ou transfira as deduções primeiro.')
  }
  if (tabela === 'metas') {
    const entregues = tabelas.produtos.filter((p) => p.metaId === item.id && ['ENTREGUE', 'CONCLUIDO'].includes(p.status)).length
    if (entregues > 0) {
      throw new ApiError(409, `Não é permitido excluir esta meta pois ela possui ${entregues} produto(s) já entregue(s) ou concluído(s).`)
    }
    const etapasDaMeta = tabelas.etapas.filter((e) => e.metaId === item.id).map((e) => e.id)
    for (const p of tabelas.produtos) {
      if (p.metaId === item.id) p.metaId = null
      if (etapasDaMeta.includes(p.etapaId)) p.etapaId = null
    }
    remover('etapas', (e) => e.metaId === item.id)
  }
  if (tabela === 'etapas') {
    for (const p of tabelas.produtos) if (p.etapaId === item.id) p.etapaId = null
  }
  if (['projetos', 'financiadores', 'rubricas', 'deducoes', 'produtos'].includes(tabela)) {
    item.ativo = false // soft delete
    return
  }
  remover(tabela, (i) => i.id === item.id)
}
export async function tratar(metodo, caminho, corpo) {
  await espera()
  const [rota, consulta = ''] = caminho.split('?')
  const params = new URLSearchParams(consulta)
  const [recurso, id] = rota.split('/').filter(Boolean)

  if (recurso === 'health') return { status: 'ok', bancoDados: 'conectado', ambiente: 'mock' }


  if (tabelas[recurso]) return comoBackend(crud(metodo, recurso, id, corpo, params))

  throw new ApiError(404, `Rota inexistente no mock: ${metodo} ${caminho}`)
}
