import {
  categoriaRubricaOpcoes,
  instituicaoOpcoes,
  situacaoEnvioOpcoes,
  situacaoFinanceiraOpcoes,
  situacaoNotaFiscalOpcoes,
  statusMetaOuEtapaOpcoes,
  statusProdutoOpcoes,
  statusProjetoOpcoes,
} from './enums'
import { formatarData, formatarMoeda, rotuloDe } from './formatadores'
import { somarValores } from './financeiro'

// Funções puras que montam as linhas (cabeçalho + dados) das planilhas exportadas pelas telas de
// listagem. Cada uma corresponde a uma tela/aba; nenhuma delas acessa a rede ou o DOM.

export function linhasExportacaoContas(contas) {
  return [
    ['Nome', 'Financiador', 'Banco', 'Agência', 'Conta', 'Observação', 'Status'],
    ...contas.map((c) => [
      c.nome,
      c.financiador ?? '',
      c.banco ?? '',
      c.agencia ?? '',
      c.conta ?? '',
      c.observacao ?? '',
      c.ativo === false ? 'Inativa' : 'Ativa',
    ]),
  ]
}

export function linhasExportacaoFinanciadores(financiadores, projetos) {
  return [
    ['Nome', 'Sigla', 'Site', 'Projetos', 'Total aprovado', 'Status'],
    ...financiadores.map((f) => {
      const doFinanciador = projetos.filter((p) => p.financiadorId === f.id)
      const orcado = somarValores(doFinanciador, 'valorOrcado')
      return [f.nome, f.sigla ?? '', f.site ?? '', doFinanciador.length, formatarMoeda(orcado), f.ativo === false ? 'Inativo' : 'Ativo']
    }),
  ]
}

export function linhasExportacaoProjetos(projetos) {
  return [
    ['Nome', 'Apelido', 'Financiador', 'Instituição', 'Data início', 'Data fim', 'Valor aprovado', 'Status'],
    ...projetos.map((p) => [
      p.nome ?? '',
      p.apelido ?? '',
      p.financiador ?? 'Sem financiador',
      p.instituicao ? rotuloDe(instituicaoOpcoes, p.instituicao) : '',
      formatarData(p.dataInicio),
      formatarData(p.dataFim),
      p.valorOrcado != null ? formatarMoeda(p.valorOrcado) : '',
      (p.status ?? []).map((s) => rotuloDe(statusProjetoOpcoes, s)).join(', '),
    ]),
  ]
}

export function linhasExportacaoRubricas(rubricas) {
  return [
    ['Rubrica', 'Projeto', 'Financiador', 'Conta', 'Categoria', 'Valor aprovado', 'Pago', 'Saldo'],
    ...rubricas.map((r) => [
      r.nome,
      r.projeto ?? '',
      r.financiador ?? '',
      r.conta ?? '',
      rotuloDe(categoriaRubricaOpcoes, r.categoria),
      formatarMoeda(r.valorOrcado),
      formatarMoeda(r.gasto),
      r.saldo != null ? formatarMoeda(r.saldo) : '',
    ]),
  ]
}

export function linhasExportacaoDeducoes(deducoes) {
  return [
    [
      'Data',
      'Competência',
      'Rubrica',
      'Projeto',
      'Financiador',
      'Conta',
      'Etapa',
      'Valor',
      'Situação financeira',
      'Situação de envio',
      'Situação da nota fiscal',
      'Nota fiscal',
      'Justificativa',
    ],
    ...deducoes.map((d) => [
      formatarData(d.dataLancamento),
      d.competencia ?? '',
      d.rubrica ?? '',
      d.projeto ?? '',
      d.financiador ?? '',
      d.conta ?? '',
      d.etapaFinanceiroNumero != null ? `Etapa ${d.etapaFinanceiroNumero}` : '',
      formatarMoeda(d.valor),
      rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira),
      d.situacaoEnvio ? rotuloDe(situacaoEnvioOpcoes, d.situacaoEnvio) : '',
      d.situacaoNotaFiscal ? rotuloDe(situacaoNotaFiscalOpcoes, d.situacaoNotaFiscal) : '',
      d.notaFiscal ?? '',
      d.justificativa ?? '',
    ]),
  ]
}

export function linhasExportacaoUsuarios(usuarios) {
  return [['Nome', 'E-mail', 'Status'], ...usuarios.map((u) => [u.nome, u.email, u.status === 'ATIVO' ? 'Ativo' : 'Inativo'])]
}

export function linhasExportacaoMetas(metas) {
  return [
    ['Número', 'Título', 'Objetivo', 'Status'],
    ...metas.map((m) => [m.numero ?? '', m.titulo, m.objetivo ?? '', rotuloDe(statusMetaOuEtapaOpcoes, m.status)]),
  ]
}

export function linhasExportacaoEtapas(etapas, metasPorId) {
  return [
    ['Número', 'Meta', 'Título', 'Status', 'Início previsto', 'Término previsto', 'Início real', 'Término real'],
    ...etapas.map((e) => [
      e.numero ?? '',
      metasPorId.get(e.metaId)?.titulo ?? '',
      e.titulo,
      rotuloDe(statusMetaOuEtapaOpcoes, e.status),
      formatarData(e.dataInicioPrevista),
      formatarData(e.dataFimPrevista),
      formatarData(e.dataInicioReal),
      formatarData(e.dataFimReal),
    ]),
  ]
}

// Título, meta, etapa, status e as quatro datas (o módulo Produtos, com acompanhamento
// planejado e real, foi incorporado a esta aba).
export function linhasExportacaoProdutos(produtos, metasPorId, etapasPorId) {
  return [
    ['Título', 'Meta', 'Etapa', 'Status', 'Início previsto', 'Entrega prevista', 'Início real', 'Entrega real'],
    ...produtos.map((p) => [
      p.titulo,
      metasPorId.get(p.metaId)?.titulo ?? '',
      etapasPorId.get(p.etapaId)?.titulo ?? '',
      rotuloDe(statusProdutoOpcoes, p.status),
      formatarData(p.dataInicioPrevista),
      formatarData(p.dataEntregaPrevista),
      formatarData(p.dataInicioReal),
      formatarData(p.dataEntregaReal),
    ]),
  ]
}
