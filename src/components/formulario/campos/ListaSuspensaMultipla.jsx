import { useEffect, useRef, useState } from 'react'
import { CLASSE_INPUT } from './estilos'

// Escolha de vários valores numa lista suspensa: fica fechada mostrando os valores atuais (o padrão do
// formulário ou o do registro) e abre as opções, com caixas de marcar, ao clicar. Esc ou clique fora fecham.
export function ListaSuspensaMultipla({ props, campo, valor, opcoes, aoMudar }) {
  const [aberta, setAberta] = useState(false)
  const raiz = useRef(null)

  useEffect(() => {
    if (!aberta) return
    const aoClicar = (e) => !raiz.current?.contains(e.target) && setAberta(false)
    const aoTeclar = (e) => e.key === 'Escape' && setAberta(false)
    document.addEventListener('mousedown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('mousedown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberta])

  const rotulos = opcoes.lista.filter((o) => valor.includes(o.valor)).map((o) => o.rotulo)
  const alternar = (v) => aoMudar(valor.includes(v) ? valor.filter((x) => x !== v) : [...valor, v])

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        id={props.id}
        disabled={props.disabled}
        aria-invalid={props['aria-invalid']}
        aria-describedby={props['aria-describedby']}
        aria-haspopup="true"
        aria-expanded={aberta}
        onClick={() => setAberta((a) => !a)}
        className={`${CLASSE_INPUT} flex items-center justify-between gap-2 bg-white text-left`}
      >
        <span className={`min-w-0 flex-1 truncate ${rotulos.length === 0 ? 'text-muted-4' : ''}`}>
          {rotulos.length > 0 ? rotulos.join(', ') : (opcoes.mensagemVazia ?? 'Selecione…')}
        </span>
        <span aria-hidden="true" className="text-muted-3">
          {aberta ? '▴' : '▾'}
        </span>
      </button>
      {aberta && (
        <div
          role="group"
          aria-label={campo.rotulo}
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-md border border-border bg-white py-1 shadow-lg"
        >
          {opcoes.lista.map((o) => (
            <label key={o.valor} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-app-bg">
              <input
                type="checkbox"
                checked={valor.includes(o.valor)}
                onChange={() => alternar(o.valor)}
                className="h-4 w-4 accent-accent"
              />
              {o.rotulo}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
