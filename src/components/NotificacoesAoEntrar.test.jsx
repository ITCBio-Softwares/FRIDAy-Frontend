import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { Route } from 'react-router-dom'
import NotificacoesAoEntrar from './NotificacoesAoEntrar'
import { servicos } from '../api/servicos'
import { renderizarNaRota } from '../testes/suporte/utilitarios'

const rotas = [<Route key="n" path="/" element={<NotificacoesAoEntrar />} />]
const alerta = () => screen.findByRole('alertdialog')

describe('Alerta de notificação ao entrar', () => {
  it('mostra, um de cada vez, as notificações disparadas e ainda não vistas (não as resolvidas nem as não disparadas)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    const primeiro = await alerta()
    expect(primeiro).toHaveTextContent('O projeto PROJ-01 atingiu seu limiar Crítico Orçamentário de seu orçamento')
    expect(primeiro).toHaveTextContent('O intervalo entre as notificações é de 7 dias')

    await usuario.click(screen.getByRole('button', { name: 'Ok' }))
    await waitFor(() => expect(screen.getByRole('alertdialog')).toHaveTextContent('A meta Meta 2 — Caracterização dos compostos atingiu seu limiar Meta em risco de atraso de seu prazo'))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('é de 3 dias')

    await usuario.click(screen.getByRole('button', { name: 'Ok' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('o Ok guarda a ciência: ao entrar de novo, a notificação só volta depois do intervalo', async () => {
    const primeira = renderizarNaRota(rotas, '/')
    await alerta()
    await primeira.usuario.click(screen.getByRole('button', { name: 'Ok' }))
    await waitFor(() => expect(screen.getByRole('alertdialog')).toHaveTextContent('Meta 2'))
    await primeira.usuario.click(screen.getByRole('button', { name: 'Ok' }))
    primeira.unmount()

    renderizarNaRota(rotas, '/')
    await waitFor(() => expect(servicos.notificacoes.listar).toBeDefined())
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('Mudar intervalo grava o novo intervalo na notificação e volta ao alerta com ele', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    await alerta()
    await usuario.click(screen.getByRole('button', { name: 'Mudar intervalo' }))

    const dialogo = await screen.findByRole('dialog', { name: 'Mudança de Intervalo' })
    expect(dialogo).toHaveTextContent('Intervalo atual: 7 dias')
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    await usuario.type(screen.getByLabelText(/Novo intervalo/), '14')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Mudança de Intervalo' })).not.toBeInTheDocument())
    expect(screen.getByRole('alertdialog')).toHaveTextContent('é de 14 dias')
    expect((await servicos.notificacoes.obter('n1')).intervaloNotificacao).toBe(14)
  })

  it('rejeita intervalo que não seja um inteiro de 1 dia ou mais', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    await alerta()
    await usuario.click(screen.getByRole('button', { name: 'Mudar intervalo' }))
    await usuario.type(await screen.findByLabelText(/Novo intervalo/), '0')
    expect(screen.getByRole('alert')).toHaveTextContent('número inteiro')
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
  })
})
