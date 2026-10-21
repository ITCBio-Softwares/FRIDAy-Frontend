import { useState } from 'react'
import { usePreferencias } from '../context/usePreferencias'
import { useUi } from '../context/useUi'
import { HORAS_TOKEN_MAX, HORAS_TOKEN_MIN, TEMAS, validarHorasToken } from '../data/preferencias'
import { CLASSE_INPUT } from '../components/CampoFormulario'

const CARTAO = 'mb-5 rounded-xl border border-[var(--color-border)] bg-white p-5'
const BOTAO_PRIMARIO =
  'rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50'

function Aparencia() {
  const { tema, definirTema } = usePreferencias()
  return (
    <section aria-labelledby="titulo-aparencia" className={CARTAO}>
      <h3 id="titulo-aparencia" className="mb-1 text-lg font-semibold">Aparência</h3>
      <p className="mb-3 text-sm text-[var(--color-muted-3)]">Tema de cores do sistema. A escolha fica salva neste navegador.</p>
      <div role="radiogroup" aria-label="Tema do sistema" className="flex gap-2">
        {TEMAS.map((t) => (
          <button
            key={t.valor}
            type="button"
            role="radio"
            aria-checked={tema === t.valor}
            onClick={() => definirTema(t.valor)}
            className={`rounded-md border px-5 py-2 text-sm font-medium ${
              tema === t.valor
                ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                : 'border-[var(--color-border)] hover:bg-[var(--color-app-bg)]'
            }`}
          >
            {t.rotulo}
          </button>
        ))}
      </div>
    </section>
  )
}

function SessaoToken() {
  const { horasToken, definirHorasToken } = usePreferencias()
  const ui = useUi()
  const [texto, setTexto] = useState(String(horasToken))
  const [erro, setErro] = useState(null)

  const salvar = (e) => {
    e.preventDefault()
    const problema = validarHorasToken(texto)
    setErro(problema)
    if (problema) return
    definirHorasToken(Number(texto))
    ui.showToast('Validade do token salva')
  }

  return (
    <section aria-labelledby="titulo-sessao" className={CARTAO}>
      <h3 id="titulo-sessao" className="mb-1 text-lg font-semibold">Sessão</h3>
      <p className="mb-3 text-sm text-[var(--color-muted-3)]">
        Por quantas horas o token JWT de acesso fica válido. O sistema ainda não tem login; o valor fica guardado e
        será usado quando a autenticação for ativada.
      </p>
      <form onSubmit={salvar} noValidate className="flex flex-wrap items-start gap-3">
        <div>
          <label htmlFor="horas-token" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">Validade do token (horas)</label>
          <input
            id="horas-token"
            type="number"
            inputMode="numeric"
            min={HORAS_TOKEN_MIN}
            max={HORAS_TOKEN_MAX}
            step="1"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-invalid={!!erro}
            aria-describedby={erro ? 'horas-token-erro' : undefined}
            className={`${CLASSE_INPUT} !w-40`}
          />
          {erro && (
            <p id="horas-token-erro" className="mt-1 text-xs text-[var(--color-critical)]">{erro}</p>
          )}
        </div>
        <button type="submit" className={`${BOTAO_PRIMARIO} mt-[26px]`}>Salvar</button>
      </form>
    </section>
  )
}

export default function Configuracoes() {
  return (
    <div className="mx-auto max-w-[1100px]">
      <h2 className="mb-4 font-serif text-[26px] font-semibold">Configurações</h2>
      <Aparencia />
      <SessaoToken />
    </div>
  )
}
