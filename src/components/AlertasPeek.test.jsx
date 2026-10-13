import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import AlertasPeek from './AlertasPeek'
import { renderizarNaRota } from '../testes/utilitarios'

const rotas = [<Route key="a" path="/" element={<AlertasPeek />} />]

describe('Alertas do sino: histórico de notificações entregues', () => {
  it('mostra um card por notificação entregue, da mais recente para a mais antiga, e não as que ainda não foram entregues', async () => {
    renderizarNaRota(rotas, '/')
    const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
    const cards = within(lista).getAllByRole('listitem')
    expect(cards).toHaveLength(3) // n1, n2 e a resolvida n3; a n4 nunca foi disparada
    expect(cards[0]).toHaveTextContent('A meta Meta 2 — Caracterização dos compostos atingiu 70 dias de seu cronograma no dia 11/10/2026. Esse valor estava marcado como alerta Meta em risco de atraso.')
    expect(cards[0]).toHaveTextContent('até que essa meta seja marcada como concluída')
    expect(cards[1]).toHaveTextContent('O projeto PROJ-01 atingiu 90% de seu orçamento no dia 10/10/2026. Essa porcentagem estava marcada como alerta Crítico Orçamentário.')
    expect(cards[2]).toHaveTextContent('no dia 01/09/2026')
  })

  it('o texto do card segue o modelo: periodicidade, conclusão e intervalo', async () => {
    renderizarNaRota(rotas, '/')
    const card = (await screen.findAllByRole('listitem'))[1]
    expect(card).toHaveTextContent(
      'O sistema enviará notificações periódicas até que esse projeto seja marcado como concluído. O intervalo entre as notificações foi definido para 7 dias.'
    )
  })

  it('não tem botões: é só leitura', async () => {
    renderizarNaRota(rotas, '/')
    await screen.findByRole('list', { name: 'Notificações entregues' })
    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument())
  })
})
