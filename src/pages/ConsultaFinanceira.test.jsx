import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Navigate, Route, useLocation } from 'react-router-dom'
import ConsultaFinanceira from './ConsultaFinanceira'
import ConsultaDeducoes from './ConsultaDeducoes'
import ConsultaRubricas from './ConsultaRubricas'
import { localAtual, renderizarNaRota } from '../testes/utilitarios'

function RedirecionaDeducoes() {
  const { search } = useLocation()
  return <Navigate to={`/consulta-financeira/deducoes${search}`} replace />
}

const rotas = [
  <Route key="c" path="/consulta-financeira" element={<ConsultaFinanceira />} />,
  <Route key="d" path="/consulta-financeira/deducoes" element={<ConsultaDeducoes />} />,
  <Route key="r" path="/consulta-financeira/rubricas" element={<ConsultaRubricas />} />,
  <Route key="a" path="/deducoes" element={<RedirecionaDeducoes />} />,
]

describe('Consulta Financeira: escolher entre deduções e rubricas', () => {
  it('a página oferece as duas consultas', async () => {
    renderizarNaRota(rotas, '/consulta-financeira')
    expect(screen.getByRole('heading', { name: 'Consulta Financeira' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Deduções/ })).toHaveAttribute('href', '/consulta-financeira/deducoes')
    expect(screen.getByRole('link', { name: /Rubricas/ })).toHaveAttribute('href', '/consulta-financeira/rubricas')
  })

  it('escolher "Deduções" abre a consulta de deduções, com o caminho de volta', async () => {
    const { usuario } = renderizarNaRota(rotas, '/consulta-financeira')
    await usuario.click(screen.getByRole('link', { name: /Deduções/ }))
    expect(await screen.findByRole('heading', { name: 'Consulta de Deduções' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Consulta Financeira' }))
    expect(localAtual()).toBe('/consulta-financeira')
  })

  it('a URL antiga /deducoes leva à nova, mantendo os filtros', async () => {
    renderizarNaRota(rotas, '/deducoes?de=2026-03-01&ate=2026-03-31')
    expect(await screen.findByRole('heading', { name: 'Consulta de Deduções' })).toBeInTheDocument()
    expect(localAtual()).toBe('/consulta-financeira/deducoes?de=2026-03-01&ate=2026-03-31')
  })
})

describe('Consulta de Rubricas', () => {
  it('lista as rubricas com orçado, gasto, saldo e a conta (a do projeto quando a rubrica não tem)', async () => {
    renderizarNaRota(rotas, '/consulta-financeira/rubricas')
    const reagentes = (await screen.findAllByRole('article')).find((a) => within(a).queryByRole('heading', { name: 'Reagentes' }))
    expect(reagentes).toHaveTextContent('PROJ-01')
    expect(reagentes).toHaveTextContent('Conta CARCINI-BNB')
    expect(reagentes).not.toHaveTextContent('herdada')
    expect(reagentes).toHaveTextContent(/250\.000,00/) // orçado
    expect(reagentes).toHaveTextContent(/48\.500,00/) // gasto: só o executado (o gasto anterior não entra)
    expect(reagentes).toHaveTextContent(/201\.500,00/) // saldo
  })

  it('filtra por conta, projeto e busca', async () => {
    const { usuario } = renderizarNaRota(rotas, '/consulta-financeira/rubricas')
    const total = (await screen.findAllByRole('article')).length

    await usuario.selectOptions(screen.getByLabelText('Conta'), 'cta-epesa')
    const daConta = await screen.findAllByRole('article')
    expect(daConta.length).toBeGreaterThan(0)
    expect(daConta.length).toBeLessThan(total)
    daConta.forEach((c) => expect(c).toHaveTextContent('Conta SOLAR-EPESA'))
    await usuario.selectOptions(screen.getByLabelText('Conta'), '')

    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar rubrica' }), 'reagentes')
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(localAtual()).toBe('/consulta-financeira/rubricas?q=reagentes')
  })
})
