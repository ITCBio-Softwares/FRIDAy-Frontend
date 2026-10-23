import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Configuracoes from '../../pages/Configuracoes'
import { CHAVE_HORAS_TOKEN, CHAVE_TEMA } from '../../data/preferencias'
import { renderizarNaRota } from '../suporte/utilitarios'

const rotas = [<Route key="c" path="/configuracoes" element={<Configuracoes />} />]

describe('Configurações: aparência', () => {
  it('troca o tema, aplica na página e lembra a escolha', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    const grupo = await screen.findByRole('radiogroup', { name: 'Tema do sistema' })
    expect(within(grupo).getByRole('radio', { name: 'Claro' })).toHaveAttribute('aria-checked', 'true')

    await usuario.click(within(grupo).getByRole('radio', { name: 'Escuro' }))
    expect(within(grupo).getByRole('radio', { name: 'Escuro' })).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.tema).toBe('escuro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro')
  })
})

describe('Configurações: validade do token', () => {
  it('começa em 9 horas e salva um novo valor', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    const campo = await screen.findByLabelText('Validade do token (horas)')
    expect(campo).toHaveValue(9)
    await usuario.clear(campo)
    await usuario.type(campo, '24')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Validade do token salva')
    expect(localStorage.getItem(CHAVE_HORAS_TOKEN)).toBe('24')
  })

  it('recusa valor fora do intervalo e não grava', async () => {
    const { usuario } = renderizarNaRota(rotas, '/configuracoes')
    const campo = await screen.findByLabelText('Validade do token (horas)')
    await usuario.clear(campo)
    await usuario.type(campo, '500')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText(/O máximo é 168 horas/)).toBeInTheDocument()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(localStorage.getItem(CHAVE_HORAS_TOKEN)).toBeNull()
  })
})
