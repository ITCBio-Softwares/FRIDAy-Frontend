import { USAR_MOCKS } from '../../api/client'
import { useSaudeDaApi } from '../../hooks/useDados'

// Indicador de desenvolvimento: só aparece em `npm run dev` ou com dados de demonstração.
export default function StatusBackend() {
  const saude = useSaudeDaApi()
  if (USAR_MOCKS) {
    return <div className="text-xs text-[var(--color-muted-3)]">Modo demonstração: dados fictícios</div>
  }
  if (!import.meta.env.DEV) return null

  const status = saude.isPending ? 'verificando' : saude.isError ? 'offline' : 'online'
  const cor = status === 'online' ? 'var(--color-ok)' : status === 'offline' ? 'var(--color-critical)' : 'var(--color-muted-4)'
  const texto = {
    online: 'Backend conectado',
    offline: 'Backend indisponível',
    verificando: 'Verificando conexão com o backend…',
  }[status]

  return (
    <div className="flex items-center gap-2 text-xs text-[var(--color-muted-3)]">
      <span className="h-2 w-2 rounded-full" style={{ background: cor }} />
      {texto}
    </div>
  )
}