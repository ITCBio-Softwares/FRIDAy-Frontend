import { api } from './client'
import { rotuloEtapa, rotuloMeta, rotuloProjeto } from '../data/dados'
import { listarTudo, porId, soAtivos } from './colecoes'

// Listagens que o backend devolve só com ids e que as telas mostram com nomes: cada função junta o que
// precisa (financiador, projeto, meta) e esconde o que foi inativado.

const comFinanciador = (projetos, financiadores) => {
  const mapa = porId(financiadores)
  return projetos.map((p) => ({
    ...p,
    financiador: p.financiador?.nome ?? mapa.get(p.financiadorId)?.nome ?? null,
  }))
}

const comProjeto = (itens, projetos) => {
  const mapa = porId(projetos)
  return itens.map((i) => ({ ...i, projeto: rotuloProjeto(mapa.get(i.projetoId)) ?? null }))
}

export async function listarProjetos() {
  const [projetos, financiadores] = await Promise.all([listarTudo('/projetos'), listarTudo('/financiadores')])
  return comFinanciador(soAtivos(projetos), financiadores)
}

export async function listarFinanciadores() {
  return soAtivos(await listarTudo('/financiadores'))
}

export async function listarComProjeto(base) {
  const [itens, projetos] = await Promise.all([listarTudo(base), listarTudo('/projetos')])
  return comProjeto(itens, projetos)
}

export async function listarMetas() {
  const metas = await listarComProjeto('/metas')
  return metas.map((m) => ({ ...m, rotulo: rotuloMeta(m) }))
}

export async function listarEtapas() {
  const [etapas, metas] = await Promise.all([listarTudo('/etapas'), listarTudo('/metas')])
  const mapa = porId(metas)
  return etapas.map((e) => ({ ...e, meta: rotuloMeta(mapa.get(e.metaId)) ?? null, rotulo: rotuloEtapa(e) }))
}

// Produto pertence a um projeto (projeto_id obrigatório) e, opcionalmente, a uma meta e a uma etapa.
export async function listarProdutos() {
  const [produtos, metas, projetos] = await Promise.all([
    listarTudo('/produtos'),
    listarTudo('/metas'),
    listarTudo('/projetos'),
  ])
  const metaPorId = porId(metas)
  const projetoPorId = porId(projetos)
  return soAtivos(produtos).map((p) => ({
    ...p,
    meta: rotuloMeta(metaPorId.get(p.metaId)) ?? null,
    projeto: rotuloProjeto(projetoPorId.get(p.projetoId)) ?? null,
  }))
}

// Dedução pertence a uma rubrica, que pertence a um projeto, que pertence a um financiador: junta os três
// (sem esconder inativas — diferente de projeto/financiador/produto, aqui o "ativo=false" só muda a opacidade).
export async function listarDeducoes() {
  const [deducoes, rubricas, projetos, financiadores] = await Promise.all([
    listarTudo('/deducoes'),
    listarTudo('/rubricas'),
    listarTudo('/projetos'),
    listarTudo('/financiadores'),
  ])
  const rubricaPorId = porId(rubricas)
  const projetoPorId = porId(projetos)
  const financiadorPorId = porId(financiadores)
  return deducoes.map((d) => {
    const rubrica = rubricaPorId.get(d.rubricaId)
    const projeto = rubrica ? projetoPorId.get(rubrica.projetoId) : null
    const financiador = projeto ? financiadorPorId.get(projeto.financiadorId) : null
    return {
      ...d,
      rubrica: rubrica?.nome ?? null,
      projetoId: projeto?.id ?? null,
      projeto: rotuloProjeto(projeto) ?? null,
      financiadorId: financiador?.id ?? null,
      financiador: (financiador && (financiador.sigla || financiador.nome)) ?? null,
    }
  })
}

export async function obterProjeto(id) {
  const p = await api.get(`/projetos/${id}`)
  // ProjetoDetalhadoResponse traz `financiador` (objeto) e `limiares`.
  let financiador = p.financiador
  if (!financiador && p.financiadorId) {
    financiador = await api.get(`/financiadores/${p.financiadorId}`).catch(() => null)
  }
  return { ...p, financiador: financiador?.nome ?? null, limiares: p.limiares ?? [] }
}

// Próximo número sequencial de metas (por projeto) ou etapas (por meta): maior número existente + 1.
export async function proximoNumero(consulta) {
  const irmaos = await listarTudo(consulta)
  return Math.max(0, ...irmaos.map((i) => Number(i.numero) || 0)) + 1
}