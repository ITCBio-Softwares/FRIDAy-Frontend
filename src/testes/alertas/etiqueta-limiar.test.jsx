import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { AlertasPeek } from '../../components/AlertasModal'
import NotificacoesAoEntrar from '../../components/NotificacoesAoEntrar'
import { renderizarNaRota } from '../suporte/utilitarios'

// A cor sozinha não basta: o nome do limiar aparece como texto (uma etiqueta com a cor) no alerta e na central.
describe('nome do limiar como informação', () => {
  it('cada cartão da janela de resumo mostra a etiqueta com o nome do limiar, além da cor', async () => {
    renderizarNaRota([<Route key="n" path="/" element={<NotificacoesAoEntrar />} />], '/')
    const alerta = await screen.findByRole('alertdialog')
    const etiqueta = within(alerta).getAllByText('Limiar:')[0].parentElement
    expect(etiqueta).toHaveTextContent('Crítico Orçamentário')
    expect(etiqueta.style.borderColor).not.toBe('') // a cor do limiar continua na etiqueta
  })

  it('cada cartão da central tem a etiqueta com o nome do limiar daquele alerta', async () => {
    renderizarNaRota([<Route key="a" path="/" element={<AlertasPeek />} />], '/')
    const cartoes = within(await screen.findByRole('list', { name: 'Notificações entregues' })).getAllByRole('listitem')
    expect(within(cartoes[0]).getByText('Limiar:').parentElement).toHaveTextContent('Meta em risco de atraso')
    expect(within(cartoes[1]).getByText('Limiar:').parentElement).toHaveTextContent('Crítico Orçamentário')
    for (const cartao of cartoes) expect(within(cartao).getAllByText('Limiar:')).toHaveLength(1)
  })
})
