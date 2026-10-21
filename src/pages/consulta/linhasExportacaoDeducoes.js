import { situacaoEnvioOpcoes, situacaoFinanceiraOpcoes, situacaoNotaFiscalOpcoes } from '../../data/enums'
import { formatarData, formatarMoeda, rotuloDe } from '../../data/formatadores'

// Linhas da planilha da lista filtrada e ordenada (busca, projeto, financiador, período, faixa de valor e ordenação).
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
