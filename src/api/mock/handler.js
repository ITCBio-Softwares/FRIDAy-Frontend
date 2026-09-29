import { ApiError } from '../client'
import * as fx from './fixtures'

// Backend falso em memória, com as mesmas regras visíveis nos schemas do backend
// (src/schemas/*.py): só os campos conhecidos são aceitos (o Pydantic descarta o resto em
// silêncio), meta/etapa são numeradas automaticamente, datas saem como DD/MM/AAAA, Decimal como
// texto e as listas vêm paginadas ({ items, total, page, size, pages }). O estado vale até
// recarregar a página. Serve para desenvolver loading, erro e formulários antes de o backend
// ter os routers prontos.
// Latência simulada (ms). Os testes usam VITE_MOCK_LATENCIA_MS=0.
const LATENCIA_MS = Number(import.meta.env.VITE_MOCK_LATENCIA_MS ?? 300)

// Campos aceitos em POST/PATCH de cada recurso (Create/Update do backend).
const CAMPOS = {
  escopos: ['nome', 'descricao', 'ativo'],
  financiadores: ['nome', 'sigla', 'descricao', 'site', 'ativo'],
  projetos: ['nome', 'apelido', 'coordenador', 'linkPasta', 'descricao', 'financiadorId', 'escopoId', 'dataInicio', 'dataFim', 'valorOrcado', 'status', 'ativo'],
  limiares: ['projetoId', 'tipo', 'nivel', 'diasAntecedencia', 'porcentagem', 'entidade', 'mensagem', 'ativo'],
  rubricas: ['projetoId', 'nome', 'categoria', 'naturezaDespesa', 'dataInicio', 'dataConclusao', 'valorPrevisto', 'gastoAnterior', 'observacao', 'ativo'],
  deducoes: ['rubricaId', 'dataLancamento', 'competencia', 'valor', 'statusFinanceiro', 'notaFiscal', 'observacao', 'ativo'],
  metas: ['projetoId', 'numero', 'titulo', 'objetivo', 'status'],
  etapas: ['metaId', 'numero', 'titulo', 'responsavel', 'dataInicioPrevista', 'dataFimPrevista', 'dataInicioReal', 'dataFimReal', 'status', 'descricao', 'acoes', 'justificativaAtraso'],
  produtos: ['metaId', 'etapaId', 'titulo', 'prioridade', 'status', 'dataInicioPrevista', 'dataEntregaPrevista', 'dataInicioReal', 'dataEntregaReal', 'linkPasta', 'ativo'],
  usuarios: ['nome', 'email', 'status', 'senha'],
}

// Obrigatórios ao criar e tamanho mínimo do texto.
const OBRIGATORIOS = {
  escopos: { nome: 2 },
  financiadores: { nome: 2 },
  projetos: { nome: 3 },
  limiares: { projetoId: 0, tipo: 0 },
  rubricas: { projetoId: 0, nome: 2 },
  deducoes: { rubricaId: 0, valor: 0 },
  metas: { projetoId: 0, titulo: 3 },
  etapas: { metaId: 0, titulo: 3 },
  produtos: { metaId: 0, titulo: 3 },
  usuarios: { nome: 2, email: 0, senha: 6 },
}

const UNICOS = { escopos: ['nome'], financiadores: ['nome'], projetos: ['nome', 'apelido'], usuarios: ['email'] }

const PADROES = {
  escopos: { ativo: true },
  financiadores: { ativo: true },
  projetos: { ativo: true, status: ['EM_PROCESSO'], valorOrcado: 0 },
  limiares: { nivel: 'ATENCAO', ativo: true },
  rubricas: { ativo: true, gastoAnterior: 0 },
  deducoes: { ativo: true, statusFinanceiro: 'PAGO' },
  metas: { status: 'A_INICIAR' },
  etapas: { status: 'A_INICIAR' },
  produtos: { prioridade: 'MEDIA', status: 'PLANEJADO', ativo: true },
  usuarios: { status: 'ATIVO' },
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
const CHAVES_DECIMAL = new Set(['valorOrcado', 'valorPrevisto', 'gastoAnterior', 'valor', 'porcentagem'])
const BR = (iso) => iso.replace(/^(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1')

function comoBackend(valor, chave = '') {
  if (Array.isArray(valor)) return valor.map((v) => comoBackend(v, chave))
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, comoBackend(v, k)]))
  }
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}/.test(valor) && (chave.startsWith('data') || chave === 'criadoEm' || chave === 'atualizadoEm')) {
    return valor.length > 10 ? `${BR(valor.slice(0, 10))} ${valor.slice(11, 19)}` : BR(valor)
  }
  if (CHAVES_DECIMAL.has(chave) && valor !== null && valor !== undefined) return Number(valor).toFixed(2)
  return valor
}

