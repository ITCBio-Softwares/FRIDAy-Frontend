import { ICONES } from './icones'

// Nome desconhecido não desenha nada (em vez de um ícone quebrado); em desenvolvimento avisa, para o erro de
// digitação aparecer.
export default function Icon({ name, size = 18, className = '' }) {
  const url = ICONES[name]
  if (!url) {
    if (import.meta.env.DEV) console.warn(`Ícone desconhecido: "${name}" (src/components/icones.js)`)
    return null
  }
  // A classe `icone-escuro` deixa o traço preto legível no tema escuro (ver index.css).
  return <img src={url} alt="" width={size} height={size} className={`icone-escuro ${className}`.trim()} />
}

// O mesmo ícone pintado de outra cor (ex.: usuário ativo em verde, inativo em vermelho): o PNG serve de
// máscara (só os PNG de `icones.js` têm máscara, ver `temMascara`) e a cor vem do fundo. É decorativo (aria-hidden); o nome acessível fica no botão que o contém.
export function IconeColorido({ name, cor, size = 18, className = '' }) {
  const url = `url(${ICONES[name]})`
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
