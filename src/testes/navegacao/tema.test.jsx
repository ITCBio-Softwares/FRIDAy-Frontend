import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import { CHAVE_TEMA } from '../../data/preferencias'
import { renderizarNaRota } from '../suporte/utilitarios'

const rotas = [<Route key="s" path="/dashboard" element={<Sidebar />} />]

describe('Sidebar: logo conforme o tema', () => {
  it('usa o logo padrão no tema claro e a versão -dm no escuro', async () => {
    const claro = renderizarNaRota(rotas, '/dashboard')
    const logoClaro = (await screen.findByAltText('FRIDAy')).getAttribute('src')
    expect(logoClaro).not.toMatch(/-dm/)
    claro.unmount()

    localStorage.setItem(CHAVE_TEMA, 'escuro')
    renderizarNaRota(rotas, '/dashboard')
    expect((await screen.findByAltText('FRIDAy')).getAttribute('src')).toMatch(/friday-logo-dm/)
  })
})
