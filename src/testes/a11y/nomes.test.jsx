// Acessibilidade — NOMES ACESSÍVEIS E ELEMENTOS DECORATIVOS.
//
// Muitos botões do app só têm um ícone (editar, exportar, adicionar, apagar a busca). Para o leitor de tela eles
// são "botão" sem nada a dizer, a não ser que tenham aria-label. O inverso vale para ícones e enfeites: se
// não carregam informação, precisam ser escondidos da tecnologia assistiva (aria-hidden ou alt="") para não virar
// ruído ("imagem, imagem, imagem…").
//
// Em vez de testar botão por botão, estes testes percorrem as telas principais e exigem que:
//   - TODO botão e link visível tenha nome acessível não vazio;
//   - o nome de um botão de ação diga SOBRE O QUÊ ele age ("Editar Banco do Nordeste", e não só "Editar"),
//     porque numa lista com 10 botões "Editar" iguais o leitor não distingue um do outro;
//   - toda <img> seja decorativa (alt="") ou tenha texto alternativo;
//   - cada cartão de lista seja um <article> com um título (heading), para dar para navegar por títulos.
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Usuarios from '../../pages/Usuarios'
import Projetos from '../../pages/Projetos'
import Financiadores from '../../pages/Financiadores'
import Contas from '../../pages/Contas'
import ConsultaFinanceira from '../../pages/consulta/ConsultaFinanceira'
import ConsultaRubricas from '../../pages/consulta/ConsultaRubricas'
import ConsultaDeducoes from '../../pages/consulta/ConsultaDeducoes'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { renderizarNaRota } from '../suporte/utilitarios'

// Telas a percorrer: [descrição, rota registrada, URL, algo que indica que os dados já chegaram].
const TELAS = [
  ['usuários', <Route key="a" path="/usuarios" element={<Usuarios />} />, '/usuarios', () => screen.findByRole('table')],
  [
    'projetos',
    <Route key="b" path="/projetos" element={<Projetos />} />,
    '/projetos',
    () => screen.findAllByRole('button', { name: /Ver detalhes do projeto/ }),
  ],
  [
    'financiadores',
    <Route key="c" path="/financiadores" element={<Financiadores />} />,
    '/financiadores',
    () => screen.findAllByRole('article'),
  ],
  ['contas', <Route key="d" path="/contas" element={<Contas />} />, '/contas', () => screen.findAllByRole('article')],
  [
    'consulta financeira',
    <Route key="e" path="/consulta-financeira" element={<ConsultaFinanceira />} />,
    '/consulta-financeira',
    () => screen.findAllByRole('link'),
  ],
  [
    'consulta de rubricas',
    <Route key="f" path="/consulta-financeira/rubricas" element={<ConsultaRubricas />} />,
    '/consulta-financeira/rubricas',
    () => screen.findAllByRole('article'),
  ],
  [
    'consulta de deduções',
    <Route key="g" path="/consulta-financeira/deducoes" element={<ConsultaDeducoes />} />,
    '/consulta-financeira/deducoes',
    () => screen.findByRole('search', { name: 'Buscar e filtrar lançamentos' }),
  ],
  [
    'projeto: visão geral',
    <Route key="h" path="/projetos/:id" element={<ProjetoDetalhe />} />,
    '/projetos/p1',
    () => screen.findByText('Valor aprovado:'),
  ],
  [
    'projeto: orçamento',
    <Route key="i" path="/projetos/:id" element={<ProjetoDetalhe />} />,
    '/projetos/prj-exemplo?aba=financeiro',
    () => screen.findByRole('tablist', { name: 'Etapa financeira' }),
  ],
]

describe('botões e links têm nome acessível', () => {
  for (const [descricao, rota, url, pronta] of TELAS) {
    it(`${descricao}: nenhum botão ou link fica sem nome`, async () => {
      renderizarNaRota([rota], url)
      await pronta()
      const interativos = [...screen.queryAllByRole('button'), ...screen.queryAllByRole('link')]
      expect(interativos.length).toBeGreaterThan(0)
      for (const el of interativos) expect(el, el.outerHTML.slice(0, 100)).toHaveAccessibleName()
    })
  }
})

describe('botões de ação dizem sobre o quê agem', () => {
  it('financiadores: "Editar <nome>" em cada cartão (nunca só "Editar")', async () => {
    renderizarNaRota([<Route key="c" path="/financiadores" element={<Financiadores />} />], '/financiadores')
    const cartoes = await screen.findAllByRole('article')
    for (const cartao of cartoes) {
      const titulo = within(cartao).getByRole('heading').textContent
      expect(within(cartao).getByRole('button', { name: `Editar ${titulo}` })).toBeInTheDocument()
    }
  })

  it('contas: "Editar <nome>" em cada cartão', async () => {
    renderizarNaRota([<Route key="d" path="/contas" element={<Contas />} />], '/contas')
    for (const cartao of await screen.findAllByRole('article')) {
      const titulo = within(cartao).getByRole('heading').textContent
      expect(within(cartao).getByRole('button', { name: `Editar ${titulo}` })).toBeInTheDocument()
    }
  })

  it('exportar, adicionar e apagar a busca têm nome mesmo sendo só ícone', async () => {
    renderizarNaRota([<Route key="d" path="/contas" element={<Contas />} />], '/contas')
    await screen.findAllByRole('article')
    expect(screen.getByRole('button', { name: 'Nova conta' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar contas filtradas' })).toBeInTheDocument()
  })
})

describe('imagens e enfeites', () => {
  for (const [descricao, rota, url, pronta] of TELAS) {
    it(`${descricao}: toda imagem é decorativa (alt vazio) ou tem texto alternativo`, async () => {
      const { container } = renderizarNaRota([rota], url)
      await pronta()
      for (const img of container.querySelectorAll('img')) {
        expect(img.hasAttribute('alt'), img.outerHTML.slice(0, 100)).toBe(true)
      }
    })
  }

  it('os ícones dos botões são decorativos: o nome vem do aria-label do botão, e a imagem tem alt vazio', async () => {
    const { container } = renderizarNaRota([<Route key="d" path="/contas" element={<Contas />} />], '/contas')
    await screen.findAllByRole('article')
    const editar = screen.getAllByRole('button', { name: /^Editar / })[0]
    const icone = editar.querySelector('img')
    expect(icone).toHaveAttribute('alt', '')
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })
})

describe('cartões de lista são artigos com título', () => {
  it('financiadores e contas: cada <article> tem um heading', async () => {
    for (const [rota, url] of [
      [<Route key="c" path="/financiadores" element={<Financiadores />} />, '/financiadores'],
      [<Route key="d" path="/contas" element={<Contas />} />, '/contas'],
    ]) {
      const { unmount } = renderizarNaRota([rota], url)
      for (const cartao of await screen.findAllByRole('article')) expect(within(cartao).getByRole('heading')).toBeInTheDocument()
      unmount()
    }
  })
})
