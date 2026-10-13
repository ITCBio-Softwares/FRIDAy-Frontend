import {
  statusProjetoOpcoes,
  situacaoFinanceiraOpcoes,
  situacaoEnvioOpcoes,
  situacaoNotaFiscalOpcoes,
  categoriaRubricaOpcoes,
  naturezaDespesaOpcoes,
  statusMetaOuEtapaOpcoes,
  statusProdutoOpcoes,
  instituicaoOpcoes,
  caracterLimiarOpcoes,
  corLimiarOpcoes,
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
    escopoLimiar: 'PROJETO', // pra onde "+ Adicionar limiar" manda os limiares novos (ver criarLimiaresNovos)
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
      { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true },
    ],
    validar: (d) => ordemDeDatas(d, 'dataInicio', 'dataFim', 'O término não pode ser antes do início'),
  },
  limiar: {
    titulo: 'Novo Limiar de Alerta',
    recurso: 'limiares',
    lista: '/projetos',
    ajuda: 'Regra que monitora o orçamento ou o cronograma — do projeto inteiro, ou de uma rubrica, meta, etapa ou produto específico dele — e dispara um alerta ao passar do valor definido.',
    voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}` : '/projetos'),
    campos: [
      { chave: 'carater', rotulo: 'Caráter', tipo: 'select', opcoes: caracterLimiarOpcoes, obrigatorio: true },
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
      // Cronograma: elemento monitorado em até 3 níveis (meta → etapa → produto), cada um opcional — parar
      // de escolher em qualquer nível monitora "o de cima" (ex.: só a meta, sem descer a uma etapa dela).
      // Produtos sem meta/etapa aparecem já no 1º nível; produtos de uma meta sem etapa, no 2º.
      {
        chave: 'metaRelacionada',
        rotulo: 'Meta relacionada (opcional; vazio monitora o cronograma do projeto inteiro)',
        tipo: 'elementoRelacionado',
        virtual: true, // monta escopo/escopoId em paraPayload; não existe por esse nome no schema
        requerListas: ['metas', 'produtos'],
        fontes: (d, listas) => [
          { rotulo: 'Metas', tipo: 'META', itens: (listas.metas ?? []).filter((m) => m.projetoId === d.projetoId) },
          {
            rotulo: 'Produtos sem meta nem etapa',
            tipo: 'PRODUTO',
            itens: (listas.produtos ?? []).filter((p) => p.projetoId === d.projetoId && !p.metaId && !p.etapaId),
          },
        ],
        mostrarSe: (d) => d.carater === 'CRONOGRAMA',
      },
      {
        chave: 'etapaRelacionada',
        rotulo: 'Etapa relacionada (opcional; vazio monitora a meta inteira)',
        tipo: 'elementoRelacionado',
        virtual: true,
        requerListas: ['etapas', 'produtos'],
        fontes: (d, listas) => {
          const meta = desmarcarElemento(d.metaRelacionada)
          if (meta?.tipo !== 'META') return []
          return [
            { rotulo: 'Etapas', tipo: 'ETAPA', itens: (listas.etapas ?? []).filter((e) => e.metaId === meta.id) },
            { rotulo: 'Produtos desta meta sem etapa', tipo: 'PRODUTO', itens: (listas.produtos ?? []).filter((p) => p.metaId === meta.id && !p.etapaId) },
          ]
        },
        mostrarSe: (d) => d.carater === 'CRONOGRAMA' && desmarcarElemento(d.metaRelacionada)?.tipo === 'META',
      },
      {
        chave: 'produtoRelacionado',
        rotulo: 'Produto relacionado (opcional; vazio monitora a etapa inteira)',
        tipo: 'elementoRelacionado',
        virtual: true,
        requerListas: ['produtos'],
        fontes: (d, listas) => {
          const etapa = desmarcarElemento(d.etapaRelacionada)
          if (etapa?.tipo !== 'ETAPA') return []
          return [{ rotulo: 'Produtos', tipo: 'PRODUTO', itens: (listas.produtos ?? []).filter((p) => p.etapaId === etapa.id) }]
        },
        mostrarSe: (d) => d.carater === 'CRONOGRAMA' && desmarcarElemento(d.etapaRelacionada)?.tipo === 'ETAPA',
      },
      // Orçamento: a rubrica monitorada (opcional; vazia monitora o orçamento do projeto inteiro).
      {
        chave: 'rubricaSelecionada',
        rotulo: 'Rubrica selecionada (opcional; vazio monitora o orçamento do projeto inteiro)',
        tipo: 'select',
        opcoes: 'rubricas',
        filtrarPor: 'projetoId',
        virtual: true,
        mostrarSe: (d) => d.carater === 'FINANCEIRO',
      },
      {
        chave: 'valorDias',
        rotulo: 'Valor (dias de antecedência)',
        tipo: 'inteiro',
        obrigatorio: true,
        min: 1,
        virtual: true,
        mostrarSe: (d) => d.carater === 'CRONOGRAMA',
      },
      {
        chave: 'valorPercentual',
        rotulo: 'Valor (%)',
        tipo: 'float',
        obrigatorio: true,
        min: 0,
        max: 100,
        virtual: true,
        mostrarSe: (d) => d.carater === 'FINANCEIRO',
      },
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 200 },
      { chave: 'cor', rotulo: 'Cor', tipo: 'corLimiar', opcoes: corLimiarOpcoes, obrigatorio: true },
      { chave: 'ativo', rotulo: 'Monitoramento ativo', tipo: 'booleano', padrao: true },
    ],
    // Nomes que paraPayload monta a partir dos campos `virtual` acima (pra npm run validar-backend não
    // acusar "valor" como campo faltando: ele existe, só que sintetizado, não declarado em `campos`).
    produzCampos: ['escopo', 'escopoId', 'valor'],
    // Os 3 níveis de cascata (meta/etapa/produto) e a rubrica são campos só do front: viram escopo/escopoId
    // (o par que o backend espera) aqui, não são enviados do jeito que o usuário os preencheu.
    paraPayload: (payload) => {
      const { metaRelacionada, etapaRelacionada, produtoRelacionado, rubricaSelecionada, valorDias, valorPercentual, ...resto } = payload
      const elemento = desmarcarElemento(produtoRelacionado) ?? desmarcarElemento(etapaRelacionada) ?? desmarcarElemento(metaRelacionada)
      return {
        ...resto,
        escopo: rubricaSelecionada ? 'RUBRICA' : elemento ? elemento.tipo : 'PROJETO',
        escopoId: rubricaSelecionada ?? elemento?.id ?? null,
        valor: valorDias ?? valorPercentual ?? null,
      }
    },
    // Caminho inverso, pra editar um limiar existente: reconstrói os 3 níveis de cascata a partir de
    // escopo/escopoId (precisa de metas/etapas/produtos já carregados — ver PaginaFormulario.jsx).
    paraFormulario: (registro, listas) => {
      const base = {
        ...registro,
        valorDias: registro.carater === 'CRONOGRAMA' ? registro.valor : undefined,
        valorPercentual: registro.carater === 'FINANCEIRO' ? registro.valor : undefined,
        rubricaSelecionada: registro.escopo === 'RUBRICA' ? registro.escopoId : undefined,
      }
      if (registro.escopo === 'PRODUTO') {
        const produto = (listas.produtos ?? []).find((p) => p.id === registro.escopoId)
        if (produto?.etapaId) {
          const etapa = (listas.etapas ?? []).find((e) => e.id === produto.etapaId)
          return {
            ...base,
            metaRelacionada: etapa ? marcarElemento('META', etapa.metaId) : marcarElemento('PRODUTO', produto.id),
            etapaRelacionada: etapa ? marcarElemento('ETAPA', produto.etapaId) : undefined,
            produtoRelacionado: etapa ? marcarElemento('PRODUTO', produto.id) : undefined,
          }
        }
        if (produto?.metaId) {
          return { ...base, metaRelacionada: marcarElemento('META', produto.metaId), etapaRelacionada: marcarElemento('PRODUTO', produto.id) }
        }
        return { ...base, metaRelacionada: marcarElemento('PRODUTO', registro.escopoId) }
      }
      if (registro.escopo === 'ETAPA') {
        const etapa = (listas.etapas ?? []).find((e) => e.id === registro.escopoId)
        return { ...base, metaRelacionada: etapa ? marcarElemento('META', etapa.metaId) : undefined, etapaRelacionada: marcarElemento('ETAPA', registro.escopoId) }
      }
      if (registro.escopo === 'META') return { ...base, metaRelacionada: marcarElemento('META', registro.escopoId) }
      return base
    },
  },
  rubrica: {
    titulo: 'Nova Rubrica',
    recurso: 'rubricas',
    lista: '/projetos',
    ajuda: 'Linha do orçamento do projeto. Uma rubrica que já tem deduções (pagamentos) lançadas não pode ser excluída.',
    voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=financeiro` : '/projetos'),
    escopoLimiar: 'RUBRICA',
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
      { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true },
    ],
    validar: (d) => ordemDeDatas(d, 'dataInicio', 'dataConclusao', 'A conclusão não pode ser antes do início'),
  },
  deducao: {
    titulo: 'Nova Dedução',
    recurso: 'deducoes',
    lista: '/projetos',
    ajuda: 'Lançamento financeiro (pagamento) descontado do valor previsto de uma rubrica. Excluir estorna o valor para o saldo da rubrica.',
    campos: [
      { chave: 'rubricaId', rotulo: 'Rubrica', tipo: 'select', opcoes: 'rubricas', obrigatorio: true, editavelEmEdicao: false, mostrarSaldo: true },
      { chave: 'dataLancamento', rotulo: 'Data do lançamento', tipo: 'data', obrigatorio: true, padrao: hoje },
      { chave: 'valor', rotulo: 'Valor (R$)', tipo: 'float', obrigatorio: true, positivo: true },
      { chave: 'situacaoFinanceira', rotulo: 'Situação financeira', tipo: 'select', opcoes: situacaoFinanceiraOpcoes, obrigatorio: true, padrao: 'A_PAGAR' },
      { chave: 'situacaoEnvio', rotulo: 'Situação de envio (opcional)', tipo: 'select', opcoes: situacaoEnvioOpcoes },
      { chave: 'situacaoNotaFiscal', rotulo: 'Situação da nota fiscal (opcional)', tipo: 'select', opcoes: situacaoNotaFiscalOpcoes },
      { chave: 'competencia', rotulo: 'Competência', tipo: 'mes', maxLen: 7 },
      { chave: 'notaFiscal', rotulo: 'Nota fiscal / recibo / empenho', tipo: 'texto', maxLen: 100 },
      { chave: 'justificativa', rotulo: 'Justificativa', tipo: 'area' },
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
    escopoLimiar: 'META',
    campos: [
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
      { chave: 'numero', rotulo: 'Número (sequencial)', tipo: 'inteiro', min: 1 },
      { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
      { chave: 'objetivo', rotulo: 'Objetivo', tipo: 'area' },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, padrao: 'A_INICIAR' },
      { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true },
    ],
  },
  etapa: {
    titulo: 'Nova Etapa',
    recurso: 'etapas',
    lista: RECURSOS.gantt ? '/cronograma' : '/projetos', // o Gantt está escondido (src/config/recursos.js)
    ajuda: 'Etapa operacional de uma meta, com prazos planejados e reais. Produtos ligados a ela ficam sem etapa se ela for excluída.',
    escopoLimiar: 'ETAPA',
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
      { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true },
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
    escopoLimiar: 'PRODUTO',
    campos: [
      { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true },
      { chave: 'metaId', rotulo: 'Meta (opcional)', tipo: 'select', opcoes: 'metas', filtrarPor: 'projetoId' },
      { chave: 'etapaId', rotulo: 'Etapa (opcional)', tipo: 'select', opcoes: 'etapas', filtrarPor: 'metaId' },
      { chave: 'titulo', rotulo: 'Título da entrega', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusProdutoOpcoes, padrao: 'PLANEJADO' },
      { chave: 'dataInicioPrevista', rotulo: 'Início previsto', tipo: 'data' },
      { chave: 'dataEntregaPrevista', rotulo: 'Entrega prevista', tipo: 'data' },
      { chave: 'dataInicioReal', rotulo: 'Início real', tipo: 'data' },
      { chave: 'dataEntregaReal', rotulo: 'Entrega real', tipo: 'data' },
      { chave: 'linkPasta', rotulo: 'Link da pasta com o produto', tipo: 'url' },
      { chave: 'ativo', rotulo: 'Produto ativo', tipo: 'booleano', padrao: true },
      { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true },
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

// Marca um valor de select em cascata com o tipo de elemento que ele representa (ex.: "META:abc123"),
// usado pelos campos `elementoRelacionado` do limiar — meta, etapa e produto são UUIDs no mesmo formato,
// então o valor sozinho não diz de qual tabela veio. Ver FORM_SPECS.limiar.
const marcarElemento = (tipo, id) => `${tipo}:${id}`
function desmarcarElemento(v) {
  if (!v) return null
  const i = v.indexOf(':')
  return { tipo: v.slice(0, i), id: v.slice(i + 1) }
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

// Monta a prop `opcoes` de CampoFormulario.jsx para um campo select/multiSelect/corLimiar/elementoRelacionado
// (os únicos tipos que a usam). Extraído do laço de renderização de PaginaFormulario.jsx pra ser reaproveitado
// por telas que montam um campo avulso fora do fluxo normal do formulário (ex.: o "Novo limiar" do Painel de Risco).
export function montarOpcoesDoCampo(campo, dados, listas) {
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
  return { opcoes: { lista: [] }, semOpcoes: false }
}

// Quais listas da API o formulário precisa carregar (só as que ele usa). `requerListas`: campos cujas
// opções não vêm de uma `opcoes` relacional simples (ex.: `elementoRelacionado`, que combina mais de uma lista).
export function listasNecessarias(spec) {
  const deOpcoes = spec.campos.map((c) => c.opcoes).filter((o) => typeof o === 'string')
  const deRequerListas = spec.campos.flatMap((c) => c.requerListas ?? [])
  return [...new Set([...deOpcoes, ...deRequerListas])]
}

// Valor inicial de um campo ao criar (`padrao` pode ser função, como a data de hoje).
export function valorPadrao(campo) {
  return typeof campo.padrao === 'function' ? campo.padrao() : campo.padrao
}
