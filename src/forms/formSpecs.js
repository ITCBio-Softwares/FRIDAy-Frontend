import {
  statusProjetoOpcoes,
  statusFinanceiroOpcoes,
  categoriaRubricaOpcoes,
  naturezaDespesaOpcoes,
  statusMetaOuEtapaOpcoes,
  statusProdutoOpcoes,
  prioridadeOpcoes,
  instituicaoOpcoes,
  nivelAlertaOpcoes,
  tipoLimiarOpcoes,
  entidadeAlertaOpcoes,
} from '../data/dados'
import { RECURSOS } from '../config/recursos'

// Descrição declarativa de cada formulário. Fonte: docs/diagrams/schema.dbml do backend (notas
// "[FRONT - FORMULÁRIO]") e os schemas Pydantic de src/schemas. Propriedades de um campo:
//   chave            nome enviado à API, em camelCase (o client converte para snake_case)
//   tipo             texto | email | url | senha | area | float | inteiro | data | mes | booleano |
//                    select | multiSelect
//   obrigatorio      true (sempre) | 'criacao' (só ao criar)
//   minLen / maxLen  tamanho do texto; min / max / positivo (> 0) para números — iguais aos do schema
//   opcoes           lista estática [{ valor, rotulo }] OU o nome de uma lista vinda da API
//                    ('financiadores' | 'projetos' | 'rubricas' | 'metas' | 'etapas'), resolvida por resolverOpcoes()
//   filtrarPor       select em cascata: mostra só as opções cujo campo de mesmo nome é igual ao valor que o
//                    formulário tem em outro campo. Funciona com `opcoes` relacional (ex.: a meta do produto
//                    só lista metas do projeto escolhido) ou estática (ex.: a natureza da despesa só lista as
//                    da categoria escolhida — cada opção de `naturezaDespesaOpcoes` carrega a sua `categoria`)
//   padrao           valor inicial ao CRIAR (valor ou função); o registro passado a openForm() tem precedência
//   editavelEmEdicao false = travado ao editar; esses campos também não vão no payload de atualização
//   mostrarSe        (dados, emEdicao, listas) => boolean: campo condicional (`listas` = listas da API já carregadas)
//   pendenteBackend  campo/formulário proposto que o backend ainda não tem (vira "adiantado" no validar-backend)
// Propriedades do formulário: `lista` (tela de origem, destino padrão ao salvar/excluir), `ajuda`
// (texto no topo da página), `voltarPara(dados, id)` (destino mais específico, ex.: o projeto da
// rubrica), `excluir: false` (sem botão de excluir). Cada formulário tem duas telas, em
// `/{recurso}/novo` e `/{recurso}/:id/editar` (ver src/forms/rotas.js e src/pages/PaginaFormulario.jsx).
// `recurso` é a chave em src/api/servicos.js para onde o formulário grava. `npm run validar-backend`
// confere estes campos contra os schemas do backend.

const hoje = () => new Date().toISOString().slice(0, 10)

