import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ErrorBoundary from '../../components/ErrorBoundary'
import Icon from '../../components/Icon'
import { ICONES, temMascara } from '../../components/icones'
import Sidebar from '../../components/Sidebar'
import Topbar from '../../components/Topbar'
import { renderizarNaRota } from '../suporte/utilitarios'

describe('Topbar', () => {
  it('o sino de alertas não mostra número de pendentes', async () => {
    renderizarNaRota([<Route key="t" path="/" element={<Topbar />} />], '/')
    // o nome acessível é só "Alertas" (antes trazia ", N pendentes"), e não há selo numérico ao lado
    const sino = screen.getByRole('button', { name: 'Alertas' })
    expect(sino).toHaveTextContent('')
    await new Promise((r) => setTimeout(r, 50)) // dá tempo de qualquer consulta antiga terminar
    expect(screen.getByRole('button', { name: 'Alertas' })).toBeInTheDocument()
  })
})

describe('Topbar: configurações', () => {
  it('o botão de configurações (tema e token) leva para /configuracoes', async () => {
    const { usuario } = renderizarNaRota(
      [<Route key="t" path="/" element={<Topbar />} />, <Route key="c" path="/configuracoes" element={<div>Tela de configurações</div>} />],
      '/'
    )
    await usuario.click(screen.getByRole('button', { name: 'Configurações' }))
    expect(await screen.findByText('Tela de configurações')).toBeInTheDocument()
  })
})

describe('Sidebar', () => {
  const rotas = [<Route key="s" path="*" element={<Sidebar />} />]
  const LINKS = [
    'Dashboard Executivo',
    'Usuários e Auditoria',
    'Financiadores',
    'Contas',
    'Listagem de Projetos',
    'Consulta Financeira',
    'Responsáveis',
  ]

  it('mostra todos os links do menu com o nome acessível certo', () => {
    renderizarNaRota(rotas, '/qualquer-lugar')
    for (const nome of LINKS) expect(screen.getByRole('link', { name: nome }), nome).toBeInTheDocument()
  })

  it('não mostra o Cronograma Gantt enquanto o recurso está desligado', () => {
    renderizarNaRota(rotas, '/qualquer-lugar')
    expect(screen.queryByRole('link', { name: 'Cronograma Gantt' })).not.toBeInTheDocument()
  })

  it('marca o item da tela atual (aria-current) e o tira da lista de links', () => {
    renderizarNaRota(rotas, '/contas')
    expect(screen.getByLabelText('Contas')).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: 'Contas' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Financiadores' })).not.toHaveAttribute('aria-current')
  })

  it('o botão de menu recolhe e expande: o texto dos links e o logo mudam, os links continuam acessíveis', async () => {
    const { usuario } = renderizarNaRota(rotas, '/qualquer-lugar')
    const botao = screen.getByRole('button', { name: 'Recolher menu' })
    expect(botao).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Dashboard Executivo')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'FRIDAy' })).not.toHaveAttribute('width')

    await usuario.click(botao)
    expect(screen.getByRole('button', { name: 'Expandir menu' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Dashboard Executivo')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard Executivo' })).toBeInTheDocument() // o nome acessível não depende do texto
    expect(screen.getByRole('img', { name: 'FRIDAy' })).toHaveAttribute('width', '34') // só a marca, sem o nome

    await usuario.click(screen.getByRole('button', { name: 'Expandir menu' }))
    expect(screen.getByText('Dashboard Executivo')).toBeInTheDocument()
  })
})

describe('ErrorBoundary', () => {
  const Quebrado = () => {
    throw new Error('falha de teste')
  }

  it('mostra a mensagem de erro no lugar de derrubar a árvore', () => {
    const silenciar = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(
        <ErrorBoundary>
          <Quebrado />
        </ErrorBoundary>
      )
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument()
      expect(screen.getByText('Ocorreu um erro inesperado ao exibir esta tela.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Recarregar' })).toBeInTheDocument()
    } finally {
      silenciar.mockRestore()
    }
  })

  it('com um filho normal, só renderiza o filho', () => {
    render(
      <ErrorBoundary>
        <p>conteúdo normal</p>
      </ErrorBoundary>
    )
    expect(screen.getByText('conteúdo normal')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Ícones', () => {
  it('todo nome usado no código existe em ICONES', () => {
    const usados = [
      'dashboard',
      'usuarios',
      'financiadores',
      'contas',
      'projetos',
      'filtro',
      'cronograma',
      'menu',
      'sino',
      'novo',
      'adicionar',
      'download',
      'editar',
      'produto',
      'limiar',
      'meta',
      'etapa',
      'exportar',
    ]
    for (const nome of usados) expect(ICONES[nome], nome).toBeTruthy()
  })

  it('um nome desconhecido não desenha nada (e avisa em desenvolvimento)', () => {
    const avisar = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const { container } = render(<Icon name="nao-existe" />)
      expect(container.querySelector('img')).toBeNull()
      expect(avisar).toHaveBeenCalledWith(expect.stringContaining('nao-existe'))
    } finally {
      avisar.mockRestore()
    }
  })

  it('só os PNG servem de máscara para o IconeColorido', () => {
    expect(temMascara('cronograma')).toBe(false)
    expect(temMascara('editar')).toBe(true)
  })
})
