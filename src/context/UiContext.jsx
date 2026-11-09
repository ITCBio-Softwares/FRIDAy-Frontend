import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AlertasModal from '../components/AlertasModal'
import { caminhoEdicao, caminhoNovo } from '../forms/rotas'
import { UiContext } from './useUi'

// Estado de interface compartilhado: modal de alertas (o sino), toast e o atalho para abrir as telas de formulário.
export function UiProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [alertasAberto, setAlertasAberto] = useState(false)
  const [revisao, setRevisao] = useState(0) // a cada clique no sino com não lidas, recomeça a fila no centro da tela
  const [toastMsg, setToastMsg] = useState(null)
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
  //   openForm('deducao', registro, { lembrarPagamento: true }) -> edita já com esses campos trocados (ainda não salvos)
  // A tela de origem vai em `state.voltar`, para o formulário devolver a pessoa para lá ao terminar.
  const localAtual = useRef(location)
  useEffect(() => {
    localAtual.current = location // o callback abaixo fica estável e ainda vê a tela atual
  }, [location])
  const openForm = useCallback(
    (chave, registro = null, preencher = null) => {
      const voltar = localAtual.current.pathname + localAtual.current.search
      const destino = registro?.id != null ? caminhoEdicao(chave, registro.id) : caminhoNovo(chave, registro ?? {})
      navigate(destino, { state: { voltar, ...(preencher ? { preencher } : {}) } })
    },
    [navigate]
  )

  const valor = useMemo(
    () => ({
      openForm,
      showToast,
      openAlertas: () => setAlertasAberto(true),
      revisao,
      // Leva a pessoa à página inicial, com a pilha de alertas (as não lidas) na tela.
      reverNaoLidas: () => {
        navigate('/dashboard')
        setRevisao((n) => n + 1)
      },
    }),
    [openForm, showToast, revisao, navigate]
  )

  return (
    <UiContext.Provider value={valor}>
      {children}

      {alertasAberto && <AlertasModal aoFechar={() => setAlertasAberto(false)} />}

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-app-bg"
        >
          {toastMsg}
        </div>
      )}
    </UiContext.Provider>
  )
}
