// Autenticação: toda chamada leva `Authorization: Bearer <token>` quando há sessão (src/api/sessao.js). Um 401 fora das
// rotas públicas (/login, /auth/esqueci-senha, /auth/redefinir-senha) significa sessão expirada: a sessão é derrubada e a pessoa volta ao login.
//
// Configuração (ver .env):
//   VITE_API_URL     base da API. Em desenvolvimento cai em http://localhost:8080; em produção é obrigatória.
//   VITE_USE_MOCKS   'true' troca o fetch por src/api/mock (dados fictícios em memória, sem backend).
//   VITE_API_CASE    'snake' (padrão, FastAPI/Pydantic) ou 'camel': formato das chaves JSON da API.
//                    O app trabalha sempre em camelCase; o client converte na ida e na volta.
import { avisarSessaoExpirada, tokenAtual } from './sessao'

const URL_CONFIGURADA = import.meta.env.VITE_API_URL
export const USAR_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'
const CASE_DA_API = import.meta.env.VITE_API_CASE === 'camel' ? 'camel' : 'snake'
const TIMEOUT_MS = 15000

if (!URL_CONFIGURADA && !import.meta.env.DEV && !USAR_MOCKS) {
  console.error('VITE_API_URL não está definida neste build: as chamadas à API vão falhar.')
}
const BASE_URL = (URL_CONFIGURADA || (import.meta.env.DEV ? 'http://localhost:8080' : '')).replace(/\/$/, '')

export class ApiError extends Error {
  // status: código HTTP (0 = sem resposta: rede caiu, CORS ou timeout)
  // campos: erros de validação por campo, ex. { email: 'já cadastrado' } (formato 422 do FastAPI)
  constructor(status, mensagem, campos = {}) {
    super(mensagem)
    this.name = 'ApiError'
    this.status = status
    this.campos = campos
  }
}

const ehObjetoSimples = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)
const paraSnake = (s) => s.replace(/[A-Z]/g, (l) => `_${l.toLowerCase()}`)
const paraCamel = (s) => s.replace(/_([a-z0-9])/g, (_, l) => l.toUpperCase())

function converterChaves(valor, fn) {
  if (Array.isArray(valor)) return valor.map((v) => converterChaves(v, fn))
  if (ehObjetoSimples(valor)) {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [fn(k), converterChaves(v, fn)]))
  }
  return valor
}

// O backend serializa datas como "DD/MM/AAAA" e data+hora como "DD/MM/AAAA HH:MM:SS"
// (src/schemas/base_schema.py). O app trabalha com ISO ("AAAA-MM-DD"), que é o que o
// <input type="date"> exige e o que compara certo como texto. Só converte strings inteiras
// nesses formatos, então textos livres não são afetados. Ao enviar, o backend aceita ISO.
const REGEX_DATA_BR = /^(\d{2})\/(\d{2})\/(\d{4})$/
const REGEX_DATA_HORA_BR = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}:\d{2})$/

export function normalizarDatas(valor) {
  if (typeof valor === 'string') {
    const dataHora = REGEX_DATA_HORA_BR.exec(valor)
    if (dataHora) return `${dataHora[3]}-${dataHora[2]}-${dataHora[1]}T${dataHora[4]}`
    const data = REGEX_DATA_BR.exec(valor)
    if (data) return `${data[3]}-${data[2]}-${data[1]}`
    return valor
  }
  if (Array.isArray(valor)) return valor.map(normalizarDatas)
  if (ehObjetoSimples(valor)) {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, normalizarDatas(v)]))
  }
  return valor
}

