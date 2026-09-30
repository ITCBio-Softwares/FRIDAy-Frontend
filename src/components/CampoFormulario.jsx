import { useEffect, useRef, useState } from 'react'

const CLASSE_INPUT =
  'w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] disabled:bg-[var(--color-app-bg)] disabled:text-[var(--color-muted-3)] aria-[invalid=true]:border-[var(--color-critical)]'

const TIPO_DO_INPUT = { texto: 'text', email: 'email', url: 'url', senha: 'password', float: 'number', inteiro: 'number', data: 'date', mes: 'month' }
const AUTOCOMPLETE = { email: 'email', senha: 'new-password' }

// Escolha de vários valores numa lista suspensa: fica fechada mostrando os valores atuais (o padrão do
// formulário ou o do registro) e abre as opções, com caixas de marcar, ao clicar. Esc ou clique fora fecham.
function ListaSuspensaMultipla({ props, campo, valor, opcoes, aoMudar }) {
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
        <span className={`min-w-0 flex-1 truncate ${rotulos.length === 0 ? 'text-[var(--color-muted-4)]' : ''}`}>
          {rotulos.length > 0 ? rotulos.join(', ') : (opcoes.mensagemVazia ?? 'Selecione…')}
        </span>
        <span aria-hidden="true" className="text-[var(--color-muted-3)]">{aberta ? '▴' : '▾'}</span>
      </button>
      {aberta && (
        <div
          role="group"
          aria-label={campo.rotulo}
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-md border border-[var(--color-border)] bg-white py-1 shadow-lg"
        >
          {opcoes.lista.map((o) => (
            <label key={o.valor} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--color-app-bg)]">
              <input
                type="checkbox"
                checked={valor.includes(o.valor)}
                onChange={() => alternar(o.valor)}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              {o.rotulo}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

// Um campo de formulário dirigido por uma entrada de FORM_SPECS (src/forms/formSpecs.js).
// `opcoes` = { lista: [{ valor, rotulo }], mensagemVazia } para selects.
export default function CampoFormulario({ campo, valor, erro, desabilitado, opcoes, aoMudar }) {
  const id = `campo-${campo.chave}`
  const props = {
    id,
    disabled: desabilitado,
    'aria-invalid': !!erro,
    'aria-describedby': erro ? `${id}-erro` : undefined,
    'aria-required': campo.obrigatorio === true || undefined,
  }
  const texto = (e) => aoMudar(e.target.value)

  let controle
  if (campo.tipo === 'area') {
    controle = <textarea {...props} rows={3} value={valor ?? ''} onChange={texto} className={`${CLASSE_INPUT} resize-y`} />
  } else if (campo.tipo === 'select') {
    controle = (
      <select {...props} value={valor ?? ''} onChange={texto} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{opcoes.mensagemVazia ?? 'Selecione…'}</option>
        {opcoes.lista.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    )
  } else if (campo.tipo === 'multiSelect') {
    controle = <ListaSuspensaMultipla props={props} campo={campo} valor={valor ?? []} opcoes={opcoes} aoMudar={aoMudar} />
  } else if (campo.tipo === 'booleano') {
    controle = (
      <label className="flex items-center gap-2 text-sm text-[var(--color-muted-1)]">
        <input
          {...props}
          type="checkbox"
          checked={!!valor}
          onChange={(e) => aoMudar(e.target.checked)}
          className="h-4 w-4 accent-[var(--color-accent)]"
        />
        {campo.rotulo}
      </label>
    )
  } else {
    controle = (
      <input
        {...props}
        type={TIPO_DO_INPUT[campo.tipo] ?? 'text'}
        step={campo.tipo === 'float' ? '0.01' : campo.tipo === 'inteiro' ? '1' : undefined}
        min={campo.tipo === 'float' || campo.tipo === 'inteiro' ? (campo.min ?? 0) : undefined}
        max={campo.max}
        maxLength={campo.maxLen}
        autoComplete={AUTOCOMPLETE[campo.tipo] ?? 'off'}
        value={valor ?? ''}
        onChange={texto}
        className={CLASSE_INPUT}
      />
    )
  }

  return (
    <div>
      {campo.tipo !== 'booleano' && (
        <label htmlFor={id} className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
          {campo.rotulo}
          {campo.obrigatorio && <span aria-hidden="true" className="text-[var(--color-critical)]"> *</span>}
        </label>
      )}
      {controle}
      {erro && (
        <p id={`${id}-erro`} className="mt-1 text-xs text-[var(--color-critical)]">
          {erro}
        </p>
      )}
    </div>
  )
}
