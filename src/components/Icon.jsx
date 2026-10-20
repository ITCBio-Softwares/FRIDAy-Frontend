import adicionar from '../assets/icons/adicionar.png'
import contas from '../assets/icons/contas.png'
import dashboard from '../assets/icons/dashboard.png'
import editar from '../assets/icons/editar.png'
import etapa from '../assets/icons/etapa.png'
import exportar from '../assets/icons/exportar.png'
import filtro from '../assets/icons/filtro.png'
import financiadores from '../assets/icons/financiadores.png'
import meta from '../assets/icons/meta.png'
import novo from '../assets/icons/novo.png'
import prioridade from '../assets/icons/prioridade.png'
import produtos from '../assets/icons/produtos.png'
import projetos from '../assets/icons/projetos.png'
import status from '../assets/icons/status.png'
import usuarios from '../assets/icons/usuarios.png'

// Ícones de `src/assets/icons`, com o nome do arquivo de origem: PNG com traço preto e transparência, que
// servem também de máscara para o IconeColorido. Os demais (menu, home, sino, cronograma...) continuam em
// `public/<nome>.svg`.
const PNG = {
  adicionar,
  contas,
  dashboard,
  download: exportar, // o botão de exportar usuários usa o nome "download"
  editar,
  etapa,
  exportar,
  filtro,
  financiadores,
  meta,
  novo,
  prioridade,
  produto: produtos, // atalho "novo produto" do Cronograma usa o mesmo ícone do módulo Produtos
  produtos,
  projetos,
  status,
  usuarios,
}

export default function Icon({ name, size = 18, className = '' }) {
  // A classe `icone-escuro` deixa o traço preto legível no tema escuro (ver index.css).
  return <img src={PNG[name] ?? `/${name}.svg`} alt="" width={size} height={size} className={`icone-escuro ${className}`.trim()} />
}

// Só os nomes de `PNG` servem de máscara pro IconeColorido; os de public/*.svg (cronograma, menu...) não.
export const temMascara = (name) => Boolean(PNG[name])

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
