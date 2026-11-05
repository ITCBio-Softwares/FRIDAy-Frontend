import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { Carregando } from '../../components/Estados'
import Financiadores from '../../pages/Financiadores'
import { renderizarNaRota } from '../suporte/utilitarios'

// O "Carregando…" virou um esqueleto (blocos cinza com a forma da tela); o texto fica só para leitor de tela.
describe('Carregando (esqueletos)', () => {
  it.each(['cartoes', 'lista', 'formulario', 'bloco'])(
    'forma "%s": um status com o texto para leitor de tela e blocos escondidos dele',
    (forma) => {
      const { container } = render(<Carregando texto="Carregando coisas…" forma={forma} />)
      const status = screen.getByRole('status')
      expect(status).toHaveTextContent('Carregando coisas…')
      expect(screen.getByText('Carregando coisas…')).toHaveClass('sr-only')
      expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0)
    }
  )

  it('forma desconhecida cai no esqueleto de bloco, e a animação só vale para quem não pediu menos movimento', () => {
    const { container } = render(<Carregando />)
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(container.querySelector('.motion-safe\\:animate-pulse')).not.toBeNull()
    const { container: outro } = render(<Carregando forma="nao-existe" />)
    expect(outro.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0)
  })

  it('a lista de financiadores mostra o esqueleto de cartões enquanto carrega e depois os cartões', async () => {
    renderizarNaRota([<Route key="f" path="/financiadores" element={<Financiadores />} />], '/financiadores')
    expect(screen.getByRole('status')).toHaveTextContent('Carregando financiadores…')
    expect(await screen.findAllByRole('article')).not.toHaveLength(0)
    expect(screen.queryByText('Carregando financiadores…')).not.toBeInTheDocument()
  })
})
