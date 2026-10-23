import { verificarSenha } from './senhas'
import { ApiError } from '../client'
import { comoBackend, crud, ler, naoEncontrado, reiniciarTabelas, tabelas } from './crud'
import { devolverSaldoNegativo, encerrarEtapaFinanceiro, reabrirEtapaFinanceiro } from './financeiro'

// Backend falso em memória, com as mesmas regras visíveis nos schemas do backend
// (src/schemas/*.py): só os campos conhecidos são aceitos (o Pydantic descarta o resto em
// silêncio), datas saem como DD/MM/AAAA, Decimal como texto, as listas são arrays paginados por
// skip/limit, editar é PUT e excluir inativa (ativo=false) projetos, financiadores, rubricas, deduções e
// produtos (como os services do backend). Duplicados dão 400; travas de exclusão dão 409. Como no backend,
// ainda NÃO existe /dashboard. O estado vale até recarregar a página.

// Latência simulada (ms). Os testes usam VITE_MOCK_LATENCIA_MS=0.
const LATENCIA_MS = Number(import.meta.env.VITE_MOCK_LATENCIA_MS ?? 300)

// Volta o backend falso ao estado das fixtures (usado entre os testes automatizados).
export function reiniciarMock() {
  reiniciarTabelas()
}

const espera = () => new Promise((r) => setTimeout(r, LATENCIA_MS))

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

  if (recurso === 'etapasFinanceiro' && id && acao === 'encerrar' && metodo === 'POST')
    return comoBackend(encerrarEtapaFinanceiro(id, corpo))
  if (recurso === 'etapasFinanceiro' && id && acao === 'reabrir' && metodo === 'POST') return comoBackend(reabrirEtapaFinanceiro(id))
  if (recurso === 'rubricasEtapa' && id && acao === 'devolver-saldo-negativo' && metodo === 'POST')
    return comoBackend(devolverSaldoNegativo(id))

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