function pagina(itens, params) {
  const size = Number(params.get('size')) || 50
  const page = Number(params.get('page')) || 1
  return {
    items: itens.slice((page - 1) * size, page * size),
    total: itens.length,
    page,
    size,
    pages: Math.max(1, Math.ceil(itens.length / size)),
  }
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
  if (tabela === 'deducoes' && dados.valor != null && Number(dados.valor) <= 0) campos.valor = 'Input should be greater than 0'
  if (tabela === 'limiares' && criando) {
    if (dados.tipo === 'ORCAMENTO' && dados.porcentagem == null) campos.porcentagem = "Para limiares do tipo ORCAMENTO, o campo 'porcentagem' é obrigatório."
    if (dados.tipo === 'CRONOGRAMA' && dados.diasAntecedencia == null) campos.diasAntecedencia = "Para limiares do tipo CRONOGRAMA, o campo 'dias_antecedencia' é obrigatório."
  }
  if (tabela === 'usuarios' && dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) campos.email = 'value is not a valid email address'
  if (Object.keys(campos).length > 0) throw new ApiError(422, 'Alguns campos estão inválidos.', campos)

  for (const chave of UNICOS[tabela] ?? []) {
    const valor = dados[chave]
    if (valor && tabelas[tabela].some((i) => i.id !== idAtual && String(i[chave]).toLowerCase() === String(valor).toLowerCase())) {
      throw new ApiError(409, `Já existe um registro com este valor em "${chave}".`)
    }
  }
}

// Numeração sequencial de metas (por projeto) e etapas (por meta), feita no serviço do backend.
function proximoNumero(tabela, dados) {
  const [pai, chave] = tabela === 'metas' ? ['projetoId', 'numero'] : ['metaId', 'numero']
  const irmaos = tabelas[tabela].filter((i) => i[pai] === dados[pai])
  return Math.max(0, ...irmaos.map((i) => i[chave])) + 1
}

