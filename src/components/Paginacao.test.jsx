import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Paginacao from './Paginacao'

describe('Paginacao', () => {
  it('não mostra nada quando cabe tudo numa página só', () => {
    const { container } = render(<Paginacao pagina={1} totalPaginas={1} aoMudar={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('mostra a página atual e desabilita "anterior" na primeira página', async () => {
    const aoMudar = vi.fn()
    const usuario = userEvent.setup()
    render(<Paginacao pagina={1} totalPaginas={3} aoMudar={aoMudar} />)

    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Próxima página' })).toBeEnabled()

    await usuario.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(aoMudar).toHaveBeenCalledWith(2)
  })

  it('desabilita "próxima" na última página', () => {
    render(<Paginacao pagina={3} totalPaginas={3} aoMudar={() => {}} />)
    expect(screen.getByRole('button', { name: 'Próxima página' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeEnabled()
  })

  it('"anterior" chama aoMudar com a página de trás', async () => {
    const aoMudar = vi.fn()
    const usuario = userEvent.setup()
    render(<Paginacao pagina={2} totalPaginas={3} aoMudar={aoMudar} />)
    await usuario.click(screen.getByRole('button', { name: 'Página anterior' }))
    expect(aoMudar).toHaveBeenCalledWith(1)
  })
})
