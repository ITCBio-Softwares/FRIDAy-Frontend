import { CLASSE_INPUT } from './campos/estilos'
import { InputNumerico } from './campos/InputNumerico'
import InputSenha from './campos/InputSenha'
import { ItensDeducao } from './campos/ItensDeducao'
import { EtapasFinanceiroProjeto } from './campos/EtapasFinanceiroProjeto'
import { ListaLimiares } from './campos/ListaLimiares'
import { DivisaoDasEtapas } from './campos/DivisaoDasEtapas'
import { ListaResponsaveis } from './campos/ListaResponsaveis'
import { SelecaoResponsavel } from './campos/SelecaoResponsavel'
import { ListaSuspensaMultipla } from './campos/ListaSuspensaMultipla'

const TIPO_DO_INPUT = { texto: 'text', email: 'email', url: 'url', data: 'date', mes: 'month' }
const AUTOCOMPLETE = { email: 'email', senha: 'new-password' }

// Um campo de formulário dirigido por uma entrada de FORM_SPECS (src/forms/formSpecs.js).
// `opcoes` = { lista: [{ valor, rotulo }], mensagemVazia } para selects.
// `contexto` = { dados, listas }: os campos que dependem de outros (a divisão da rubrica usa o valor total e as etapas) o recebem.
export default function CampoFormulario({ campo, valor, erro, desabilitado, opcoes, aoMudar, contexto }) {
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
  } else if (campo.tipo === 'elementoRelacionado') {
    controle = (
      <select {...props} value={valor ?? ''} onChange={texto} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{opcoes.mensagemVazia ?? 'Nenhum (opcional)'}</option>
        {opcoes.grupos.map((g) => (
          <optgroup key={g.rotulo} label={g.rotulo}>
            {g.opcoes.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.rotulo}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    )
  } else if (campo.tipo === 'corLimiar') {
    controle = (
      <div role="radiogroup" aria-label={campo.rotulo} className="flex flex-wrap gap-2.5">
        {opcoes.lista.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={valor === o.valor}
            aria-label={o.rotulo}
            title={o.rotulo}
            disabled={props.disabled}
            onClick={() => aoMudar(o.valor)}
            className="flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-50"
            style={{ background: o.valor, outline: valor === o.valor ? '2px solid var(--color-ink)' : 'none', outlineOffset: '2px' }}
          />
        ))}
      </div>
    )
  } else if (campo.tipo === 'responsavel') {
    controle = <SelecaoResponsavel props={props} valor={valor} opcoes={opcoes} aoMudar={aoMudar} />
  } else if (campo.tipo === 'listaResponsaveis') {
    controle = <ListaResponsaveis campo={campo} valor={valor} desabilitado={desabilitado} opcoes={opcoes} aoMudar={aoMudar} />
  } else if (campo.tipo === 'limiares') {
    controle = <ListaLimiares campo={campo} valor={valor} desabilitado={desabilitado} aoMudar={aoMudar} />
  } else if (campo.tipo === 'divisaoEtapas') {
    return <DivisaoDasEtapas campo={campo} valor={valor} erro={erro} desabilitado={desabilitado} aoMudar={aoMudar} contexto={contexto} />
  } else if (campo.tipo === 'itensDeducao') {
    controle = <ItensDeducao campo={campo} valor={valor} desabilitado={desabilitado} aoMudar={aoMudar} />
  } else if (campo.tipo === 'etapasFinanceiroProjeto') {
    controle = <EtapasFinanceiroProjeto campo={campo} valor={valor} desabilitado={desabilitado} opcoes={opcoes} aoMudar={aoMudar} />
  } else if (campo.tipo === 'booleano') {
    controle = (
      <label className="flex items-center gap-2 text-sm text-muted-1">
        <input {...props} type="checkbox" checked={!!valor} onChange={(e) => aoMudar(e.target.checked)} className="h-4 w-4 accent-accent" />
        {campo.rotulo}
      </label>
    )
  } else if (campo.tipo === 'float' || campo.tipo === 'inteiro') {
    controle = (
      <InputNumerico {...props} aceitaDecimal={campo.tipo === 'float'} valor={valor ?? ''} aoMudar={aoMudar} className={CLASSE_INPUT} />
    )
  } else if (campo.tipo === 'senha') {
    controle = <InputSenha {...props} autoComplete={AUTOCOMPLETE.senha} value={valor ?? ''} onChange={texto} />
  } else {
    controle = (
      <input
        {...props}
        type={TIPO_DO_INPUT[campo.tipo] ?? 'text'}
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
      {campo.tipo !== 'booleano' &&
        campo.tipo !== 'listaResponsaveis' &&
        campo.tipo !== 'limiares' &&
        campo.tipo !== 'itensDeducao' &&
        campo.tipo !== 'etapasFinanceiroProjeto' && (
          <label htmlFor={id} className="mb-1.5 block text-sm text-muted-1">
            {campo.rotulo}
            {campo.obrigatorio && (
              <span aria-hidden="true" className="text-critical">
                {' '}
                *
              </span>
            )}
          </label>
        )}
      {controle}
      {erro && (
        <p id={`${id}-erro`} className="mt-1 text-xs text-critical">
          {erro}
        </p>
      )}
    </div>
  )
}
