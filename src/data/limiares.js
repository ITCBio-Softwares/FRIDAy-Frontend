// Quais caráteres cada escopo de limiar aceita (mesma matriz do backend, MATRIZ_ESCOPO_CARATER): um limiar fora dela
// nunca seria avaliado por nenhum monitor, então o backend recusa (400) e o formulário nem oferece a opção.
//   PROJETO: o projeto inteiro (orçamento, prazo ou pagamentos)   RUBRICA: orçamento da rubrica ou pagamentos dela
//   META / ETAPA / PRODUTO: prazo                                    DEDUCAO (lançamento): lembrete de pagamento
export const CARATERES_POR_ESCOPO = {
  PROJETO: ['FINANCEIRO', 'CRONOGRAMA', 'PAGAMENTO'],
  RUBRICA: ['FINANCEIRO', 'PAGAMENTO'],
  META: ['CRONOGRAMA'],
  ETAPA: ['CRONOGRAMA'],
  PRODUTO: ['CRONOGRAMA'],
  DEDUCAO: ['PAGAMENTO'],
}

export const caraterValidoParaEscopo = (escopo, carater) => (CARATERES_POR_ESCOPO[escopo ?? 'PROJETO'] ?? []).includes(carater)

// Cronograma e pagamento medem dias de antecedência (inteiro); orçamento mede a porcentagem consumida.
export const caraterEmDias = (carater) => carater === 'CRONOGRAMA' || carater === 'PAGAMENTO'
