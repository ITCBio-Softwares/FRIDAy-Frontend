import { QueryClient } from '@tanstack/react-query'

// Tempo em que o que foi baixado vale sem pedir de novo (também usado pelas coleções cruas, ver colecaoCrua).
export const TEMPO_DE_VIDA_MS = 30_000

// Cliente único do React Query, fora de App.jsx para a camada de API (colecoes.js) também poder consultar o
// cache: as telas e as junções de listagens.js/dashboard.js compartilham as mesmas listas baixadas.
// Erros 4xx não melhoram tentando de novo; falhas de rede/5xx ganham uma segunda chance.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: TEMPO_DE_VIDA_MS,
      refetchOnWindowFocus: false,
      retry: (tentativas, erro) => !(erro?.status >= 400 && erro?.status < 500) && tentativas < 1,
    },
  },
})
