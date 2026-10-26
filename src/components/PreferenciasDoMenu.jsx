import { useState } from 'react'
import { usePreferencias } from '../context/usePreferencias'
import { useUi } from '../context/useUi'
import { TEMAS, validarHorasToken } from '../data/preferencias'
import Icon from './Icon'

// Preferências pessoais dentro do menu do usuário (MenuUsuario.jsx). Ficam só neste navegador (ver
// src/data/preferencias.js).

// Alterna entre os temas claro e escuro. O ícone mostra o tema atual: sol no claro, lua no escuro.
export function BotaoTema() {
  const { tema, definirTema } = usePreferencias()
  const escuro = tema === 'escuro'
  const rotulo = TEMAS.find((t) => t.valor === tema)?.rotulo ?? ''
  return (
    <div className="px-3 py-2">
      <button
        type="button"
        onClick={() => definirTema(escuro ? 'claro' : 'escuro')}
        title={`Mudar para o tema ${escuro ? 'claro' : 'escuro'}`}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-border bg-app-bg px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
      >
        <Icon name={escuro ? 'lua' : 'sol'} size={18} />
        Tema: {rotulo}
      </button>
    </div>
  )
}

// Horas de validade do token JWT. Grava ao sair do campo ou com Enter; valor inválido mostra o erro e não grava.
export function CampoHorasSessao() {
  const { horasToken, definirHorasToken } = usePreferencias()
  const ui = useUi()
  const [texto, setTexto] = useState(String(horasToken))
  const [erro, setErro] = useState(null)

  const gravar = () => {
    const problema = validarHorasToken(texto)
    setErro(problema)
    if (problema || Number(texto) === horasToken) return
    definirHorasToken(Number(texto))
    ui.showToast('Horas de sessão salvas')
  }

  return (
    <div className="px-3 py-2 text-sm">
      <label className="flex items-center justify-between gap-2">
        Horas de sessão:
        <input
          type="number"
          inputMode="numeric"
          step="1"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={gravar}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), gravar())}
          aria-invalid={!!erro}
          aria-describedby={erro ? 'horas-sessao-erro' : undefined}
          className="w-16 rounded-md border border-border px-2 py-1 text-right text-sm outline-none focus:border-accent aria-[invalid=true]:border-critical"
        />
      </label>
      {erro && (
        <p id="horas-sessao-erro" className="mt-1 text-xs text-critical">
          {erro}
        </p>
      )}
    </div>
  )
}
