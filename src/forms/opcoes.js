// Opções dos campos e listas que um formulário precisa: montadas a partir das listas da API.
import { COORDENADOR_LEGADO } from './auxiliares'

// Transforma a lista da API em [{ valor, rotulo }] para um campo relacional.
const MAPEADORES = {
  financiadores: (f) => ({ valor: f.id, rotulo: f.sigla ? `${f.sigla} — ${f.nome}` : f.nome }),
  contas: (c) => ({ valor: c.id, rotulo: c.financiador ? `${c.nome} (${c.financiador})` : c.nome }),
  projetos: (p) => ({ valor: p.id, rotulo: p.apelido || p.nome || p.id }),
  rubricas: (r) => ({ valor: r.id, rotulo: r.projeto ? `${r.nome} (${r.projeto})` : r.nome }),
  fatias: (f) => ({ valor: f.id, rotulo: f.rotulo }),
  metas: (m) => ({ valor: m.id, rotulo: m.projeto ? `${m.rotulo ?? m.titulo} (${m.projeto})` : (m.rotulo ?? m.titulo) }),
  responsaveis: (r) => ({ valor: r.id, rotulo: r.email ? `${r.nome} (${r.email})` : r.nome }),
  etapas: (e) => ({ valor: e.id, rotulo: e.meta ? `${e.rotulo ?? e.titulo} — ${e.meta}` : (e.rotulo ?? e.titulo) }),
}

// `listas` = { financiadores: [...], projetos: [...], ... } já carregadas da API.
// Devolve { opcoes, carregando } para o campo.
// `valores` = o que o formulário já tem preenchido, para os campos com `filtrarPor`: com o campo de referência
// escolhido, só aparecem os itens ligados a ele; sem escolha, aparecem todos.
export function resolverOpcoes(campo, listas, valores = {}) {
  const referencia = campo.filtrarPor ? valores[campo.filtrarPor] : undefined

  if (Array.isArray(campo.opcoes)) {
    // Cascata entre dois selects estáticos (ex.: natureza da despesa filtrada pela categoria da rubrica):
    // sem valor escolhido no campo de referência, mostra tudo (igual às listas relacionais, abaixo).
    const opcoes = referencia ? campo.opcoes.filter((o) => o[campo.filtrarPor] === referencia) : campo.opcoes
    return { opcoes, carregando: false }
  }

  let dados = listas[campo.opcoes]
  if (dados && referencia) dados = dados.filter((item) => item[campo.filtrarPor] === referencia)
  return { opcoes: (dados ?? []).map(MAPEADORES[campo.opcoes]), carregando: listas[campo.opcoes] === undefined }
}

// Monta a prop `opcoes` de CampoFormulario.jsx para um campo select/multiSelect/corLimiar/elementoRelacionado
// (os únicos tipos que a usam). Extraído do laço de renderização de PaginaFormulario.jsx pra ser reaproveitado
// por telas que montam um campo avulso fora do fluxo normal do formulário (ex.: o "Novo limiar" do Painel de Risco).
export function montarOpcoesDoCampo(campo, dados, listas) {
  if (campo.tipo === 'listaResponsaveis') {
    // Todos os responsáveis ativos do cadastro, com o que o campo precisa para mostrar e para mandar o id.
    const pessoas = (listas.responsaveis ?? []).map(({ id, nome, email }) => ({ id, nome, email: email ?? '' }))
    return { opcoes: { lista: pessoas, carregando: listas.responsaveis === undefined }, semOpcoes: false }
  }
  if (campo.tipo === 'responsavel') {
    const { opcoes: lista, carregando } = resolverOpcoes(campo, listas, dados)
    // Coordenador antigo, só em texto: continua aparecendo como opção (ver COORDENADOR_LEGADO).
    const legado =
      dados[campo.chave] === COORDENADOR_LEGADO ? [{ valor: COORDENADOR_LEGADO, rotulo: `${dados.coordenador} (sem cadastro)` }] : []
    return { opcoes: { lista: [...legado, ...lista], mensagemVazia: carregando ? 'Carregando…' : undefined, carregando }, semOpcoes: false }
  }
  if (campo.tipo === 'select' || campo.tipo === 'multiSelect' || campo.tipo === 'corLimiar') {
    const { opcoes: lista, carregando } = resolverOpcoes(campo, listas, dados)
    const semOpcoes = lista.length === 0
    return { opcoes: { lista, mensagemVazia: carregando ? 'Carregando…' : semOpcoes ? 'Sem opções cadastradas' : undefined }, semOpcoes }
  }
  if (campo.tipo === 'elementoRelacionado') {
    // Combina mais de uma lista da API (ex.: metas + produtos sem meta/etapa) num só select, agrupado por
    // tipo — cada opção carrega o tipo no valor (ver marcarElemento, acima).
    const grupos = campo
      .fontes(dados, listas)
      .map((g) => ({
        rotulo: g.rotulo,
        opcoes: g.itens.map((item) => ({ valor: `${g.tipo}:${item.id}`, rotulo: item.titulo ?? item.nome ?? item.rotulo ?? item.id })),
      }))
      .filter((g) => g.opcoes.length > 0)
    const semOpcoes = grupos.length === 0
    return { opcoes: { grupos, mensagemVazia: semOpcoes ? 'Nenhuma opção disponível' : undefined }, semOpcoes }
  }
  if (campo.tipo === 'etapasFinanceiroProjeto') {
    // Não é um select: `opcoes.valorOrcado` é só o que o campo precisa do resto do formulário, pra
    // calcular o percentual de cada etapa e quanto falta distribuir (ver EtapasFinanceiroProjeto em
    // CampoFormulario.jsx).
    return { opcoes: { valorOrcado: dados.valorOrcado }, semOpcoes: false }
  }
  return { opcoes: { lista: [] }, semOpcoes: false }
}

// Quais listas da API o formulário precisa carregar (só as que ele usa). `requerListas`: campos cujas
// opções não vêm de uma `opcoes` relacional simples (ex.: `elementoRelacionado`, que combina mais de uma lista).
export function listasNecessarias(spec) {
  const deOpcoes = spec.campos.map((c) => c.opcoes).filter((o) => typeof o === 'string')
  const deRequerListas = spec.campos.flatMap((c) => c.requerListas ?? [])
  // `fatias` não vem da API: é derivada (montarFatias) a partir destas três listas.
  const concretas = [...deOpcoes, ...deRequerListas].flatMap((nome) =>
    nome === 'fatias' ? ['rubricas', 'etapasFinanceiro', 'rubricasEtapa'] : [nome]
  )
  return [...new Set(concretas)]
}

// Valor inicial de um campo ao criar (`padrao` pode ser função, como a data de hoje).
export function valorPadrao(campo) {
  return typeof campo.padrao === 'function' ? campo.padrao() : campo.padrao
}
