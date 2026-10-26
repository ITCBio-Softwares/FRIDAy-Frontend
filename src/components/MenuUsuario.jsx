import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import PerfilModal from './PerfilModal'

// Ícone do usuário na Topbar, perto do sino de alertas: abre um pop-up com "Editar informações", "Configurações" (tema e validade do token) e "Sair" —
// mesmo padrão de abrir/fechar (clique fora ou Esc) do FiltroDeProjetos.jsx do Dashboard.
export default function MenuUsuario() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)
  const [perfilAberto, setPerfilAberto] = useState(false)
  const raiz = useRef(null)

  useEffect(() => {
    if (!aberto) return
    const aoClicarFora = (e) => !raiz.current?.contains(e.target) && setAberto(false)
    const aoTeclar = (e) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('mousedown', aoClicarFora)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('mousedown', aoClicarFora)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto])

  const irParaConfiguracoes = () => {
    setAberto(false)
    navigate('/configuracoes')
  }

  const irParaLogin = () => {
    setAberto(false)
    navigate('/login')
  }

  const sair = () => {
    setAberto(false)
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-haspopup="true"
        aria-expanded={aberto}
        title={usuario?.nome ?? 'Usuário'}
        aria-label="Menu do usuário"
        className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      </button>

      {aberto && (
        <div
          role="group"
          aria-label="Menu do usuário"
          className="absolute right-0 top-full z-20 mt-1 w-56 overflow-hidden rounded-md border border-[var(--color-border)] bg-white py-1 shadow-lg"
        >
          {usuario && (
            <div
              className="truncate border-b border-[var(--color-border-faint)] px-3 py-2 text-xs text-[var(--color-muted-3)]"
              title={usuario.email}
            >
              {usuario.nome}
              <br />
              {usuario.email}
            </div>
          )}
          {usuario ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setAberto(false)
                  setPerfilAberto(true)
                }}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-app-bg)]"
              >
                Editar informações
              </button>
              <button
                type="button"
                onClick={irParaConfiguracoes}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-app-bg)]"
              >
                Configurações
              </button>
              <button
                type="button"
                onClick={sair}
                className="block w-full px-3 py-2 text-left text-sm text-[var(--color-critical)] hover:bg-[var(--color-app-bg)]"
              >
                Sair
              </button>
            </>
          ) : (
            // Sem sessão (abriu o sistema direto pela URL): não há quem editar nem sair; dá para ajustar o tema e entrar.
            <>
              <button
                type="button"
                onClick={irParaConfiguracoes}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-app-bg)]"
              >
                Configurações
              </button>
              <button
                type="button"
                onClick={irParaLogin}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-app-bg)]"
              >
                Entrar
              </button>
            </>
          )}
        </div>
      )}

      {perfilAberto && usuario && <PerfilModal aoFechar={() => setPerfilAberto(false)} />}
    </div>
  )
}