// Mensagem legível a partir do corpo de erro. Aceita { detail: 'texto' },
// { detail: [{ loc: ['body', 'campo'], msg }] } (422 do FastAPI) e { message }.
function interpretarErro(status, corpo) {
  const campos = {}
  let mensagem = ''

  if (ehObjetoSimples(corpo)) {
    if (Array.isArray(corpo.detail)) {
      for (const item of corpo.detail) {
        const campo = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : null
        if (typeof campo === 'string') campos[paraCamel(campo)] = item.msg
      }
      mensagem = 'Alguns campos estão inválidos.'
    } else if (typeof corpo.detail === 'string') {
      mensagem = corpo.detail
    } else if (typeof corpo.message === 'string') {
      mensagem = corpo.message
    }
  }

  if (!mensagem) {
    mensagem =
      {
        400: 'Requisição inválida.',
        401: 'Sessão expirada ou credenciais inválidas.',
        403: 'Você não tem permissão para esta ação.',
        404: 'Registro não encontrado.',
        409: 'Conflito: este registro já existe ou foi alterado.',
        422: 'Alguns campos estão inválidos.',
        429: 'Muitas tentativas em pouco tempo. Aguarde um minuto e tente de novo.',
      }[status] || (status >= 500 ? 'O servidor encontrou um erro. Tente novamente em instantes.' : `Erro ${status}.`)
  }
  return new ApiError(status, mensagem, campos)
}

// Rotas que o backend deixa abertas: um 401 nelas é "credencial errada", não "sessão expirada".
const ROTA_PUBLICA = /^\/(login|auth\/(esqueci-senha|redefinir-senha))/
const verificarSessao = (status, path) => status === 401 && !ROTA_PUBLICA.test(path) && avisarSessaoExpirada()

async function requestMock(method, path, body) {
  const { tratar } = await import('./mock/handler')
  return tratar(method, path, body)
}

// fetch com timeout e tradução de falhas de rede em ApiError(status 0).
async function enviar(method, path, body, accept = 'application/json') {
  const controle = new AbortController()
  const timer = setTimeout(() => controle.abort(), TIMEOUT_MS)

  try {
    return await fetch(`${BASE_URL}${path}`, {
      method,
      signal: controle.signal,
      headers: {
        Accept: accept,
        ...(tokenAtual() ? { Authorization: `Bearer ${tokenAtual()}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(CASE_DA_API === 'snake' ? converterChaves(body, paraSnake) : body) : undefined,
    })
  } catch (e) {
    throw new ApiError(0, e.name === 'AbortError' ? 'O servidor demorou demais para responder.' : 'Não foi possível conectar ao servidor.')
  } finally {
    clearTimeout(timer)
  }
}

async function request(method, path, body) {
  if (USAR_MOCKS) return normalizarDatas(await requestMock(method, path, body))

  const res = await enviar(method, path, body)

  let corpo = null
  if (res.status !== 204) {
    const texto = await res.text()
    try {
      corpo = texto ? JSON.parse(texto) : null
    } catch {
      corpo = null
    }
  }
  if (corpo && CASE_DA_API === 'snake') corpo = converterChaves(corpo, paraCamel)
  if (corpo) corpo = normalizarDatas(corpo)

  if (!res.ok) {
    verificarSessao(res.status, path)
    throw interpretarErro(res.status, corpo)
  }
  return corpo
}

// Baixa um arquivo (XLSX, PDF...) gerado pelo backend. Devolve { blob, nome }; o nome vem do
// header Content-Disposition (o CORS do backend precisa expor esse header) ou de `nomePadrao`.
async function baixar(path, nomePadrao = 'arquivo') {
  if (USAR_MOCKS) {
    const r = await requestMock('GET', path)
    return { blob: new Blob([r.conteudo], { type: r.tipo }), nome: r.nome ?? nomePadrao }
  }

  const res = await enviar('GET', path, undefined, '*/*')
  if (!res.ok) {
    let corpo = null
    try {
      corpo = await res.json()
    } catch {
      corpo = null
    }
    verificarSessao(res.status, path)
    throw interpretarErro(res.status, corpo)
  }
  const nome = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(res.headers.get('Content-Disposition') ?? '')?.[1]
  return { blob: await res.blob(), nome: nome ? decodeURIComponent(nome) : nomePadrao }
}

export const api = {
  baixar,
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  del: (path) => request('DELETE', path),
}
