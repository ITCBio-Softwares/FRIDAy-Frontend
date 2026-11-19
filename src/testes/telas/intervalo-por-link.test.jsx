import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import AppLayout from '../../layouts/AppLayout'
import IntervaloPorLink from '../../components/IntervaloPorLink'
import Login from '../../pages/Login'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'
import { logarComoGabriela } from '../suporte/sessao'

// O botão "Mudar o intervalo destes avisos" dos e-mails leva a /dashboard?intervalo=<id da notificação>.
const rotas = [<Route key="d" path="/dashboard" element={<IntervaloPorLink />} />]

describe('intervalo pelo link do e-mail', () => {
  it('abre a mudança de intervalo do alerta e salva; o parâmetro some da URL', async () => {
    logarComoGabriela()
    const { usuario } = renderizarNaRota(rotas, '/dashboard?intervalo=n1')
    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent('Intervalo atual: 7 dias')
    await usuario.type(within(dialogo).getByRole('textbox'), '2')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Intervalo alterado para 2 dias.'))
    expect(localAtual()).toBe('/dashboard')
    expect(Number((await servicos.notificacoes.obter('n1')).intervaloNotificacao)).toBe(2)
  })

  it('cancelar só tira o parâmetro e não muda nada', async () => {
    logarComoGabriela()
    const { usuario } = renderizarNaRota(rotas, '/dashboard?intervalo=n1')
    const dialogo = await screen.findByRole('dialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(localAtual()).toBe('/dashboard'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(Number((await servicos.notificacoes.obter('n1')).intervaloNotificacao)).toBe(7)
  })

  it('recusa intervalo inválido sem chamar o servidor', async () => {
    logarComoGabriela()
    const { usuario } = renderizarNaRota(rotas, '/dashboard?intervalo=n1')
    const dialogo = await screen.findByRole('dialog')
    await usuario.type(within(dialogo).getByRole('textbox'), '0')
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('1 ou mais')
    expect(within(dialogo).getByRole('button', { name: 'Salvar' })).toBeDisabled()
  })

  it('alerta que não existe mais mostra um aviso', async () => {
    logarComoGabriela()
    const { usuario } = renderizarNaRota(rotas, '/dashboard?intervalo=nao-existe')
    const aviso = await screen.findByRole('alertdialog')
    expect(aviso).toHaveTextContent('Alerta não encontrado')
    await usuario.click(within(aviso).getByRole('button', { name: 'Entendi' }))
    await waitFor(() => expect(localAtual()).toBe('/dashboard'))
  })

  it('sem o parâmetro não aparece nada', async () => {
    logarComoGabriela()
    renderizarNaRota(rotas, '/dashboard')
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('sem login, vai para o login e a tela pedida (com o parâmetro) fica guardada para depois de entrar', async () => {
    localStorage.clear()
    sessionStorage.clear()
    const destinos = [
      <Route key="l" path="/login" element={<Login />} />,
      <Route key="a" element={<AppLayout />}>
        <Route path="/dashboard" element={<p>Dashboard</p>} />
      </Route>,
    ]
    renderizarNaRota(destinos, '/dashboard?intervalo=n1')
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(localAtual()).toBe('/login')
  })
})
