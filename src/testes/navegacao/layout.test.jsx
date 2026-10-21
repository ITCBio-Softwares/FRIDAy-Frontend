import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Route } from 'react-router-dom'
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
