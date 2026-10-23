import { ApiError } from '../client'
import { comoBackend, crud, fatiar, ler, naoEncontrado, reiniciarTabelas, tabelas } from './crud'
import { encerrarEtapaFinanceiro, reabrirEtapaFinanceiro, sincronizarEtapasFinanceiro } from './financeiro'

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

  // As etapas financeiras só se gravam em lote: o backend não tem POST, PUT nem DELETE de uma etapa só.
  if (recurso === 'etapasFinanceiro' && id === 'sincronizar' && metodo === 'POST') return comoBackend(sincronizarEtapasFinanceiro(corpo))
  if (recurso === 'etapasFinanceiro' && !acao && metodo !== 'GET') throw new ApiError(405, 'Method Not Allowed')
  if (recurso === 'etapasFinanceiro' && id && acao === 'encerrar' && metodo === 'POST')
    return comoBackend(encerrarEtapaFinanceiro(id, corpo))
  if (recurso === 'etapasFinanceiro' && id && acao === 'reabrir' && metodo === 'POST') return comoBackend(reabrirEtapaFinanceiro(id))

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

  if (recurso === 'atividades') {
    if (metodo !== 'GET' || id) throw new ApiError(405, 'O log de atividades é somente leitura.')
    // mais recentes primeiro, como um log
    const recentes = [...tabelas.atividades].sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm))
    return fatiar(recentes, params)
  }

  if (tabelas[recurso]) return comoBackend(crud(metodo, recurso, id, corpo, params))

  throw new ApiError(404, `Rota inexistente no mock: ${metodo} ${caminho}`)
}
