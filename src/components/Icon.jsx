import { PNG } from './iconesPng'

export default function Icon({ name, size = 18, className = '' }) {
  return <img src={PNG[name] ?? `/${name}.svg`} alt="" width={size} height={size} className={className} />
}

// O mesmo ícone pintado de outra cor (ex.: usuário ativo em verde, inativo em vermelho): o PNG serve de
// máscara e a cor vem do fundo. É decorativo (aria-hidden); o nome acessível fica no botão que o contém.
export function IconeColorido({ name, cor, size = 18, className = '' }) {
  const url = `url(${PNG[name]})`
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: cor,
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
      }}
    />
  )
}
