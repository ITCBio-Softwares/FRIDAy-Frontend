const CLASSE_INPUT =
  'w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] disabled:bg-[var(--color-app-bg)] disabled:text-[var(--color-muted-3)] aria-[invalid=true]:border-[var(--color-critical)]'

const TIPO_DO_INPUT = { texto: 'text', email: 'email', url: 'url', senha: 'password', float: 'number', inteiro: 'number', data: 'date', mes: 'month' }
const AUTOCOMPLETE = { email: 'email', senha: 'new-password' }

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
    controle = (
      <select
        {...props}
        multiple
        size={3}
        value={valor ?? []}
        onChange={(e) => aoMudar(Array.from(e.target.selectedOptions).map((o) => o.value))}
        className={`${CLASSE_INPUT} bg-white`}
      >
        {opcoes.lista.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    )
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
