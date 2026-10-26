import { useState } from 'react'
import Icon from '../../Icon'
import { CLASSE_INPUT } from './estilos'

// Campo de senha com o botão de olho no canto direito, que mostra ou esconde o que foi digitado. Recebe as
// mesmas props de um <input> (id, value, onChange, autoComplete, aria-*...); o tipo é controlado aqui dentro.
export default function InputSenha({ className = CLASSE_INPUT, disabled, ...props }) {
  const [visivel, setVisivel] = useState(false)
  return (
    <div className="relative">
      <input {...props} disabled={disabled} type={visivel ? 'text' : 'password'} className={`${className} pr-10`} />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        disabled={disabled}
        aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
        aria-pressed={visivel}
        title={visivel ? 'Ocultar senha' : 'Mostrar senha'}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md opacity-60 hover:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-30"
      >
        <Icon name={visivel ? 'olhoRiscado' : 'olho'} size={18} />
      </button>
    </div>
  )
}