export const FORM_SPECS = {
  financiador: {
    titulo: 'Novo Financiador',
    recurso: 'financiadores',
    lista: '/financiadores',
    ajuda: 'Órgão de fomento ou empresa parceira. Um financiador com projetos vinculados não pode ser excluído.',
    campos: [
      { chave: 'nome', rotulo: 'Nome do financiador', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 150 },
      { chave: 'sigla', rotulo: 'Sigla', tipo: 'texto', maxLen: 50 },
      { chave: 'site', rotulo: 'Site', tipo: 'url', maxLen: 255 },
      { chave: 'logoUrl', rotulo: 'Logo (URL da imagem)', tipo: 'url', maxLen: 500 },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'ativo', rotulo: 'Financiador ativo', tipo: 'booleano', padrao: true },
    ],
  },
  projeto: {
    titulo: 'Novo Projeto',
    recurso: 'projetos',
    lista: '/projetos',
    ajuda: 'Dados contratuais do convênio. Rubricas, metas e limiares de alerta são cadastrados na tela do projeto. Um projeto com execução financeira não pode ser excluído.',
    voltarPara: (d, id) => (id ? `/projetos/${id}` : '/projetos'),
    campos: [
      { chave: 'nome', rotulo: 'Nome oficial', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
      { chave: 'apelido', rotulo: 'Apelido (identificador curto)', tipo: 'texto', maxLen: 50 },
      { chave: 'coordenador', rotulo: 'Coordenador', tipo: 'texto', maxLen: 150 },
      { chave: 'financiadorId', rotulo: 'Financiador', tipo: 'select', opcoes: 'financiadores' },
      // Instituição executora (ITCBIO ou UFPE): também são as abas do Dashboard.
      { chave: 'instituicao', rotulo: 'Instituição', tipo: 'select', opcoes: instituicaoOpcoes, obrigatorio: true, padrao: 'ITCBIO' },
      { chave: 'dataInicio', rotulo: 'Início da vigência', tipo: 'data' },
      { chave: 'dataFim', rotulo: 'Término da vigência', tipo: 'data' },
      { chave: 'valorOrcado', rotulo: 'Valor orçado (R$)', tipo: 'float', obrigatorio: true, min: 0 },
      { chave: 'status', rotulo: 'Status', tipo: 'multiSelect', opcoes: statusProjetoOpcoes, padrao: ['EM_PROCESSO'] },
      { chave: 'linkPasta', rotulo: 'Link da pasta compartilhada', tipo: 'url' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'ativo', rotulo: 'Projeto ativo', tipo: 'booleano', padrao: true },
    ],
    validar: (d) => ordemDeDatas(d, 'dataInicio', 'dataFim', 'O término não pode ser antes do início'),
  },
  limiar: {
    titulo: 'Novo Limiar de Alerta',
    recurso: 'limiares',
    lista: '/projetos',
    ajuda: 'Regra que dispara um alerta quando o consumo do orçamento ou a proximidade de um prazo passa do valor definido.',
    voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}` : '/projetos'),
    campos: [
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
      { chave: 'tipo', rotulo: 'Métrica monitorada', tipo: 'select', opcoes: tipoLimiarOpcoes, obrigatorio: true },
      { chave: 'nivel', rotulo: 'Severidade', tipo: 'select', opcoes: nivelAlertaOpcoes, obrigatorio: true, padrao: 'ATENCAO' },
      {
        chave: 'porcentagem',
        rotulo: 'Consumo do orçamento (%)',
        tipo: 'float',
        obrigatorio: true,
        min: 0,
        max: 100,
        mostrarSe: (d) => d.tipo === 'ORCAMENTO',
      },
      {
        chave: 'diasAntecedencia',
        rotulo: 'Antecedência do prazo (dias)',
        tipo: 'inteiro',
        obrigatorio: true,
        min: 1,
        mostrarSe: (d) => d.tipo === 'CRONOGRAMA',
      },
      { chave: 'entidade', rotulo: 'Aplicar a (opcional; vazio = todos os prazos)', tipo: 'select', opcoes: entidadeAlertaOpcoes },
      { chave: 'mensagem', rotulo: 'Mensagem personalizada', tipo: 'texto', maxLen: 200 },
      { chave: 'ativo', rotulo: 'Monitoramento ativo', tipo: 'booleano', padrao: true },
    ],
  },
  rubrica: {
    titulo: 'Nova Rubrica',
    recurso: 'rubricas',
    lista: '/projetos',
    ajuda: 'Linha do orçamento do projeto. Uma rubrica que já tem deduções (pagamentos) lançadas não pode ser excluída.',
    voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=financeiro` : '/projetos'),
    campos: [
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 200 },
      { chave: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: categoriaRubricaOpcoes, obrigatorio: true },
      { chave: 'naturezaDespesa', rotulo: 'Natureza da despesa', tipo: 'select', opcoes: naturezaDespesaOpcoes, filtrarPor: 'categoria' },
      { chave: 'dataInicio', rotulo: 'Início da vigência', tipo: 'data' },
      { chave: 'dataConclusao', rotulo: 'Fim da vigência', tipo: 'data' },
      { chave: 'valorPrevisto', rotulo: 'Valor previsto (R$)', tipo: 'float', obrigatorio: true, min: 0 },
      { chave: 'gastoAnterior', rotulo: 'Gasto anterior ao sistema (R$)', tipo: 'float', min: 0 },
      { chave: 'observacao', rotulo: 'Observações', tipo: 'area' },
      { chave: 'ativo', rotulo: 'Rubrica ativa', tipo: 'booleano', padrao: true },
    ],
    validar: (d) => ordemDeDatas(d, 'dataInicio', 'dataConclusao', 'A conclusão não pode ser antes do início'),
  },
  deducao: {
    titulo: 'Nova Dedução',
    recurso: 'deducoes',
    lista: '/projetos',
    ajuda: 'Lançamento financeiro (pagamento) descontado do valor previsto de uma rubrica. Excluir estorna o valor para o saldo da rubrica.',
    campos: [
      { chave: 'rubricaId', rotulo: 'Rubrica', tipo: 'select', opcoes: 'rubricas', obrigatorio: true, editavelEmEdicao: false },
      { chave: 'dataLancamento', rotulo: 'Data do lançamento', tipo: 'data', obrigatorio: true, padrao: hoje },
      { chave: 'valor', rotulo: 'Valor (R$)', tipo: 'float', obrigatorio: true, positivo: true },
      { chave: 'statusFinanceiro', rotulo: 'Situação financeira', tipo: 'select', opcoes: statusFinanceiroOpcoes, obrigatorio: true },
      { chave: 'competencia', rotulo: 'Competência', tipo: 'mes', maxLen: 7 },
      { chave: 'notaFiscal', rotulo: 'Nota fiscal / recibo / empenho', tipo: 'texto', maxLen: 100 },
      { chave: 'observacao', rotulo: 'Favorecido e descrição', tipo: 'area' },
      { chave: 'ativo', rotulo: 'Lançamento ativo', tipo: 'booleano', padrao: true },
    ],
  },
  meta: {
    titulo: 'Nova Meta',
    recurso: 'metas',
    lista: '/projetos',
    ajuda: 'Meta física do convênio. Excluir uma meta remove também as suas etapas.',
    voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=plano` : '/projetos'),
    campos: [
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
      { chave: 'numero', rotulo: 'Número (sequencial)', tipo: 'inteiro', min: 1 },
      { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
      { chave: 'objetivo', rotulo: 'Objetivo', tipo: 'area' },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, padrao: 'A_INICIAR' },
    ],
  },
  etapa: {
    titulo: 'Nova Etapa',
    recurso: 'etapas',
    lista: RECURSOS.gantt ? '/cronograma' : '/projetos', // o Gantt está escondido (src/config/recursos.js)
    ajuda: 'Etapa operacional de uma meta, com prazos planejados e reais. Produtos ligados a ela ficam sem etapa se ela for excluída.',
    campos: [
      { chave: 'metaId', rotulo: 'Meta', tipo: 'select', opcoes: 'metas', obrigatorio: true, editavelEmEdicao: false },
      { chave: 'numero', rotulo: 'Número (sequencial)', tipo: 'inteiro', min: 1 },
      { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, padrao: 'A_INICIAR' },
      { chave: 'dataInicioPrevista', rotulo: 'Início previsto', tipo: 'data' },
      { chave: 'dataFimPrevista', rotulo: 'Término previsto', tipo: 'data' },
      { chave: 'dataInicioReal', rotulo: 'Início real', tipo: 'data' },
      { chave: 'dataFimReal', rotulo: 'Término real', tipo: 'data' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'acoes', rotulo: 'Ações previstas', tipo: 'area' },
      { chave: 'justificativaAtraso', rotulo: 'Justificativa de atraso', tipo: 'area' },
      // Lista de responsáveis (nome + e-mail), tabela própria no backend (RESPONSAVEL, 1-N com a etapa).
      // O PUT substitui a lista inteira pela enviada; por isso o campo manda sempre todos, não só os novos.
      { chave: 'responsaveis', rotulo: 'Responsáveis', tipo: 'listaResponsaveis' },
    ],
    validar: (d) => ({
      ...ordemDeDatas(d, 'dataInicioPrevista', 'dataFimPrevista', 'O término previsto não pode ser antes do início'),
      ...ordemDeDatas(d, 'dataInicioReal', 'dataFimReal', 'O término real não pode ser antes do início'),
    }),
  },
  produto: {
    titulo: 'Novo Produto',
    recurso: 'produtos',
    lista: '/projetos',
    ajuda: 'Entrega formal e auditável, ligada a um projeto e, se quiser, a uma meta e a uma etapa dele.',
    voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=plano` : '/projetos'),
    campos: [
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true },
      { chave: 'metaId', rotulo: 'Meta (opcional)', tipo: 'select', opcoes: 'metas', filtrarPor: 'projetoId' },
      { chave: 'etapaId', rotulo: 'Etapa (opcional)', tipo: 'select', opcoes: 'etapas', filtrarPor: 'metaId' },
      { chave: 'titulo', rotulo: 'Título da entrega', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
      { chave: 'prioridade', rotulo: 'Prioridade', tipo: 'select', opcoes: prioridadeOpcoes, padrao: 'MEDIA' },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusProdutoOpcoes, padrao: 'PLANEJADO' },
      { chave: 'dataInicioPrevista', rotulo: 'Início previsto', tipo: 'data' },
      { chave: 'dataEntregaPrevista', rotulo: 'Entrega prevista', tipo: 'data' },
      { chave: 'dataInicioReal', rotulo: 'Início real', tipo: 'data' },
      { chave: 'dataEntregaReal', rotulo: 'Entrega real', tipo: 'data' },
      { chave: 'linkPasta', rotulo: 'Link da pasta com o produto', tipo: 'url' },
      { chave: 'ativo', rotulo: 'Produto ativo', tipo: 'booleano', padrao: true },
    ],
    validar: (d) => ({
      ...ordemDeDatas(d, 'dataInicioPrevista', 'dataEntregaPrevista', 'A entrega prevista não pode ser antes do início'),
      ...ordemDeDatas(d, 'dataInicioReal', 'dataEntregaReal', 'A entrega real não pode ser antes do início'),
    }),
  },
  // A instituição executora do projeto é um enum fixo (ITCBIO, UFPE): não há cadastro nem formulário para ela.
  usuario: {
    titulo: 'Novo Usuário',
    recurso: 'usuarios',
    lista: '/usuarios',
    ajuda: 'Conta de acesso ao sistema. Contas não são apagadas (para preservar a trilha de auditoria): use "Inativar" na lista.',
    excluir: false,
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 150 },
      { chave: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true },
      { chave: 'senha', rotulo: 'Senha', tipo: 'senha', obrigatorio: 'criacao', minLen: 8, maxLen: 100, mostrarSe: (_d, emEdicao) => !emEdicao },
    ],
  },
}

