import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AlertasModal from '../components/AlertasModal'
import { caminhoEdicao, caminhoNovo } from '../forms/rotas'

const CHAVE_LIDOS = 'integrabio_alertas_lidos'

function lerLidos() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_LIDOS))
    return Array.isArray(salvo) ? salvo : []
  } catch {
    return []
  }
}

const UiContext = createContext(null)

// Estado de interface compartilhado: peek de alertas, toast, alertas marcados como lidos (só no
// navegador, o backend não guarda) e o atalho para abrir as telas de formulário.
export function UiProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [alertasAberto, setAlertasAberto] = useState(false)
  const [toastMsg, setToastMsg] = useState(null)
  const [alertasLidos, setAlertasLidos] = useState(lerLidos)
  const timerToast = useRef(null)

  useEffect(() => () => clearTimeout(timerToast.current), [])

  const showToast = useCallback((msg) => {
    clearTimeout(timerToast.current)
    setToastMsg(msg)
    timerToast.current = setTimeout(() => setToastMsg(null), 2200)
  }, [])

  // Cada formulário é uma tela com URL própria (src/forms/rotas.js):
  //   openForm('projeto')                      -> /projetos/novo
  //   openForm('projeto', registro)            -> /projetos/{id}/editar (se o registro tiver `id`)
  //   openForm('rubrica', { projetoId })       -> /rubricas/novo?projetoId=...  (sem `id`: cria já preenchido)
  // A tela de origem vai em `state.voltar`, para o formulário devolver a pessoa para lá ao terminar.
  const localAtual = useRef(location)
  useEffect(() => {
    localAtual.current = location // o callback abaixo fica estável e ainda vê a tela atual
  }, [location])
  const openForm = useCallback(
    (chave, registro = null) => {
      const voltar = localAtual.current.pathname + localAtual.current.search
      const destino = registro?.id != null ? caminhoEdicao(chave, registro.id) : caminhoNovo(chave, registro ?? {})
      navigate(destino, { state: { voltar } })
    },
    [navigate]
  )

  const alternarAlertaLido = useCallback((id) => {
    setAlertasLidos((atual) => {
      const proximo = atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]
      try {
        localStorage.setItem(CHAVE_LIDOS, JSON.stringify(proximo))
      } catch {
        // sem armazenamento: o "lido" vale só nesta sessão da página
      }
      return proximo
    })
  }, [])

  const valor = useMemo(
    () => ({
      openForm,
      showToast,
      openAlertas: () => setAlertasAberto(true),
      alertasLidos,
      alternarAlertaLido,
    }),
    [openForm, showToast, alertasLidos, alternarAlertaLido]
  )

  return (
    <UiContext.Provider value={valor}>
      {children}

      {alertasAberto && <AlertasModal aoFechar={() => setAlertasAberto(false)} />}

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-sm font-medium text-white"
        >
          {toastMsg}
        </div>
      )}
    </UiContext.Provider>
  )
}

export function useUi() {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi deve ser usado dentro de <UiProvider>')
  return ctx
}
