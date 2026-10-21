import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { AlertasPeek } from './AlertasModal'
import { servicos } from '../api/servicos'
import { renderizarNaRota } from '../suporte-testes/utilitarios'

const rotas = [<Route key="a" path="/" element={<AlertasPeek />} />]

describe('Alertas do sino: histórico de notificações entregues', () => {
  it('mostra um card por notificação entregue, da mais recente para a mais antiga, e não as que ainda não foram entregues', async () => {
    renderizarNaRota(rotas, '/')
    const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
    const cards = within(lista).getAllByRole('listitem')
    expect(cards).toHaveLength(3) // n1, n2 e a resolvida n3; a n4 nunca foi disparada
    expect(cards[0]).toHaveTextContent('A meta Meta 2 — Caracterização dos compostos atingiu 70 dias de seu cronograma no dia 11/10/2026. Esse valor estava marcado como alerta Meta em risco de atraso.')
    expect(cards[0]).toHaveTextContent('até que essa meta seja marcada como concluída')
    expect(cards[1]).toHaveTextContent('O projeto PROJ-01 atingiu 90,00% de seu orçamento no dia 10/10/2026. Essa porcentagem estava marcada como alerta Crítico Orçamentário.')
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

  it('mostra 10 cards de início e libera mais 10 a cada "Ver mais"', async () => {
    for (let i = 0; i < 22; i++) {
      await servicos.notificacoes.criar({ limiarId: 'l2', intervaloNotificacao: 7, ultimoEnvio: `2026-10-${String(i + 1).padStart(2, '0')}T08:00:00` })
    }
    const { usuario } = renderizarNaRota(rotas, '/') // 22 novas + 3 das fixtures = 25
    const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
    expect(within(lista).getAllByRole('listitem')).toHaveLength(10)

    await usuario.click(screen.getByRole('button', { name: 'Ver mais (15 restantes)' }))
    expect(within(lista).getAllByRole('listitem')).toHaveLength(20)

    await usuario.click(screen.getByRole('button', { name: 'Ver mais (5 restantes)' }))
    expect(within(lista).getAllByRole('listitem')).toHaveLength(25)
    expect(screen.queryByRole('button', { name: /Ver mais/ })).not.toBeInTheDocument()
  })

  it('com 10 ou menos cards não aparece o "Ver mais"', async () => {
    renderizarNaRota(rotas, '/')
    await screen.findByRole('list', { name: 'Notificações entregues' })
    expect(screen.queryByRole('button', { name: /Ver mais/ })).not.toBeInTheDocument()
  })

  it('cada card tem a cor do limiar a que corresponde (borda e fundo)', async () => {
    renderizarNaRota(rotas, '/')
    const cards = await screen.findAllByRole('listitem')
    // n2 → limiar verde (#7ED957), n1 → coral (#E2735F), n3 → azul (#4F7FBF), na ordem da lista
    const corDaBorda = (c) => c.style.borderColor.toLowerCase()
    expect(corDaBorda(cards[0])).toMatch(/#7ed957|rgb\(126, 217, 87\)/)
    expect(corDaBorda(cards[1])).toMatch(/#e2735f|rgb\(226, 115, 95\)/)
    expect(corDaBorda(cards[2])).toMatch(/#4f7fbf|rgb\(79, 127, 191\)/)
    expect(cards[0].style.background).toMatch(/7ED957|rgb\(126, 217, 87\)/i)
  })

  describe('filtros (feitos pelo backend)', () => {
    const itens = async () => within(await screen.findByRole('list', { name: 'Notificações entregues' })).getAllByRole('listitem')

    it('por caráter: só as notificações de limiares daquele caráter', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await itens()
      await usuario.selectOptions(screen.getByLabelText('Caráter'), 'CRONOGRAMA')
      await waitFor(async () => expect(await itens()).toHaveLength(2)) // n2 e n3
      expect((await itens())[0]).toHaveTextContent('Meta 2')
      await usuario.selectOptions(screen.getByLabelText('Caráter'), 'FINANCEIRO')
      await waitFor(async () => expect(await itens()).toHaveLength(1)) // n1
    })

    it('por período: compara com o dia do último envio, nas duas pontas', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await itens()
      await usuario.type(screen.getByLabelText('De'), '2026-10-11')
      await waitFor(async () => expect(await itens()).toHaveLength(1)) // só n2 (11/10)
      await usuario.clear(screen.getByLabelText('De'))
      await usuario.type(screen.getByLabelText('Até'), '2026-10-10')
      await waitFor(async () => expect(await itens()).toHaveLength(2)) // n1 (10/10) e n3 (01/09)
    })

    it('por projeto: só as notificações dos limiares do projeto escolhido', async () => {
      const projeto = await servicos.projetos.criar({ nome: 'Outro projeto', instituicao: 'UFPE' })
      const limiar = await servicos.limiares.criar({ projetoId: projeto.id, nome: 'Outro', valor: 50, carater: 'FINANCEIRO', cor: '#E2735F' })
      await servicos.notificacoes.criar({ limiarId: limiar.id, intervaloNotificacao: 7, ultimoEnvio: '2026-10-12T08:00:00' })
      const { usuario } = renderizarNaRota(rotas, '/')
      await waitFor(async () => expect(await itens()).toHaveLength(4))
      await usuario.selectOptions(screen.getByLabelText('Projeto'), projeto.id)
      await waitFor(async () => expect(await itens()).toHaveLength(1))
      await usuario.selectOptions(screen.getByLabelText('Projeto'), 'p1')
      await waitFor(async () => expect(await itens()).toHaveLength(3))
    })

    it('sem resultado avisa, e "Limpar filtros" volta à lista completa', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await itens()
      await usuario.selectOptions(screen.getByLabelText('Caráter'), 'PAGAMENTO')
      expect(await screen.findByText('Nenhuma notificação entregue com esses filtros.')).toBeInTheDocument()
      await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
      await waitFor(async () => expect(await itens()).toHaveLength(3))
    })
  })
})
