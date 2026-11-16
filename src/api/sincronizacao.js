import { servicos } from './servicos'

// Regras de negócio que gravam na API depois que o formulário salva (limiares e etapas financeiras). Usadas por src/pages/PaginaFormulario.jsx; ficam aqui para poderem ser testadas sem a tela.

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
  // Lançamento: só tem a fatia (rubrica + etapa financeira), que já sabe o projeto.
  if (spec.escopoLimiar === 'DEDUCAO' && dados.rubricaEtapaId)
    return (listas.fatias ?? []).find((f) => f.id === dados.rubricaEtapaId)?.projetoId ?? null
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
  if (spec.escopoLimiar === 'DEDUCAO' && registro.rubricaEtapaId) {
    return (listas.fatias ?? []).find((f) => f.id === registro.rubricaEtapaId)?.projetoId ?? null
  }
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

// O campo `novosLimiares` (ver components/formulario/campos/ListaLimiares.jsx) existe nos formulários de projeto, rubrica,
// meta, etapa, produto e lançamento: o `escopoLimiar` do formulário diz o que os limiares dele monitoram (o próprio elemento
// salvo é o alvo, `escopoId`). O backend grava em lote (`PUT /limiares/projeto/{id}/sincronizar`): as linhas com `id` são
// limiares já existentes (só nome, valor e cor podem ter mudado; escopo e alvo não mudam); as sem `id`, do "+ Adicionar
// limiar", são novas. Tudo vai numa chamada só. Linhas novas em branco (ninguém preencheu nada) são ignoradas.
export async function sincronizarLimiares(spec, dados, elementoId, listas = {}) {
  if (!spec.escopoLimiar || !elementoId) return
  const linhas = dados[CAMPO_LIMIARES] ?? []
  const escopo = spec.escopoLimiar
  const lote = linhas
    .filter((l) => l.id || (l.nome?.trim() && l.valor !== '' && l.carater && l.cor))
    .map((l) => ({
      ...(l.id ? { id: l.id } : {}),
      nome: l.nome.trim(),
      valor: Number(l.valor),
      carater: l.carater,
      escopo,
      escopoId: escopo === 'PROJETO' ? null : elementoId,
      cor: l.cor,
      ativo: true,
    }))
  if (lote.length === 0) return
  const projetoId = resolverProjetoId(spec, dados, listas, elementoId)
  if (projetoId) await servicos.limiares.sincronizar(projetoId, lote)
}

// O campo `etapasFinanceiro` do projeto (ver EtapasFinanceiroProjeto em components/campos) lista as etapas
// financeiras (parcelas do financiador) e é a fonte da verdade ao salvar: o conjunto inteiro vai numa única chamada
// atômica (`POST /etapas-financeiro/sincronizar`), que atualiza as etapas com o mesmo `id` (ou número), cria as novas e
// apaga as que saíram da lista (o servidor recusa se já têm deduções). Campo vazio = só a "Etapa Única" automática
// (100%, vigência do projeto): é criada se o projeto ainda não tem etapa e, se for a única e ainda estiver aberta,
// acompanha o valor aprovado e a vigência do projeto. Devolve `true` quando mexeu nas etapas. As fatias das rubricas o
// backend recalcula sozinho, na mesma transação (a divisão não é feita aqui: não há `POST`/`PUT` de fatia).
export async function sincronizarEtapasFinanceiro(spec, dados, projetoId) {
  if (spec.recurso !== 'projetos' || !projetoId) return false
  const linhas = (dados.etapasFinanceiro ?? []).filter((l) => l.numero || l.dataInicio || l.dataFim || l.valorDistribuido)

  if (linhas.length === 0) {
    const unica = {
      numero: 1,
      dataInicio: dados.dataInicio || null,
      dataFim: dados.dataFim || null,
      valorDistribuido: Number(dados.valorOrcado) || 0,
    }
    const existentes = await servicos.etapasFinanceiro.porProjeto(projetoId)
    if (existentes.length === 0) {
      await servicos.etapasFinanceiro.sincronizar(projetoId, [unica])
      return true
    }
    if (existentes.length === 1 && existentes[0].status !== 'encerrada') {
      await servicos.etapasFinanceiro.sincronizar(projetoId, [{ ...unica, id: existentes[0].id }])
      return true
    }
    return false
  }

  await servicos.etapasFinanceiro.sincronizar(
    projetoId,
    linhas.map((l) => ({
      ...(l.id ? { id: l.id } : {}),
      numero: Number(l.numero),
      dataInicio: l.dataInicio || null,
      dataFim: l.dataFim || null,
      valorDistribuido: Number(l.valorDistribuido),
    }))
  )
  return true
}
