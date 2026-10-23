import { useEffect, useRef } from 'react'

const SELETOR_FOCAVEL = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

// Ao abrir: manda o foco pro modal. Enquanto aberto: prende o Tab dentro dele
// (não deixa vazar pro conteúdo por trás). Ao fechar: devolve o foco pra quem
// tinha antes de abrir. Usado pelos modais do app (AlertasModal, DetalheRubrica,
// Dialogos, NotificacoesAoEntrar, GerenciarLimiaresModal, ModalEncerrarEtapa).
export function useModalAcessivel(aberto) {
  const containerRef = useRef(null)
  const elementoAnterior = useRef(null)

  useEffect(() => {
    if (!aberto) return

    elementoAnterior.current = document.activeElement
    containerRef.current?.querySelector(SELETOR_FOCAVEL)?.focus()

    const aoTeclar = (e) => {
      if (e.key !== 'Tab' || !containerRef.current) return
      const focaveis = containerRef.current.querySelectorAll(SELETOR_FOCAVEL)
      if (focaveis.length === 0) return

      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]

      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primeiro.focus()
      }
    }

    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      elementoAnterior.current?.focus?.()
    }
  }, [aberto])

  return containerRef
}
