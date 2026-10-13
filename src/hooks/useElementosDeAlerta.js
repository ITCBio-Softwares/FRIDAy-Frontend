import { useDeducoes, useEtapas, useLimiares, useMetas, useProdutos, useProjetos, useRubricas } from './useDados'

// Tudo o que é preciso para escrever um alerta de notificação além da própria notificação: o limiar e o
// elemento a que ele se aplica (projeto, rubrica, meta, etapa, produto ou dedução). `habilitado` evita
// buscar tudo quando não há nada a mostrar.
export function useElementosDeAlerta(habilitado = true) {
  const opcoes = { enabled: habilitado }
  const consultas = [
    useLimiares(opcoes),
    useProjetos(opcoes),
    useRubricas(opcoes),
    useMetas(opcoes),
    useEtapas(opcoes),
    useProdutos(opcoes),
    useDeducoes(opcoes),
  ]
  const [limiaresQ, projetosQ, rubricasQ, metasQ, etapasQ, produtosQ, deducoesQ] = consultas
  return {
    pronto: habilitado && consultas.every((q) => q.isSuccess),
    erro: consultas.find((q) => q.isError)?.error ?? null,
    refazer: () => consultas.forEach((q) => q.isError && q.refetch()),
    limiares: limiaresQ.data,
    dados: {
      projetos: projetosQ.data,
      rubricas: rubricasQ.data,
      metas: metasQ.data,
      etapas: etapasQ.data,
      produtos: produtosQ.data,
      deducoes: deducoesQ.data,
    },
  }
}
