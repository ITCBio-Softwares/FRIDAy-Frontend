import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Paginacao from '../../components/Paginacao'
import { paginar, TAMANHO_PAGINA } from '../../data/paginacao'
import { periodoDoMes } from '../../data/filtros'

describe('Paginacao', () => {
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
})

describe('paginacao', () => {
  const lista = (tamanho) => Array.from({ length: tamanho }, (_, i) => i)

  describe('paginar', () => {
    it('cabe tudo numa página só quando a lista é menor que o tamanho da página', () => {
      const r = paginar(lista(10), 1)
      expect(r).toEqual({ pagina: 1, totalPaginas: 1, visiveis: lista(10) })
    })

    it('corta em páginas de 50 por padrão', () => {
      const r1 = paginar(lista(120), 1)
      expect(r1.totalPaginas).toBe(3)
      expect(r1.visiveis).toHaveLength(TAMANHO_PAGINA)
      expect(r1.visiveis[0]).toBe(0)
      expect(r1.visiveis.at(-1)).toBe(49)

      const r2 = paginar(lista(120), 2)
      expect(r2.visiveis[0]).toBe(50)
      expect(r2.visiveis.at(-1)).toBe(99)

      const r3 = paginar(lista(120), 3) // última página, incompleta
      expect(r3.visiveis).toHaveLength(20)
      expect(r3.visiveis[0]).toBe(100)
    })

    it('nunca passa do total de páginas (ex.: filtro reduziu a lista e a página pedida não existe mais)', () => {
      const r = paginar(lista(5), 9)
      expect(r.pagina).toBe(1)
      expect(r.totalPaginas).toBe(1)
      expect(r.visiveis).toEqual(lista(5))
    })

    it('nunca fica abaixo de 1, mesmo com página 0 ou negativa', () => {
      expect(paginar(lista(5), 0).pagina).toBe(1)
      expect(paginar(lista(5), -3).pagina).toBe(1)
    })

    it('lista vazia dá 1 página vazia, não 0', () => {
      expect(paginar([], 1)).toEqual({ pagina: 1, totalPaginas: 1, visiveis: [] })
    })

    it('aceita um tamanho de página diferente do padrão', () => {
      const r = paginar(lista(10), 2, 4)
      expect(r.totalPaginas).toBe(3)
      expect(r.visiveis).toEqual([4, 5, 6, 7])
    })
  })
})

describe('filtros', () => {
  describe('periodoDoMes', () => {
    it('devolve o primeiro e o último dia do mês, com o número certo de dias', () => {
      expect(periodoDoMes('2025-06')).toEqual({ de: '2025-06-01', ate: '2025-06-30' })
      expect(periodoDoMes('2025-01')).toEqual({ de: '2025-01-01', ate: '2025-01-31' })
      expect(periodoDoMes('2025-02')).toEqual({ de: '2025-02-01', ate: '2025-02-28' }) // 2025 não é bissexto
      expect(periodoDoMes('2024-02')).toEqual({ de: '2024-02-01', ate: '2024-02-29' }) // 2024 é bissexto
    })
  })
})
