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
import olho from '../assets/icons/olho.png'
import olhoRiscado from '../assets/icons/olho-riscado.png'
import prioridade from '../assets/icons/prioridade.png'
import produtos from '../assets/icons/produtos.png'
import projetos from '../assets/icons/projetos.png'
import responsaveis from '../assets/icons/responsaveis.png'
import status from '../assets/icons/status.png'
import usuarios from '../assets/icons/usuarios.png'

import cronograma from '../assets/icons/cronograma.svg'
import historico from '../assets/icons/historico.svg'
import limiar from '../assets/icons/limiar.svg'
import lua from '../assets/icons/lua.svg'
import menu from '../assets/icons/menu.svg'
import sino from '../assets/icons/sino.svg'
import sol from '../assets/icons/sol.svg'
import usuario from '../assets/icons/usuario.svg'

// Todos os ícones ficam em `src/assets/icons`, com o nome do arquivo de origem, e são importados aqui: o build os
// confere e versiona (nada de buscar `/nome.svg` por texto em `public/`). Os PNG têm traço preto e transparência,
// por isso servem também de máscara para o IconeColorido; os SVG (cronograma, menu, sino...) não.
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
  olho,
  olhoRiscado,
  prioridade,
  produto: produtos, // atalho "novo produto" do Cronograma usa o mesmo ícone do módulo Produtos
  produtos,
  projetos,
  responsaveis,
  status,
  usuarios,
}

const SVG = { cronograma, historico, limiar, lua, menu, sino, sol, usuario }

// Nome → URL de todos os ícones.
export const ICONES = { ...PNG, ...SVG }

// Nomes que servem de máscara para o IconeColorido: só os PNG.
const MASCARAS = new Set(Object.keys(PNG))

export const temMascara = (name) => MASCARAS.has(name)
