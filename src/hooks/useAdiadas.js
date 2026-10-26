import { useSyncExternalStore } from 'react'
import { assinarAdiadas, lerAdiadas } from '../data/notificacoes'
import { useNotificacoes } from './useDados'

// Ids das notificações que a pessoa deixou para "ler depois" neste navegador (atualiza sozinho).
export const useAdiadas = () => useSyncExternalStore(assinarAdiadas, lerAdiadas)

// As adiadas que seguem valendo: ainda existem, já foram disparadas e não foram resolvidas. É o número do sino.
export function useNaoLidas() {
  const adiadas = useAdiadas()
  const notificacoes = useNotificacoes().data ?? []
  return notificacoes.filter((n) => adiadas.includes(n.id) && !n.resolvido && n.ultimoEnvio)
}
