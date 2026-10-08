import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'

// Ícone de filtro que abre um pop-up com um checkbox por projeto (mesmo padrão de abrir/fechar — clique
// fora ou Esc — da lista suspensa de múltipla escolha em CampoFormulario.jsx). O número de projetos
// escondidos vira um emblema no ícone, pra dar pra ver de longe que o filtro está ativo. Cada gráfico do
// Dashboard que usa isto guarda seu próprio estado de "desmarcados" — não é compartilhado entre gráficos.
export default function FiltroDeProjetos({ projetos, desmarcados, aoAlternar, aoMarcarTodos }) {
  const [aberto, setAberto] = useState(false)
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

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-haspopup="true"
        aria-expanded={aberto}
        title="Filtrar projetos"
        aria-label="Filtrar projetos"
        className="relative flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
      >
        <Icon name="filtro" size={16} />
        {desmarcados.size > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-bold text-white"
          >
            {desmarcados.size}
          </span>
        )}
      </button>
      {aberto && (
        <div
          role="group"
          aria-label="Projetos no gráfico"
          className="absolute right-0 top-full z-20 mt-1 max-h-72 w-56 overflow-y-auto rounded-md border border-[var(--color-border)] bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            onClick={aoMarcarTodos}
            disabled={desmarcados.size === 0}
            className="block w-full px-3 py-2 text-left text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)] disabled:text-[var(--color-muted-4)]"
          >
            Marcar todos
          </button>
          <div className="my-1 border-t border-[var(--color-border-faint)]" />
          {projetos.map((p) => (
            <label key={p} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--color-app-bg)]">
              <input
                type="checkbox"
                checked={!desmarcados.has(p)}
                onChange={() => aoAlternar(p)}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              {p}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
