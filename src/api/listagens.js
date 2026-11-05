import { api } from './client'
import { rotuloEtapa, rotuloMeta, rotuloProjeto } from '../data/formatadores'
import { colecaoCrua, listarTudo, porId, soAtivos } from './colecoes'
import { arredondarCentavos } from '../data/financeiro'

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

// `inativos`: inclui também os registros inativos (excluir só inativa), para o "Mostrar inativos" das listas.
const filtrarAtivos = (lista, inativos) => (inativos ? lista : soAtivos(lista))

export async function listarProjetos(inativos = false) {
  const [projetos, financiadores] = await Promise.all([colecaoCrua('/projetos'), colecaoCrua('/financiadores')])
  return comFinanciador(filtrarAtivos(projetos, inativos), financiadores)
}

export async function listarFinanciadores(inativos = false) {
  return filtrarAtivos(await colecaoCrua('/financiadores'), inativos)
}

export async function listarContas(inativos = false) {
  const [contas, financiadores] = await Promise.all([colecaoCrua('/contas'), colecaoCrua('/financiadores')])
  const mapa = porId(financiadores)
  return filtrarAtivos(contas, inativos).map((c) => ({
    ...c,
    financiador: mapa.get(c.financiadorId)?.sigla ?? mapa.get(c.financiadorId)?.nome ?? null,
  }))
}

// `base` pode trazer filtro do servidor (`/rubricas?projeto_id=…`): aí a lista vem filtrada e não passa pelo
// cache das coleções cruas; os projetos (para o rótulo) continuam vindo dele.
// `GET /rubricas` sem `projeto_id` devolve também as rubricas inativas (o backend só aplica `apenas_ativas` quando
// há projeto): por isso a lista geral é filtrada aqui. As consultas por projeto já vêm só com as ativas.
export async function listarRubricas() {
  return soAtivos(await listarComProjeto('/rubricas'))
}

export async function listarComProjeto(base) {
  const buscar = base.includes('?') ? listarTudo(base) : colecaoCrua(base)
  const [itens, projetos] = await Promise.all([buscar, colecaoCrua('/projetos')])
  return comProjeto(itens, projetos)
}

// Meta e etapa agora são excluídas por inativação (ativo=false), não mais apagadas de verdade: o
// backend devolve as inativas também, por isso esconde com soAtivos (mesma convenção de projeto/
// financiador/produto).
export async function listarMetas() {
  const metas = await listarComProjeto('/metas')
  return soAtivos(metas).map((m) => ({ ...m, rotulo: rotuloMeta(m) }))
}

export async function listarEtapas() {
  const [etapas, metas] = await Promise.all([colecaoCrua('/etapas'), colecaoCrua('/metas')])
  const mapa = porId(metas)
  return soAtivos(etapas).map((e) => ({ ...e, meta: rotuloMeta(mapa.get(e.metaId)) ?? null, rotulo: rotuloEtapa(e) }))
}

// Produto pertence a um projeto (projeto_id obrigatório) e, opcionalmente, a uma meta e a uma etapa.
export async function listarProdutos() {
  const [produtos, metas, projetos] = await Promise.all([colecaoCrua('/produtos'), colecaoCrua('/metas'), colecaoCrua('/projetos')])
  const metaPorId = porId(metas)
  const projetoPorId = porId(projetos)
  return soAtivos(produtos).map((p) => ({
    ...p,
    meta: rotuloMeta(metaPorId.get(p.metaId)) ?? null,
    projeto: rotuloProjeto(projetoPorId.get(p.projetoId)) ?? null,
  }))
}

// Recalcula `deduzido`/`saldo` de cada fatia a partir das deduções de verdade: o backend real tem um bug
// (o model RubricaEtapa só calcula `orcado`, não tem as propriedades `deduzido`/`saldo` — o schema sempre
// devolve o default 0.00 pra elas, não importa quantas deduções a fatia tenha). `orcado`
// continua vindo do backend (esse está certo). Mesma regra do mock (handler.js, deduzidoDaRubricaEtapa):
// soma as deduções ativas da fatia, pagas ou "a pagar". Remover esta função quando o backend corrigir.
export async function listarRubricasEtapa() {
  const [fatias, deducoes] = await Promise.all([colecaoCrua('/rubricas-etapa'), colecaoCrua('/deducoes')])
  const deduzidoPorFatia = new Map()
  for (const d of deducoes) {
    if (d.ativo === false) continue
    deduzidoPorFatia.set(d.rubricaEtapaId, (deduzidoPorFatia.get(d.rubricaEtapaId) ?? 0) + Number(d.valor ?? 0))
  }
  return fatias.map((f) => {
    const orcado = Number(f.orcado ?? 0)
    const deduzido = arredondarCentavos(deduzidoPorFatia.get(f.id) ?? 0)
    return { ...f, deduzido, saldo: arredondarCentavos(orcado - deduzido) }
  })
}

// Dedução pertence a uma rubrica-etapa (fatia), que pertence a uma rubrica geral, que pertence a um
// projeto, que pertence a um financiador: junta a cadeia toda. As deduções inativas não chegam:
// `GET /deducoes` usa `apenas_ativas=true` por padrão. Conta efetiva = a da rubrica, ou a do projeto se a
// rubrica não tiver uma própria.
export async function listarDeducoes() {
  const [deducoes, rubricasEtapa, rubricas, projetos, financiadores, contas, etapasFinanceiro] = await Promise.all([
    colecaoCrua('/deducoes'),
    colecaoCrua('/rubricas-etapa'),
    colecaoCrua('/rubricas'),
    colecaoCrua('/projetos'),
    colecaoCrua('/financiadores'),
    colecaoCrua('/contas'),
    colecaoCrua('/etapas-financeiro'),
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
