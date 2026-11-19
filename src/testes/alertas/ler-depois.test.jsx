import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { AlertasPeek } from '../../components/AlertasModal'
import NotificacoesAoEntrar from '../../components/NotificacoesAoEntrar'
import Topbar from '../../components/Topbar'
import { lerAdiadas } from '../../data/notificacoes'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// "Ler depois" no alerta de entrada: a notificação vira não lida (selo no sino e destaque na janela de alertas) e
// o botão "Resumo" da central de alertas a traz de volta para o centro da tela (o sino abre a central direto). As fixtures têm duas para mostrar ao entrar: n1 (projeto
// PROJ-01) e n2 (Meta 2).
const comAlertas = (
  <>
    <Topbar />
    <NotificacoesAoEntrar />
  </>
)
const rotas = [
  <Route key="t" path="/" element={comAlertas} />,
  <Route key="d" path="/dashboard" element={comAlertas} />,
  <Route key="a" path="/alertas" element={<AlertasPeek />} />,
  <Route key="b" path="/topo" element={<Topbar />} />,
]

const alerta = () => screen.findByRole('alertdialog')
const sino = (nome) => screen.getByRole('button', { name: nome })

// Um clique em "Ler depois" leva a pilha inteira (as duas notificações das fixtures) para a central de alertas.
async function adiarAPilha(usuario) {
  await alerta()
  await usuario.click(screen.getByRole('button', { name: 'Ler depois' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
}

describe('Ler depois', () => {
  it('a janela-resumo ganha o botão e ele leva todos os alertas, não só um, sem dar ciência', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    expect(await alerta()).toHaveTextContent('PROJ-01') // n1 e n2 (Meta 2) estão na mesma janela
    expect(screen.getByRole('button', { name: 'Ler depois' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Ler depois' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(lerAdiadas()).toEqual(['n1', 'n2'])
    expect(localStorage.getItem('integrabio_notificacoes_vistas')).toBeNull()
  })

  it('o "Ler depois" também vale depois de dar ciência de um alerta: leva só o que falta', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    await alerta()
    await usuario.click(screen.getByRole('button', { name: 'Ok, ciente do alerta de PROJ-01' })) // dá ciência da n1
    await waitFor(() => expect(screen.getByRole('alertdialog')).not.toHaveTextContent('PROJ-01'))
    await usuario.click(screen.getByRole('button', { name: 'Ler depois' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(lerAdiadas()).toEqual(['n2'])
  })

  it('o sino mostra quantas ficaram não lidas', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    expect(sino('Alertas')).toBeInTheDocument()
    await adiarAPilha(usuario)
    const botao = await screen.findByRole('button', { name: 'Alertas (2 não lidos)' })
    expect(botao).toHaveTextContent('2')
  })

  it('ao entrar de novo, as adiadas não voltam sozinhas: só o sino as traz', async () => {
    const primeira = renderizarNaRota(rotas, '/')
    await adiarAPilha(primeira.usuario)
    primeira.unmount()

    renderizarNaRota(rotas, '/')
    await screen.findByRole('button', { name: 'Alertas (2 não lidos)' })
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('clicar no sino abre a central direto, sem o resumo; o botão "Resumo" da central traz o resumo de volta', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    await adiarAPilha(usuario)

    await usuario.click(await screen.findByRole('button', { name: 'Alertas (2 não lidos)' }))
    const central = await screen.findByRole('dialog', { name: 'Alertas' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument() // nada de resumo na frente

    await usuario.click(within(central).getByRole('button', { name: 'Resumo (2 não lidos)' }))
    const janela = await alerta()
    expect(janela).toHaveTextContent('PROJ-01')
    expect(janela).toHaveTextContent('Meta 2')
    await usuario.click(within(janela).getByRole('button', { name: 'Marcar todos como lidos' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('dialog', { name: 'Alertas' })).toBeInTheDocument() // a central continua aberta
    expect(lerAdiadas()).toEqual([])
    expect(sino('Alertas')).toBeInTheDocument() // sem selo
    expect(localStorage.getItem('integrabio_notificacoes_vistas')).toContain('n1')
  })

  it('"Ler depois" no resumo aberto pela central mantém toda a pilha como não lida', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    await adiarAPilha(usuario)
    await usuario.click(await screen.findByRole('button', { name: 'Alertas (2 não lidos)' }))
    await usuario.click(await screen.findByRole('button', { name: 'Resumo (2 não lidos)' }))
    await alerta()
    await usuario.click(screen.getByRole('button', { name: 'Ler depois' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('dialog', { name: 'Alertas' })).toBeInTheDocument()
    expect(lerAdiadas()).toEqual(['n1', 'n2'])
    expect(await screen.findByRole('button', { name: 'Alertas (2 não lidos)' })).toBeInTheDocument()
  })

  it('clicar no sino com não lidas abre a central na mesma tela (não navega) e mostra o botão "Resumo"', async () => {
    localStorage.setItem('integrabio_notificacoes_adiadas', JSON.stringify(['n1']))
    localStorage.setItem('integrabio_notificacoes_vistas', JSON.stringify({ n2: new Date().toISOString() })) // só a n1 pendente
    const { usuario } = renderizarNaRota(rotas, '/topo')
    await usuario.click(await screen.findByRole('button', { name: 'Alertas (1 não lido)' }))
    const central = await screen.findByRole('dialog', { name: 'Alertas' })
    expect(within(central).getByRole('button', { name: 'Resumo (1 não lido)' })).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localAtual()).toBe('/topo')
  })

  it('"Marcar todos como lidos" na central dá ciência de todas as não lidas e some com os botões', async () => {
    localStorage.setItem('integrabio_notificacoes_adiadas', JSON.stringify(['n1', 'n2']))
    const { usuario } = renderizarNaRota(rotas, '/topo')
    await usuario.click(await screen.findByRole('button', { name: 'Alertas (2 não lidos)' }))
    const central = await screen.findByRole('dialog', { name: 'Alertas' })
    await usuario.click(within(central).getByRole('button', { name: 'Marcar todos como lidos' }))
    await waitFor(() => expect(lerAdiadas()).toEqual([]))
    expect(localStorage.getItem('integrabio_notificacoes_vistas')).toContain('n2')
    await waitFor(() => expect(within(central).queryByRole('button', { name: /^Resumo/ })).not.toBeInTheDocument())
    expect(within(central).queryByRole('button', { name: 'Marcar todos como lidos' })).not.toBeInTheDocument()
  })

  it('sem não lidas a central não tem os botões "Resumo" nem "Marcar todos como lidos"', async () => {
    const { usuario } = renderizarNaRota(rotas, '/topo')
    await usuario.click(await screen.findByRole('button', { name: 'Alertas' }))
    const central = await screen.findByRole('dialog', { name: 'Alertas' })
    expect(within(central).queryByRole('button', { name: /^Resumo/ })).not.toBeInTheDocument()
    expect(within(central).queryByRole('button', { name: 'Marcar todos como lidos' })).not.toBeInTheDocument()
  })

  it('com nenhuma não lida, o sino abre direto a janela de alertas', async () => {
    const { usuario } = renderizarNaRota(rotas, '/')
    await alerta()
    await usuario.click(screen.getByRole('button', { name: 'Marcar todos como lidos' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await usuario.click(sino('Alertas'))
    expect(await screen.findByRole('dialog', { name: 'Alertas' })).toBeInTheDocument()
  })

  it('a janela de alertas põe as não lidas no topo, em destaque, e "Marcar como lida" tira o destaque e o selo', async () => {
    localStorage.setItem('integrabio_notificacoes_adiadas', JSON.stringify(['n1']))
    // sem adiar, a mais recente é a n2 (Meta 2); adiada, a n1 sobe para o topo
    const { usuario } = renderizarNaRota(rotas, '/alertas')
    const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
    const cards = within(lista).getAllByRole('listitem')
    expect(cards[0]).toHaveTextContent('Não lida')
    expect(cards[0]).toHaveTextContent('PROJ-01')
    expect(within(lista).getAllByText('Não lida')).toHaveLength(1)

    await usuario.click(within(cards[0]).getByRole('button', { name: 'Marcar como lida' }))
    await waitFor(() => expect(within(lista).queryByText('Não lida')).not.toBeInTheDocument())
    expect(lerAdiadas()).toEqual([])
    expect(localStorage.getItem('integrabio_notificacoes_vistas')).toContain('n1')
    expect(within(lista).getAllByRole('listitem')[0]).toHaveTextContent('Meta 2') // volta à ordem por data
  })

  it('uma adiada que já foi resolvida não conta no sino', async () => {
    localStorage.setItem('integrabio_notificacoes_adiadas', JSON.stringify(['n3']))
    renderizarNaRota(rotas, '/topo')
    await screen.findByRole('button', { name: 'Alertas' })
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('button', { name: /não lido/ })).not.toBeInTheDocument()
  })
})
