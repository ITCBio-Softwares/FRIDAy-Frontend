import { servicos } from './servicos'
import { listarTudo } from './colecoes'
import { dividirPorEtapas } from '../data/financeiro'

// Regras de negócio que gravam na API depois que o formulário salva (limiares, etapas financeiras e fatias de
// rubrica). Usadas por src/pages/PaginaFormulario.jsx; ficam aqui para poderem ser testadas sem a tela.

// Mesmo nome de campo em todo formulário com `escopoLimiar` (ver formSpecs.js): projeto, rubrica, meta,
// etapa e produto.
export const CAMPO_LIMIARES = 'novosLimiares'

// `projetoId` é sempre obrigatório num limiar, mesmo quando o escopo é outra coisa. Com escopo PROJETO, o
// próprio elemento salvo É o projeto. A maioria dos outros formulários já tem o campo direto; etapa só tem
// `metaId`, então resolve pela meta escolhida (já carregada: toda etapa precisa de `metas` pro próprio select).
export function resolverProjetoId(spec, dados, listas, elementoId) {
  if (spec.escopoLimiar === 'PROJETO') return elementoId
  if (dados.projetoId) return dados.projetoId
  if (spec.escopoLimiar === 'ETAPA' && dados.metaId) return (listas.metas ?? []).find((m) => m.id === dados.metaId)?.projetoId
  return null
}

// Mesma lógica, mas a partir do registro cru da API (antes de ter `dados` do formulário) — usada ao montar
// o valor inicial de `novosLimiares` na edição, pra saber que projeto consultar em GET /limiares.
export function projetoIdParaLimiares(spec, id, registro, listas) {
  if (!spec.escopoLimiar) return null
  if (spec.escopoLimiar === 'PROJETO') return id // não depende do registro ter carregado: já é o próprio id da URL
  if (!registro) return null
  if (registro.projetoId) return registro.projetoId
  if (spec.escopoLimiar === 'ETAPA' && registro.metaId) return (listas.metas ?? []).find((m) => m.id === registro.metaId)?.projetoId
  return null
}

// Os limiares já existentes do elemento sendo editado (escopo + escopoId batendo com ele), no formato que
// ListaLimiares espera — cada um com `id`, pra components/formulario/campos/ListaLimiares.jsx saber que é existente (editável só em
// nome/valor/cor, sem botão de remover) e sincronizarLimiares saber que é PUT, não POST.
export function limiaresExistentes(spec, id, limiares) {
  if (!spec.escopoLimiar) return []
  const escopoIdAlvo = spec.escopoLimiar === 'PROJETO' ? null : id
  return (limiares ?? [])
    .filter((l) => l.ativo !== false && l.escopo === spec.escopoLimiar && (l.escopoId ?? null) === escopoIdAlvo)
    .map((l) => ({ id: l.id, carater: l.carater, valor: String(l.valor), nome: l.nome, cor: l.cor }))
}

// O campo `novosLimiares` (ver components/formulario/campos/ListaLimiares.jsx) mistura limiares existentes (têm `id`: viram PUT, só
// nome/valor/cor podem ter mudado) com linhas novas do "+ Adicionar limiar" (sem `id`: viram POST, com
// escopo/escopoId resolvidos aqui — PROJETO usa escopoId null).
// Linhas novas em branco (ninguém preencheu nada) são ignoradas.
export async function sincronizarLimiares(spec, dados, elementoId, listas) {
  if (!spec.escopoLimiar || !elementoId) return
  const linhas = dados[CAMPO_LIMIARES] ?? []
  if (linhas.length === 0) return
  const projetoId = resolverProjetoId(spec, dados, listas, elementoId)
  const operacoes = []
  for (const l of linhas) {
    if (l.id) {
      operacoes.push(servicos.limiares.atualizar(l.id, { nome: l.nome.trim(), valor: Number(l.valor), cor: l.cor }))
    } else if (l.nome?.trim() && l.valor !== '' && l.carater && l.cor && projetoId) {
      operacoes.push(
        servicos.limiares.criar({
          projetoId,
          escopo: spec.escopoLimiar,
          escopoId: spec.escopoLimiar === 'PROJETO' ? null : elementoId,
          carater: l.carater,
          valor: Number(l.valor),
          nome: l.nome.trim(),
          cor: l.cor,
        })
      )
    }
  }
  if (operacoes.length > 0) await Promise.all(operacoes)
}

