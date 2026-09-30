import meta from '../assets/icons/meta.png'
import etapa from '../assets/icons/etapa.png'
import produto from '../assets/icons/produtos.png'

// Ícones dos elementos do planejamento físico: maleta (meta), mão com chave (etapa) e prancheta (produto, o mesmo
// ícone do módulo Produtos no menu).
const ICONES = { meta, etapa, produto }

export default function IconeElemento({ tipo, size = 20, className = '' }) {
  const src = ICONES[tipo]
  if (!src) return null
  return <img src={src} alt="" width={size} height={size} className={`shrink-0 ${className}`} />
}