// Devolve o registro como o backend: sem senha, com carimbos de data.
// ProjetoResponse só tem o id do financiador; ProjetoDetalhadoResponse (GET /projetos/{id}) acrescenta o objeto.
function ler(_tabela, item) {
  const { senha: _senha, ...resto } = item
  return { criadoEm: '2026-09-01T10:00:00', atualizadoEm: '2026-09-01T10:00:00', ...resto }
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
    if (metodo === 'GET') return pagina(itens.map((i) => ler(tabela, i)), params)
    if (metodo === 'POST') {
      const dados = { ...PADROES[tabela], ...filtrarCampos(tabela, corpo) }
      validar(tabela, dados, { criando: true })
      if ((tabela === 'metas' || tabela === 'etapas') && dados.numero == null) dados.numero = proximoNumero(tabela, dados)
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

// Travas e cascatas descritas em MAPA_DE_TELAS_E_PROTOTIPOS.md e nos relacionamentos dos modelos.
function excluir(tabela, item) {
  if (tabela === 'usuarios') {
    throw new ApiError(405, 'Contas de usuário não são excluídas: inative a conta para preservar a auditoria.')
  }
  if (tabela === 'escopos') {
    // Excluir um escopo solta os projetos dele (escopo_id = NULL); não apaga projetos.
    for (const p of tabelas.projetos) if (p.escopoId === item.id) p.escopoId = null
  }
  if (tabela === 'financiadores') {
    const vinculados = tabelas.projetos.filter((p) => p.financiadorId === item.id).length
    if (vinculados > 0) {
      throw new ApiError(409, `Não é possível excluir o financiador ${item.sigla ?? item.nome}: existem ${vinculados} projeto(s) vinculado(s) a ele.`)
    }
  }
  if (tabela === 'projetos') {
    const rubricasDoProjeto = tabelas.rubricas.filter((r) => r.projetoId === item.id).map((r) => r.id)
    if (tabelas.deducoes.some((d) => rubricasDoProjeto.includes(d.rubricaId))) {
      throw new ApiError(409, 'Não é permitido excluir um projeto com histórico de execução financeira. Altere o status do projeto.')
    }
    const metasDoProjeto = tabelas.metas.filter((m) => m.projetoId === item.id).map((m) => m.id)
    remover('produtos', (p) => metasDoProjeto.includes(p.metaId))
    remover('etapas', (e) => metasDoProjeto.includes(e.metaId))
    remover('metas', (m) => m.projetoId === item.id)
    remover('rubricas', (r) => r.projetoId === item.id)
    remover('limiares', (l) => l.projetoId === item.id)
  }
  if (tabela === 'rubricas' && tabelas.deducoes.some((d) => d.rubricaId === item.id)) {
    throw new ApiError(409, 'Não é possível excluir uma rubrica que já possui pagamentos deduzidos. Remova as deduções primeiro.')
  }
  if (tabela === 'metas') {
    remover('produtos', (p) => p.metaId === item.id)
    remover('etapas', (e) => e.metaId === item.id)
  }
  if (tabela === 'etapas') {
    for (const p of tabelas.produtos) if (p.etapaId === item.id) p.etapaId = null
  }
  remover(tabela, (i) => i.id === item.id)
}

// escopoId (opcional) restringe os números aos projetos daquele escopo.
function dashboard(escopoId) {
  const projetos = tabelas.projetos.filter((p) => !escopoId || p.escopoId === escopoId)
  const idsProjetos = new Set(projetos.map((p) => p.id))
  const rubricasDoEscopo = tabelas.rubricas.filter((r) => idsProjetos.has(r.projetoId))
  const idsRubricas = new Set(rubricasDoEscopo.map((r) => r.id))
  const executado =
    rubricasDoEscopo.reduce((s, r) => s + Number(r.gastoAnterior ?? 0), 0) +
    tabelas.deducoes.filter((d) => idsRubricas.has(d.rubricaId)).reduce((s, d) => s + Number(d.valor ?? 0), 0)
  const orcado = projetos.reduce((s, p) => s + Number(p.valorOrcado ?? 0), 0)
  const orcadoTotal = tabelas.projetos.reduce((s, p) => s + Number(p.valorOrcado ?? 0), 0)
  const fatia = orcadoTotal > 0 ? orcado / orcadoTotal : 1

  const porFinanciador = new Map()
  for (const p of projetos) {
    const nome = achar('financiadores', p.financiadorId)?.sigla ?? 'Sem financiador'
    porFinanciador.set(nome, (porFinanciador.get(nome) ?? 0) + Number(p.valorOrcado ?? 0))
  }
  return {
    kpis: {
      totalOrcado: orcado,
      totalExecutado: executado,
      saldoGlobal: orcado - executado,
      taxaExecucao: orcado > 0 ? (executado / orcado) * 100 : 0,
      totalProjetos: projetos.length,
    },
    distribuicaoFinanciadores: [...porFinanciador].map(([financiador, valor]) => ({
      financiador,
      valor,
      percentual: orcado > 0 ? (valor / orcado) * 100 : 0,
    })),
    curvaS: fx.curvaS.map((p) => ({ ...p, previstoAcum: Math.round(p.previstoAcum * fatia), realAcum: Math.round(p.realAcum * fatia) })),
  }
}

export async function tratar(metodo, caminho, corpo) {
  await espera()
  const [rota, consulta = ''] = caminho.split('?')
  const params = new URLSearchParams(consulta)
  const [recurso, id] = rota.split('/').filter(Boolean)

  if (recurso === 'health') return { status: 'ok', bancoDados: 'conectado', ambiente: 'mock' }

  if (metodo === 'GET' && recurso === 'alertas') return comoBackend(pagina(fx.alertas, params))
  if (metodo === 'GET' && recurso === 'dashboard') return comoBackend(dashboard(params.get('escopo_id') || null))

  if (recurso === 'usuarios' && id === 'exportar' && metodo === 'GET') {
    const linhas = [['Nome', 'E-mail', 'Status'], ...tabelas.usuarios.map((u) => [u.nome, u.email, u.status])]
    const csv = linhas.map((l) => l.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\r\n')
    return { conteudo: `﻿${csv}`, tipo: 'text/csv;charset=utf-8', nome: 'usuarios.csv' }
  }

  if (tabelas[recurso]) return comoBackend(crud(metodo, recurso, id, corpo, params))

  throw new ApiError(404, `Rota inexistente no mock: ${metodo} ${caminho}`)
}