// O campo `etapasFinanceiro` do projeto (ver EtapasFinanceiroProjeto em components/campos) lista as etapas
// financeiras (parcelas do financiador) e é a fonte da verdade ao salvar: etapas pelo mesmo número são
// atualizadas, as novas são criadas e as que saíram da lista são excluídas (o servidor recusa se já têm
// deduções). Campo vazio = só a "Etapa Única" automática (100%, vigência do projeto): é criada se o projeto
// ainda não tem etapa e, se for a única e ainda estiver aberta, acompanha o valor orçado e a vigência do
// projeto. Devolve `true` quando mexeu nas etapas — aí as rubricas do projeto precisam ser redistribuídas.
export async function sincronizarEtapasFinanceiro(spec, dados, projetoId) {
  if (spec.recurso !== 'projetos' || !projetoId) return false
  const linhas = (dados.etapasFinanceiro ?? []).filter((l) => l.numero || l.dataInicio || l.dataFim || l.valorDistribuido)
  const existentes = await servicos.etapasFinanceiro.porProjeto(projetoId)

  if (linhas.length === 0) {
    const unica = {
      numero: 1,
      dataInicio: dados.dataInicio || null,
      dataFim: dados.dataFim || null,
      valorDistribuido: Number(dados.valorOrcado) || 0,
    }
    if (existentes.length === 0) {
      await servicos.etapasFinanceiro.criar({ projetoId, ...unica, status: 'aberta' })
      return true
    }
    if (existentes.length === 1 && existentes[0].status !== 'encerrada') {
      await servicos.etapasFinanceiro.atualizar(existentes[0].id, {
        dataInicio: unica.dataInicio,
        dataFim: unica.dataFim,
        valorDistribuido: unica.valorDistribuido,
      })
      return true
    }
    return false
  }

  const porNumero = new Map(existentes.map((e) => [Number(e.numero), e]))
  const numeros = new Set(linhas.map((l) => Number(l.numero)))
  const operacoes = linhas.map((l) => {
    const corpo = {
      numero: Number(l.numero),
      dataInicio: l.dataInicio || null,
      dataFim: l.dataFim || null,
      valorDistribuido: Number(l.valorDistribuido),
    }
    const atual = porNumero.get(corpo.numero)
    return atual
      ? servicos.etapasFinanceiro.atualizar(atual.id, corpo)
      : servicos.etapasFinanceiro.criar({ projetoId, ...corpo, status: 'aberta' })
  })
  for (const e of existentes) if (!numeros.has(Number(e.numero))) operacoes.push(servicos.etapasFinanceiro.remover(e.id))
  await Promise.all(operacoes)
  return true
}

// Aplica a divisão proporcional do valor de UMA rubrica às etapas dadas: atualiza as fatias que existem e cria as que
// faltam (a fatia nunca é editada à mão: o sistema sempre a recalcula) — a diferença de
// centavos fica na última etapa (dividirPorEtapas, a mesma conta do preview DivisaoPorEtapa).
export function operacoesDeDivisao(rubricaId, valorTotal, etapas, fatiasDaRubrica) {
  const fatias = dividirPorEtapas(valorTotal, etapas)
  const existentesPorEtapa = new Map(fatiasDaRubrica.map((re) => [re.etapaFinanceiroId, re]))
  return fatias.map((f) => {
    const existente = existentesPorEtapa.get(f.etapaFinanceiroId)
    // `ajustadoManualmente: false` explícito: o backend marca a fatia como ajustada à mão sempre que o `valor_base` muda
    // sem esse campo (RubricaEtapaService.atualizar), e uma redistribuição automática não é um ajuste manual.
    if (existente) return servicos.rubricasEtapa.atualizar(existente.id, { valorBase: f.valorBase, ajustadoManualmente: false })
    return servicos.rubricasEtapa.criar({
      rubricaId,
      etapaFinanceiroId: f.etapaFinanceiroId,
      valorBase: f.valorBase,
      sobraRecebida: 0,
      ajustadoManualmente: false,
    })
  })
}

// Toda rubrica geral precisa de uma RubricaEtapa (fatia) em cada etapa financeira do projeto dela. Roda ao
// salvar a rubrica (criação, ou edição com o valor total alterado).
export async function sincronizarRubricasEtapa(spec, dados, rubricaId) {
  if (spec.recurso !== 'rubricas' || !rubricaId || !dados.projetoId) return
  // Só as fatias desta rubrica (o servidor filtra): `rubricasEtapa.listar()` baixaria todas as fatias e todas as
  // deduções só para recalcular um saldo que a divisão não usa.
  const [etapasDoProjeto, fatiasDaRubrica] = await Promise.all([
    servicos.etapasFinanceiro.porProjeto(dados.projetoId),
    listarTudo(`/rubricas-etapa?rubrica_id=${rubricaId}`),
  ])
  await Promise.all(operacoesDeDivisao(rubricaId, Number(dados.valorOrcado) || 0, etapasDoProjeto, fatiasDaRubrica))
}

// Depois de mudar as etapas de um projeto (valores, número, novas ou removidas), TODAS as rubricas dele são
// redistribuídas pelos novos valores — incluindo o caso da rubrica criada antes das etapas reais (que só tinha a
// Etapa Única): ela passa a ter uma fatia em cada etapa nova.
export async function redistribuirRubricasDoProjeto(projetoId) {
  const [etapas, rubricas] = await Promise.all([servicos.etapasFinanceiro.porProjeto(projetoId), servicos.projetos.rubricas(projetoId)])
  // As fatias do projeto são as das etapas dele: uma consulta por etapa, em paralelo (a divisão só usa id,
  // rubricaId, etapaFinanceiroId e valorBase).
  const todasAsFatias = (await Promise.all(etapas.map((e) => listarTudo(`/rubricas-etapa?etapa_financeiro_id=${e.id}`)))).flat()
  await Promise.all(
    rubricas.flatMap((r) =>
      operacoesDeDivisao(
        r.id,
        Number(r.valorOrcado) || 0,
        etapas,
        todasAsFatias.filter((re) => re.rubricaId === r.id)
      )
    )
  )
}
