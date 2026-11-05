// Valor especial do filtro de financiador para projetos sem financiador (financiador_id é opcional no backend).
export const FILTRO_SEM_FINANCIADOR = '__sem_financiador__'

// Minúsculas e sem acentos, para buscar "bioprospeccao" e achar "Bioprospecção".
export const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

// Filtra projetos por texto (nome ou apelido) e por financiador.
export function filtrarProjetos(projetos, { busca = '', financiadorId = '' } = {}) {
  const termo = normalizar(busca.trim())
  return projetos.filter((p) => {
    if (termo && !normalizar(`${p.apelido ?? ''} ${p.nome ?? ''}`).includes(termo)) return false
    if (!financiadorId) return true
    if (financiadorId === FILTRO_SEM_FINANCIADOR) return !p.financiadorId
    return p.financiadorId === financiadorId
  })
}

// Busca de financiadores por nome, sigla, site ou descrição. Cada palavra digitada precisa aparecer
// em algum desses campos ("banco nordeste" acha "Banco do Nordeste do Brasil").
export function filtrarFinanciadores(financiadores, busca = '') {
  const palavras = normalizar(busca.trim()).split(/\s+/).filter(Boolean)
  if (palavras.length === 0) return financiadores
  return financiadores.filter((f) => {
    const texto = normalizar(`${f.nome ?? ''} ${f.sigla ?? ''} ${f.site ?? ''} ${f.descricao ?? ''}`)
    return palavras.every((p) => texto.includes(p))
  })
}

// Busca de contas por nome, banco, agência, número da conta, observação ou nome/sigla do financiador dela.
export function filtrarContas(contas, busca = '') {
  const palavras = normalizar(busca.trim()).split(/\s+/).filter(Boolean)
  if (palavras.length === 0) return contas
  return contas.filter((c) => {
    const texto = normalizar(
      `${c.nome ?? ''} ${c.banco ?? ''} ${c.agencia ?? ''} ${c.conta ?? ''} ${c.observacao ?? ''} ${c.financiador ?? ''}`
    )
    return palavras.every((p) => texto.includes(p))
  })
}

// Busca (rubrica, nota fiscal, observação) e filtros da Consulta de Lançamentos: projeto, financiador, conta, etapa
// (número da etapa financeira), rubrica, situação financeira, período de lançamento (dataDe/dataAte, AAAA-MM-DD) e faixa de valor (valorMin/valorMax).
export function filtrarDeducoes(
  deducoes,
  {
    busca = '',
    projetoId = '',
    financiadorId = '',
    contaId = '',
    etapa = '',
    rubricaId = '',
    status = '',
    dataDe = '',
    dataAte = '',
    valorMin = '',
    valorMax = '',
  } = {}
) {
  const termo = normalizar(busca.trim())
  return deducoes.filter((d) => {
    if (termo && !normalizar(`${d.rubrica ?? ''} ${d.notaFiscal ?? ''} ${d.observacao ?? ''}`).includes(termo)) return false
    if (projetoId && d.projetoId !== projetoId) return false
    if (financiadorId && d.financiadorId !== financiadorId) return false
    if (contaId && d.contaId !== contaId) return false
    if (etapa && String(d.etapaFinanceiroNumero ?? '') !== String(etapa)) return false
    if (rubricaId && d.rubricaId !== rubricaId) return false
    if (status && d.situacaoFinanceira !== status) return false
    if (dataDe && (!d.dataLancamento || d.dataLancamento < dataDe)) return false
    if (dataAte && (!d.dataLancamento || d.dataLancamento > dataAte)) return false
    if (valorMin !== '' && Number(d.valor ?? 0) < Number(valorMin)) return false
    if (valorMax !== '' && Number(d.valor ?? 0) > Number(valorMax)) return false
    return true
  })
}

// Critério de ordenação da Consulta de Lançamentos; 'data_desc' (mais recentes primeiro) é o padrão.
export const ordenacaoDeducoesOpcoes = [
  { valor: 'data_desc', rotulo: 'Mais recentes' },
  { valor: 'data_asc', rotulo: 'Mais antigas' },
  { valor: 'valor_desc', rotulo: 'Maior valor' },
  { valor: 'valor_asc', rotulo: 'Menor valor' },
]

const COMPARADORES_DEDUCAO = {
  data_desc: (a, b) => (b.dataLancamento ?? '').localeCompare(a.dataLancamento ?? ''),
  data_asc: (a, b) => (a.dataLancamento ?? '').localeCompare(b.dataLancamento ?? ''),
  valor_desc: (a, b) => Number(b.valor ?? 0) - Number(a.valor ?? 0),
  valor_asc: (a, b) => Number(a.valor ?? 0) - Number(b.valor ?? 0),
}

export function ordenarDeducoes(deducoes, criterio = 'data_desc') {
  return [...deducoes].sort(COMPARADORES_DEDUCAO[criterio] ?? COMPARADORES_DEDUCAO.data_desc)
}

// Primeiro e último dia de um mês "AAAA-MM" (ex.: "2025-06" -> { de: '2025-06-01', ate: '2025-06-30' }),
// nos nomes de parâmetro que a Consulta de Lançamentos espera (`de`/`ate`). Usado pelo gráfico Evolução
// Financeira do Dashboard: clicar num mês abre /deducoes já filtrada nesse período.
export function periodoDoMes(competencia) {
  const [ano, mes] = competencia.split('-').map(Number)
  const ultimoDia = new Date(ano, mes, 0).getDate()
  return { de: `${competencia}-01`, ate: `${competencia}-${String(ultimoDia).padStart(2, '0')}` }
}
