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

export async function listarContas() {
  const [contas, financiadores] = await Promise.all([listarTudo('/contas'), listarTudo('/financiadores')])
  const mapa = porId(financiadores)
  return soAtivos(contas).map((c) => ({ ...c, financiador: mapa.get(c.financiadorId)?.sigla ?? mapa.get(c.financiadorId)?.nome ?? null }))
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

// Dedução pertence a uma rubrica-etapa (fatia), que pertence a uma rubrica geral, que pertence a um
// projeto, que pertence a um financiador: junta a cadeia toda (sem esconder inativas — diferente de
// projeto/financiador/produto, aqui o "ativo=false" só muda a opacidade). Conta efetiva = a da rubrica, ou
// a do projeto se a rubrica não tiver uma própria.
export async function listarDeducoes() {
  const [deducoes, rubricasEtapa, rubricas, projetos, financiadores, contas, etapasFinanceiro] = await Promise.all([
    listarTudo('/deducoes'),
    listarTudo('/rubricas-etapa'),
    listarTudo('/rubricas'),
    listarTudo('/projetos'),
    listarTudo('/financiadores'),
    listarTudo('/contas'),
    listarTudo('/etapas-financeiro'),
  ])
  const rubricaEtapaPorId = porId(rubricasEtapa)
  const rubricaPorId = porId(rubricas)
  const projetoPorId = porId(projetos)
  const financiadorPorId = porId(financiadores)
  const contaPorId = porId(contas)
  const etapaFinanceiroPorId = porId(etapasFinanceiro)
  return deducoes.map((d) => {
    const rubricaEtapa = rubricaEtapaPorId.get(d.rubricaEtapaId)
    const rubrica = rubricaEtapa ? rubricaPorId.get(rubricaEtapa.rubricaId) : null
    const projeto = rubrica ? projetoPorId.get(rubrica.projetoId) : null
    const financiador = projeto ? financiadorPorId.get(projeto.financiadorId) : null
    const conta = contaPorId.get(rubrica?.contaId ?? projeto?.contaId)
    const etapaFinanceiro = rubricaEtapa ? etapaFinanceiroPorId.get(rubricaEtapa.etapaFinanceiroId) : null
    return {
      ...d,
      rubricaId: rubrica?.id ?? null,
      rubrica: rubrica?.nome ?? null,
      projetoId: projeto?.id ?? null,
      projeto: rotuloProjeto(projeto) ?? null,
      financiadorId: financiador?.id ?? null,
      financiador: (financiador && (financiador.sigla || financiador.nome)) ?? null,
      contaId: conta?.id ?? null,
      conta: conta?.nome ?? null,
      etapaFinanceiroId: etapaFinanceiro?.id ?? null,
      etapaFinanceiroNumero: etapaFinanceiro?.numero ?? null,
    }
  })
}

export async function obterProjeto(id) {
  const p = await api.get(`/projetos/${id}`)
  // ProjetoDetalhadoResponse traz `financiador` e `conta` (objetos) e `limiares`.
  let financiador = p.financiador
  if (!financiador && p.financiadorId) {
    financiador = await api.get(`/financiadores/${p.financiadorId}`).catch(() => null)
  }
  let conta = p.conta
  if (!conta && p.contaId) {
    conta = await api.get(`/contas/${p.contaId}`).catch(() => null)
  }
  return { ...p, financiador: financiador?.nome ?? null, conta: conta?.nome ?? null, limiares: p.limiares ?? [] }
}

// Próximo número sequencial de metas (por projeto) ou etapas (por meta): maior número existente + 1.
export async function proximoNumero(consulta) {
  const irmaos = await listarTudo(consulta)
  return Math.max(0, ...irmaos.map((i) => Number(i.numero) || 0)) + 1
}