function ordemDeDatas(d, inicio, fim, mensagem) {
  return d[inicio] && d[fim] && d[fim] < d[inicio] ? { [fim]: mensagem } : {}
}

// Transforma a lista da API em [{ valor, rotulo }] para um campo relacional.
const MAPEADORES = {
  financiadores: (f) => ({ valor: f.id, rotulo: f.sigla ? `${f.sigla} — ${f.nome}` : f.nome }),
  projetos: (p) => ({ valor: p.id, rotulo: p.apelido || p.nome || p.id }),
  rubricas: (r) => ({ valor: r.id, rotulo: r.projeto ? `${r.nome} (${r.projeto})` : r.nome }),
  metas: (m) => ({ valor: m.id, rotulo: m.projeto ? `${m.rotulo ?? m.titulo} (${m.projeto})` : m.rotulo ?? m.titulo }),
  etapas: (e) => ({ valor: e.id, rotulo: e.meta ? `${e.rotulo ?? e.titulo} — ${e.meta}` : e.rotulo ?? e.titulo }),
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

// Quais listas da API o formulário precisa carregar (só as que ele usa).
export function listasNecessarias(spec) {
  return [...new Set(spec.campos.map((c) => c.opcoes).filter((o) => typeof o === 'string'))]
}

// Valor inicial de um campo ao criar (`padrao` pode ser função, como a data de hoje).
export function valorPadrao(campo) {
  return typeof campo.padrao === 'function' ? campo.padrao() : campo.padrao
}
