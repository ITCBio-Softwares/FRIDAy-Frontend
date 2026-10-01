import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from './ProjetoDetalhe'
import { localAtual, renderizarNaRota } from '../testes/utilitarios'

const rotas = [<Route key="d" path="/projetos/:id" element={<ProjetoDetalhe />} />, <Route key="l" path="/projetos" element={<div>Lista</div>} />]

describe('Detalhe do projeto', () => {
  it('visão geral: título, financiador, instituição, status, botão editar e limiares', async () => {
    renderizarNaRota(rotas, '/projetos/p1')
    expect(await screen.findByText('PROJ-01')).toBeInTheDocument()
    expect(screen.getByText('Banco do Nordeste do Brasil')).toBeInTheDocument()
    expect(screen.getByText('Instituição:')).toBeInTheDocument()
    expect(screen.getByText('UFPE')).toBeInTheDocument()
    expect(screen.getByText('Em Execução')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar PROJ-01' })).toBeInTheDocument()
    expect(screen.getByText(/orçamento ≥ 75%/)).toBeInTheDocument()
  })

  it('a aba escolhida fica na URL e a aba inválida cai na visão geral', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await screen.findByText('PROJ-01')
    await usuario.click(screen.getByRole('button', { name: 'Execução Financeira' }))
    expect(localAtual()).toBe('/projetos/p1?aba=financeiro')
    expect(await screen.findByText(/Saldo a alocar/)).toBeInTheDocument()
  })

  it('clicar numa rubrica da visão geral abre a execução financeira com o cartão destacado', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await usuario.click(await screen.findByRole('button', { name: 'Ver a rubrica Reagentes na execução financeira' }))
    expect(await screen.findByText(/Saldo a alocar/)).toBeInTheDocument()
    expect(localAtual()).toMatch(/^\/projetos\/p1\?aba=financeiro&rubrica=\w+/)
    const cartao = screen.getByRole('button', { name: 'Editar Reagentes' }).closest('[id^="rubrica-"]')
    expect(cartao).toHaveClass('ring-2')
    expect(screen.getByRole('button', { name: 'Editar Equipamentos de bancada' }).closest('[id^="rubrica-"]')).not.toHaveClass('ring-2')
  })

  it('os limiares aparecem só para leitura: sem criar nem editar (o backend não tem o router)', async () => {
    renderizarNaRota(rotas, '/projetos/p1')
    expect(await screen.findByText('Limiares de alerta')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+ limiar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar limiar' })).not.toBeInTheDocument()
  })

  it('aba inválida na URL mostra a visão geral', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=qualquer')
    expect(await screen.findByText('Painel de Risco')).toBeInTheDocument()
  })

  it('execução financeira: saldo a alocar, busca de rubricas e deduções dentro da rubrica', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    const busca = await screen.findByRole('search', { name: 'Buscar rubricas' })
    expect(within(busca).getByRole('searchbox', { name: 'Buscar rubrica' })).toBeInTheDocument()
    // orçado 1.200.000 − (400.000 + 250.000 + 120.000) = 430.000 (as rubricas chegam depois da aba abrir)
    expect(await screen.findByText(/430\.000,00/)).toBeInTheDocument()
    expect(await screen.findByText('NF 1234')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Editar dedução de/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nova dedução em Reagentes' })).toBeInTheDocument()
  })

  it('a busca de rubricas filtra os cartões', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.type(await screen.findByRole('searchbox', { name: 'Buscar rubrica' }), 'reagentes')
    expect(screen.getByRole('button', { name: 'Editar Reagentes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar Equipamentos de bancada' })).not.toBeInTheDocument()
  })

  it('planejamento físico: metas e etapas têm editar; os "+" de criar não se repetem nas linhas', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    expect(await screen.findByText('Meta 1 — Coleta e triagem de amostras')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar Meta 1 — Coleta e triagem de amostras' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar Etapa 1 — Expedições de coleta' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Nova etapa em / })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Novo produto em / })).not.toBeInTheDocument()
    // um só conjunto de "+", no canto
    for (const nome of ['Nova meta', 'Nova etapa', 'Novo produto']) {
      expect(screen.getAllByRole('button', { name: nome })).toHaveLength(1)
    }
  })

  it('planejamento físico: cada meta e etapa da lista mostra o seu status', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    const meta1 = (await screen.findByRole('button', { name: 'Meta 1 — Coleta e triagem de amostras' })).parentElement
    expect(within(meta1).getByText('Concluída')).toBeInTheDocument()
    const meta2 = screen.getByRole('button', { name: 'Meta 2 — Caracterização dos compostos' }).parentElement
    expect(within(meta2).getByText('Em Andamento')).toBeInTheDocument()
    const etapa = screen.getByRole('button', { name: 'Etapa 1 — Ensaios de atividade' }).parentElement
    expect(within(etapa).getByText('Em Andamento')).toBeInTheDocument()
  })

  it('planejamento físico: a meta abre uma visão detalhada com objetivo, situação e contagens', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    const meta = await screen.findByRole('button', { name: /Meta 1 — Coleta e triagem de amostras/, expanded: false })
    await usuario.click(meta)
    expect(meta).toHaveAttribute('aria-expanded', 'true')
    const painel = document.getElementById(meta.getAttribute('aria-controls'))
    expect(within(painel).getByText('Reunir a coleção inicial de extratos.')).toBeInTheDocument()
    expect(within(painel).getByText('Concluída')).toBeInTheDocument()
    expect(within(painel).getByText('Protocolo de extração validado')).toBeInTheDocument()
    await usuario.click(meta)
    expect(document.getElementById(meta.getAttribute('aria-controls'))).toBeNull()
  })

  it('planejamento físico: a etapa mostra responsável, prazos, ações, justificativa e produtos', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    await usuario.click(await screen.findByRole('button', { name: 'Etapa 1 — Expedições de coleta', expanded: false }))
    const painel = document.getElementById('detalhe-e1')
    expect(within(painel).getByText('Marina Albuquerque')).toBeInTheDocument()
    expect(within(painel).getByText('01/03/2025 a 30/06/2025')).toBeInTheDocument()
    expect(within(painel).getByText('05/03/2025 a 10/07/2025')).toBeInTheDocument()
    expect(within(painel).getByText(/Planejar rotas/)).toBeInTheDocument()
    expect(within(painel).getByText('Chuvas atrasaram a última expedição.')).toBeInTheDocument()
    expect(within(painel).getByText('Nenhum produto.')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Etapa 1 — Ensaios de atividade', expanded: false }))
    expect(within(document.getElementById('detalhe-e3')).getByText('Relatório de bioprospecção')).toBeInTheDocument()
  })

  it('os "+" do canto abrem os formulários de meta (do projeto), etapa e produto', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    await usuario.click(await screen.findByRole('button', { name: 'Nova meta' }))
    expect(localAtual()).toBe('/metas/novo?projetoId=p1')
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Nova etapa' }))
    expect(localAtual()).toBe('/etapas/novo')
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Novo produto' }))
    expect(localAtual()).toBe('/produtos/novo')
  })

  it('cada ✎ leva à tela de edição certa, guardando de onde veio', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    await usuario.click(await screen.findByRole('button', { name: 'Editar Meta 1 — Coleta e triagem de amostras' }))
    expect(localAtual()).toBe('/metas/m1/editar')
    // voltar (cancelar sem alterações) devolve à aba de onde saiu
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(await screen.findByText('Meta 1 — Coleta e triagem de amostras')).toBeInTheDocument()
    expect(localAtual()).toBe('/projetos/p1?aba=plano')
  })

  it('nova rubrica abre com o projeto preenchido na URL', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.click(await screen.findByRole('button', { name: 'Nova rubrica' }))
    expect(localAtual()).toBe('/rubricas/novo?projetoId=p1')
  })

  it('projeto inexistente mostra "Projeto não encontrado"', async () => {
    renderizarNaRota(rotas, '/projetos/nao-existe')
    expect(await screen.findByText('Projeto não encontrado')).toBeInTheDocument()
  })
})
