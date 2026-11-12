import { normalizar } from './filtros'

// Consulta de Rubricas (Consulta Financeira): cada rubrica geral com o projeto, o financiador e a conta EFETIVA
// dela (a da rubrica ou, se ela não tiver, a do projeto) já resolvidos, mais o gasto e o saldo.
export function enriquecerRubricas(rubricas, projetos = [], contas = [], financiadores = []) {
  const projetoPorId = new Map(projetos.map((p) => [p.id, p]))
  const contaPorId = new Map(contas.map((c) => [c.id, c]))
  const financiadorPorId = new Map(financiadores.map((f) => [f.id, f]))
  return rubricas.map((r) => {
    const projeto = projetoPorId.get(r.projetoId)
    const conta = contaPorId.get(r.contaId ?? projeto?.contaId)
    const financiador = financiadorPorId.get(projeto?.financiadorId)
    return {
      ...r,
      projetoId: r.projetoId,
      projeto: projeto ? projeto.apelido || projeto.nome : (r.projeto ?? null),
      financiadorId: financiador?.id ?? null,
      financiador: financiador ? financiador.sigla || financiador.nome : null,
      contaId: conta?.id ?? null,
      conta: conta?.nome ?? null,
      gasto: Number(r.valorExecutado ?? 0),
      // `saldoDisponivel` (aprovado − executado) já vem calculado pelo backend em toda rubrica
      saldo: r.saldoDisponivel != null ? Number(r.saldoDisponivel) : null,
    }
  })
}

// Busca (nome, projeto, conta) e filtros: projeto, financiador, conta e categoria.
export function filtrarRubricas(rubricas, { busca = '', projetoId = '', financiadorId = '', contaId = '', categoria = '' } = {}) {
  const termo = normalizar(busca.trim())
  return rubricas.filter((r) => {
    if (termo && !normalizar(`${r.nome ?? ''} ${r.projeto ?? ''} ${r.conta ?? ''}`).includes(termo)) return false
    if (projetoId && r.projetoId !== projetoId) return false
    if (financiadorId && r.financiadorId !== financiadorId) return false
    if (contaId && r.contaId !== contaId) return false
    if (categoria && r.categoria !== categoria) return false
    return true
  })
}

export const ordenacaoRubricasOpcoes = [
  { valor: 'nome', rotulo: 'Nome' },
  { valor: 'orcado_desc', rotulo: 'Maior valor aprovado' },
  { valor: 'saldo_asc', rotulo: 'Menor saldo' },
  { valor: 'saldo_desc', rotulo: 'Maior saldo' },
]

const COMPARADORES = {
  nome: (a, b) => String(a.nome ?? '').localeCompare(String(b.nome ?? ''), 'pt-BR'),
  orcado_desc: (a, b) => Number(b.valorOrcado ?? 0) - Number(a.valorOrcado ?? 0),
  saldo_asc: (a, b) => (a.saldo ?? Infinity) - (b.saldo ?? Infinity),
  saldo_desc: (a, b) => (b.saldo ?? -Infinity) - (a.saldo ?? -Infinity),
}

export function ordenarRubricas(rubricas, criterio = 'nome') {
  return [...rubricas].sort(COMPARADORES[criterio] ?? COMPARADORES.nome)
}
