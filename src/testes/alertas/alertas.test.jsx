import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { AlertasPeek } from '../../components/AlertasModal'
import { servicos } from '../../api/servicos'
import { renderizarNaRota } from '../suporte/utilitarios'
import NotificacoesAoEntrar from '../../components/NotificacoesAoEntrar'
import { deveMostrar, montarAlerta, rotuloIntervalo, textoSobre } from '../../data/notificacoes'

describe('AlertasModal', () => {
  const rotas = [<Route key="a" path="/" element={<AlertasPeek />} />]

  describe('Alertas do sino: histórico de notificações entregues', () => {
    it('mostra um card por notificação entregue, da mais recente para a mais antiga, e não as que ainda não foram entregues', async () => {
      renderizarNaRota(rotas, '/')
      const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
      const cards = within(lista).getAllByRole('listitem')
      expect(cards).toHaveLength(3) // n1, n2 e a resolvida n3; a n4 nunca foi disparada
      expect(cards[0]).toHaveTextContent(
        'A meta Meta 2 — Caracterização dos compostos atingiu 70 dias de seu cronograma no dia 11/10/2026. Esse valor estava marcado como alerta Meta em risco de atraso.'
      )
      expect(cards[0]).toHaveTextContent('até que essa meta seja marcada como concluída')
      expect(cards[1]).toHaveTextContent(
        'O projeto PROJ-01 atingiu 90,00% de seu orçamento no dia 10/10/2026. Essa porcentagem estava marcada como alerta Crítico Orçamentário.'
      )
      expect(cards[2]).toHaveTextContent('no dia 01/09/2026')
    })

    it('o texto do card de orçamento diz que o aviso se repete enquanto o consumo estiver no limite', async () => {
      renderizarNaRota(rotas, '/')
      const card = (await screen.findAllByRole('listitem'))[1]
      expect(card).toHaveTextContent(
        'O sistema repete o aviso enquanto o consumo estiver nesse limite ou acima. O intervalo entre as notificações foi definido para 7 dias.'
      )
    })

    it('o único botão dos cards é "Mudar intervalo" (alerta já resolvido não tem)', async () => {
      renderizarNaRota(rotas, '/')
      const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
      const botoes = within(lista).getAllByRole('button')
      expect(botoes.length).toBeGreaterThan(0)
      expect(botoes.every((b) => /^Mudar intervalo do alerta/.test(b.getAttribute('aria-label')))).toBe(true)
    })

    it('"Mudar intervalo" no card da central muda o intervalo do alerta, também depois do primeiro aviso', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      const lista = await screen.findByRole('list', { name: 'Notificações entregues' })
      const card = within(lista).getAllByRole('listitem')[1]
      await usuario.click(within(card).getByRole('button', { name: /Mudar intervalo/ }))
      const dialogo = await screen.findByRole('dialog')
      expect(dialogo).toHaveTextContent('Intervalo atual: 7 dias')
      await usuario.type(within(dialogo).getByRole('textbox'), '2')
      await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Intervalo alterado para 2 dias.'))
      await waitFor(() => expect(within(lista).getAllByRole('listitem')[1]).toHaveTextContent('definido para 2 dias'))
    })

    it('mostra 10 cards de início e libera mais 10 a cada "Ver mais"', async () => {
      for (let i = 0; i < 22; i++) {
        await servicos.notificacoes.criar({
          limiarId: 'l2',
          intervaloNotificacao: 7,
          ultimoEnvio: `2026-10-${String(i + 1).padStart(2, '0')}T08:00:00`,
        })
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
        const limiar = await servicos.limiares.criar({
          projetoId: projeto.id,
          nome: 'Outro',
          valor: 50,
          carater: 'FINANCEIRO',
          cor: '#E2735F',
        })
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
})

describe('NotificacoesAoEntrar', () => {
  const rotas = [<Route key="n" path="/" element={<NotificacoesAoEntrar />} />]
  const alerta = () => screen.findByRole('alertdialog')

  describe('Janela-resumo de alertas ao entrar', () => {
    it('mostra uma só janela com todas as notificações disparadas e ainda não vistas (não as resolvidas nem as não disparadas)', async () => {
      renderizarNaRota(rotas, '/')
      const janela = await alerta()
      expect(within(janela).getByRole('heading', { name: 'Você tem 2 alertas' })).toBeInTheDocument()
      const cartoes = within(screen.getByRole('list', { name: 'Alertas pendentes' })).getAllByRole('listitem')
      expect(cartoes).toHaveLength(2)
      expect(cartoes[0]).toHaveTextContent('O projeto PROJ-01 atingiu o limiar Crítico Orçamentário de seu orçamento')
      expect(cartoes[0]).toHaveTextContent('Novo aviso a cada 7 dias')
      expect(cartoes[1]).toHaveTextContent(
        'A meta Meta 2 — Caracterização dos compostos atingiu o limiar Meta em risco de atraso de seu prazo'
      )
      expect(cartoes[1]).toHaveTextContent('Novo aviso a cada 3 dias')
    })

    it('cada alerta tem o seu Ok, que dá ciência só dele; no último, a janela se fecha', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await alerta()
      await usuario.click(screen.getByRole('button', { name: 'Ok, ciente do alerta de PROJ-01' }))
      expect(await screen.findByRole('heading', { name: 'Você tem 1 alerta' })).toBeInTheDocument()
      expect(screen.queryByText(/PROJ-01/)).not.toBeInTheDocument()

      await usuario.click(screen.getByRole('button', { name: /^Ok, ciente do alerta de Meta 2/ }))
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    })

    it('"Marcar todos como lidos" dá ciência de tudo de uma vez', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await alerta()
      await usuario.click(screen.getByRole('button', { name: 'Marcar todos como lidos' }))
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      expect(Object.keys(JSON.parse(localStorage.getItem('integrabio_notificacoes_vistas'))).sort()).toEqual(['n1', 'n2'])
    })

    it('a ciência guarda: ao entrar de novo, a notificação só volta depois do intervalo', async () => {
      const primeira = renderizarNaRota(rotas, '/')
      await alerta()
      await primeira.usuario.click(screen.getByRole('button', { name: 'Marcar todos como lidos' }))
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      primeira.unmount()

      renderizarNaRota(rotas, '/')
      await waitFor(() => expect(servicos.notificacoes.listar).toBeDefined())
      await new Promise((r) => setTimeout(r, 50))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('Mudar intervalo grava o novo intervalo na notificação e volta à janela com ele', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await alerta()
      await usuario.click(screen.getByRole('button', { name: 'Mudar intervalo de PROJ-01' }))

      const dialogo = await screen.findByRole('dialog', { name: 'Mudança de Intervalo' })
      expect(dialogo).toHaveTextContent('Intervalo atual: 7 dias')
      expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
      await usuario.type(screen.getByLabelText(/Novo intervalo/), '14')
      await usuario.click(screen.getByRole('button', { name: 'Salvar' }))

      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Mudança de Intervalo' })).not.toBeInTheDocument())
      expect(screen.getByRole('alertdialog')).toHaveTextContent('Novo aviso a cada 14 dias')
      expect(screen.getByRole('heading', { name: 'Você tem 2 alertas' })).toBeInTheDocument() // ninguém saiu da lista
      expect((await servicos.notificacoes.obter('n1')).intervaloNotificacao).toBe(14)
    })

    it('rejeita intervalo que não seja um inteiro de 1 dia ou mais', async () => {
      const { usuario } = renderizarNaRota(rotas, '/')
      await alerta()
      await usuario.click(screen.getByRole('button', { name: 'Mudar intervalo de PROJ-01' }))
      await usuario.type(await screen.findByLabelText(/Novo intervalo/), '0')
      expect(screen.getByRole('alert')).toHaveTextContent('número inteiro')
      expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    })
  })
})

describe('notificacoes', () => {
  const DIA = 24 * 60 * 60 * 1000
  const agora = Date.parse('2026-10-13T12:00:00')
  const base = { id: 'n', limiarId: 'l', intervaloNotificacao: 7, ultimoEnvio: '2026-10-10T08:00:00', resolvido: false }

  describe('deveMostrar', () => {
    it('mostra a que foi disparada e nunca vista', () => {
      expect(deveMostrar(base, {}, agora)).toBe(true)
    })
    it('não mostra resolvida nem a que o limiar ainda não disparou', () => {
      expect(deveMostrar({ ...base, resolvido: true }, {}, agora)).toBe(false)
      expect(deveMostrar({ ...base, ultimoEnvio: null }, {}, agora)).toBe(false)
    })
    it('depois do OK só volta quando passa o intervalo', () => {
      const antiga = { ...base, ultimoEnvio: '2026-09-01T08:00:00' } // disparada bem antes da ciência
      const vista = (diasAtras) => ({ n: new Date(agora - diasAtras * DIA).toISOString() })
      expect(deveMostrar(antiga, vista(0), agora)).toBe(false)
      expect(deveMostrar(antiga, vista(6), agora)).toBe(false)
      expect(deveMostrar(antiga, vista(7), agora)).toBe(true)
    })
    it('volta se o sistema disparou de novo depois da ciência', () => {
      expect(deveMostrar(base, { n: '2026-10-09T00:00:00.000Z' }, agora)).toBe(true)
    })
  })

  describe('montarAlerta', () => {
    const dados = {
      projetos: [{ id: 'p1', apelido: 'PROJ-01' }],
      rubricas: [{ id: 'r2', nome: 'Reagentes' }],
      metas: [],
      etapas: [],
      produtos: [],
      deducoes: [],
    }
    it('sem escopoId, o elemento é o projeto; financeiro é "orçamento"', () => {
      const l = { id: 'l', projetoId: 'p1', nome: 'Crítico', carater: 'FINANCEIRO', escopo: 'PROJETO', cor: '#E2735F' }
      expect(montarAlerta(base, [l], dados)).toMatchObject({
        tipoElemento: 'projeto',
        elemento: 'PROJ-01',
        metrica: 'orçamento',
        cor: '#E2735F',
        intervalo: 7,
      })
    })
    it('limiar de rubrica usa o nome da rubrica; cronograma é "prazo"', () => {
      const l = { id: 'l', projetoId: 'p1', nome: 'Quase', carater: 'CRONOGRAMA', escopo: 'RUBRICA', escopoId: 'r2' }
      expect(montarAlerta(base, [l], dados)).toMatchObject({ tipoElemento: 'rubrica', elemento: 'Reagentes', metrica: 'prazo' })
    })
    it('ignora limiar inexistente ou inativo', () => {
      expect(montarAlerta(base, [], dados)).toBeNull()
      expect(montarAlerta(base, [{ id: 'l', projetoId: 'p1', nome: 'x', carater: 'FINANCEIRO', ativo: false }], dados)).toBeNull()
    })
  })

  it('rotuloIntervalo e textoSobre', () => {
    expect(rotuloIntervalo(1)).toBe('1 dia')
    expect(rotuloIntervalo(7)).toBe('7 dias')
    expect(textoSobre('#7ED957')).not.toBe('#ffffff')
    expect(textoSobre('#8366C9')).toBe('#ffffff')
  })
})
