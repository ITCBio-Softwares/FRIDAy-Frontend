import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ProjetoDetalhe from '../../pages/projeto/ProjetoDetalhe'
import { localAtual, renderizarNaRota, textoDaPlanilha } from '../suporte/utilitarios'

const rotas = [
  <Route key="d" path="/projetos/:id" element={<ProjetoDetalhe />} />,
  <Route key="l" path="/projetos" element={<div>Lista</div>} />,
]

describe('Detalhe do projeto', () => {
  it('visão geral: título, financiador, instituição, status, orçamento, botão editar e limiares', async () => {
    renderizarNaRota(rotas, '/projetos/p1')
    expect(await screen.findByText('PROJ-01')).toBeInTheDocument()
    expect(screen.getByText('Banco do Nordeste do Brasil')).toBeInTheDocument()
    expect(screen.getByText('Instituição:')).toBeInTheDocument()
    expect(screen.getByText('UFPE')).toBeInTheDocument()
    expect(screen.getByText('Em Execução')).toBeInTheDocument()
    expect(screen.getByText('Valor aprovado:')).toBeInTheDocument()
    expect(screen.getByText(/1\.200\.000,00/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar PROJ-01' })).toBeInTheDocument()
    // Os limiares vêm de uma consulta à parte (GET /limiares?projeto_id=), não embutidos no projeto: esperam.
    expect(await screen.findByText('Orçamento do projeto')).toBeInTheDocument()
    expect(screen.getByText('Atenção Orçamentária')).toBeInTheDocument()
  })

  it('a aba escolhida fica na URL e a aba inválida cai na visão geral', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await screen.findByText('PROJ-01')
    await usuario.click(screen.getByRole('tab', { name: 'Orçamento' }))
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

  it('Painel de Risco: uma barra por elemento com limiar, com o nome do limiar na linha pontilhada', async () => {
    renderizarNaRota(rotas, '/projetos/p1')
    const painel = await screen.findByRole('region', { name: 'Painel de Risco' })
    // p1 (fixtures): 2 limiares de orçamento do projeto (mesma barra), 1 de cronograma do projeto,
    // 1 da rubrica Reagentes (r2) e 1 da meta Caracterização dos compostos (m2) — 4 barras ao todo.
    // Os limiares vêm de uma consulta à parte (GET /limiares?projeto_id=), não embutidos no projeto: esperam.
    expect(await within(painel).findByText('Orçamento do projeto')).toBeInTheDocument()
    expect(within(painel).getByText('Cronograma do projeto')).toBeInTheDocument()
    // Os títulos de rubrica/meta dependem de listas carregadas à parte (useRubricasDoProjeto/useMetas): esperam.
    expect(await within(painel).findByText('Reagentes')).toBeInTheDocument()
    expect(await within(painel).findByText('Caracterização dos compostos')).toBeInTheDocument()
    expect(within(painel).getByText('Atenção Orçamentária')).toBeInTheDocument()
    expect(within(painel).getByText('Crítico Orçamentário')).toBeInTheDocument()
    expect(within(painel).getByText('Rubrica quase no limite')).toBeInTheDocument()
    expect(within(painel).getByText('Meta em risco de atraso')).toBeInTheDocument()
  })

  it('Painel de Risco: "Editar limiares" abre o modal com os limiares do projeto e a área de Novo limiar', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1')
    await screen.findByText('Painel de Risco')
    await usuario.click(screen.getByRole('button', { name: 'Editar limiares' }))
    const modal = await screen.findByRole('dialog', { name: 'Limiares de alerta' })
    expect(within(modal).getByDisplayValue('Atenção Orçamentária')).toBeInTheDocument()
    expect(within(modal).getByText('Novo limiar')).toBeInTheDocument()
    expect(within(modal).getByRole('combobox', { name: 'Caráter' })).toBeInTheDocument()
  })

  it('Painel de Risco: sem limiares, mostra o aviso em vez de barras', async () => {
    renderizarNaRota(rotas, '/projetos/p2')
    await screen.findByText('Painel de Risco')
    expect(screen.getByText('Nenhum limiar configurado.')).toBeInTheDocument()
  })

  it('aba inválida na URL mostra a visão geral', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=qualquer')
    expect(await screen.findByText('Painel de Risco')).toBeInTheDocument()
  })

  it('execução financeira: saldo a alocar e busca de rubricas; o cartão traz só nome, categoria, conta e dados financeiros', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    const busca = await screen.findByRole('search', { name: 'Buscar rubricas' })
    expect(within(busca).getByRole('searchbox', { name: 'Buscar rubrica' })).toBeInTheDocument()
    // aprovado 1.200.000 − (400.000 + 250.000 + 120.000) = 430.000 (as rubricas chegam depois da aba abrir)
    expect(await screen.findByText(/430\.000,00/)).toBeInTheDocument()
    const cartao = await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' })
    expect(within(cartao).getByText('Material de Consumo')).toBeInTheDocument()
    await waitFor(() => expect(cartao).toHaveTextContent(/Aprovado\s*R\$\s*250\.000,00/))
    expect(cartao).toHaveTextContent(/Lançado\s*R\$\s*48\.500,00/)
    expect(cartao).toHaveTextContent(/Pago\s*R\$\s*48\.500,00/)
    expect(cartao).toHaveTextContent(/Saldo\s*R\$\s*201\.500,00/)
    // as deduções e o "Novo lançamento" ficam dentro da rubrica (peek), não no cartão
    expect(within(cartao).queryByText('NF 1234')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Novo lançamento em Reagentes' })).not.toBeInTheDocument()
  })

  it('clicar no cartão (fora dos botões) abre o detalhe da rubrica em center peek', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.click(await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' }))

    const peek = await screen.findByRole('dialog', { name: 'Reagentes' })
    expect(within(peek).getByText('Material de Consumo')).toBeInTheDocument()
    expect(within(peek).getByText('Insumos Laboratoriais')).toBeInTheDocument()
    expect(within(peek).getByText(/12\.000,00/)).toBeInTheDocument() // gasto anterior
    expect(within(peek).getByText(/Compras acima de R\$ 5\.000/)).toBeInTheDocument()
    expect(within(peek).getByText('Lançamentos (1)')).toBeInTheDocument()
    expect(within(peek).getByText('NF 1234')).toBeInTheDocument()
    expect(within(peek).getByText(/48\.500,00/)).toBeInTheDocument()
  })

  it('Esc fecha o peek da rubrica sem navegar', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.click(await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' }))
    await screen.findByRole('dialog', { name: 'Reagentes' })
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Reagentes' })).not.toBeInTheDocument()
    expect(localAtual()).toBe('/projetos/p1?aba=financeiro')
  })

  it('o botão Editar do cartão não abre o peek (só o clique no corpo do cartão abre)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.click(await screen.findByRole('button', { name: 'Editar Reagentes' }))
    expect(screen.queryByRole('dialog', { name: 'Reagentes' })).not.toBeInTheDocument()
    expect(localAtual()).toBe('/rubricas/r2/editar')
  })

  it('"Editar rubrica" no peek leva ao formulário de edição', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.click(await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' }))
    const peek = await screen.findByRole('dialog', { name: 'Reagentes' })
    await usuario.click(within(peek).getByRole('button', { name: 'Editar rubrica' }))
    expect(localAtual()).toBe('/rubricas/r2/editar')
  })

  it('editar ou lançar dedução a partir do peek leva ao formulário certo', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await usuario.click(await screen.findByRole('button', { name: 'Ver detalhes da rubrica Reagentes' }))
    const peek = await screen.findByRole('dialog', { name: 'Reagentes' })
    await usuario.click(within(peek).getByRole('button', { name: /Editar lançamento de/ }))
    expect(localAtual()).toBe('/deducoes/d1/editar')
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
    expect(within(painel).getByText('Marina Albuquerque, Dr. André Santos')).toBeInTheDocument()
    expect(within(painel).getByText('01/03/2025 a 30/06/2025')).toBeInTheDocument()
    expect(within(painel).getByText('05/03/2025 a 10/07/2025')).toBeInTheDocument()
    expect(within(painel).getByText(/Planejar rotas/)).toBeInTheDocument()
    expect(within(painel).getByText('Chuvas atrasaram a última expedição.')).toBeInTheDocument()
    expect(within(painel).getByText('Nenhum produto.')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Etapa 1 — Ensaios de atividade', expanded: false }))
    expect(within(document.getElementById('detalhe-e3')).getByText('Relatório de bioprospecção')).toBeInTheDocument()
  })

  it('os "+" do canto abrem os formulários de meta, etapa e produto, já com o projeto', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    await usuario.click(await screen.findByRole('button', { name: 'Nova meta' }))
    expect(localAtual()).toBe('/metas/novo?projetoId=p1')
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Nova etapa' }))
    expect(localAtual()).toBe('/etapas/novo?projetoId=p1')
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Novo produto' }))
    expect(localAtual()).toBe('/produtos/novo?projetoId=p1')
  })

  it('planejamento físico: exporta o cronograma do projeto em 3 planilhas (metas, etapas, produtos)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/projetos/p1?aba=plano')
    await screen.findByText('Meta 1 — Coleta e triagem de amostras')
    const blobs = []
    const original = URL.createObjectURL
    URL.createObjectURL = (b) => {
      blobs.push(b)
      return 'blob:teste'
    }
    try {
      await usuario.click(screen.getByRole('button', { name: 'Exportar cronograma do projeto' }))
      await waitFor(() => expect(blobs).toHaveLength(1))
      const texto = await textoDaPlanilha(blobs[0])
      expect(texto).toContain('Coleta e triagem de amostras') // meta
      expect(texto).toContain('Relatório de bioprospecção') // produto
      expect(texto).toContain('Protocolo de extração validado') // produto
    } finally {
      URL.createObjectURL = original
    }
  })

  it('planejamento físico: o botão de exportar fica desabilitado sem metas, etapas nem produtos', async () => {
    renderizarNaRota(rotas, '/projetos/p3?aba=plano')
    expect(await screen.findByRole('button', { name: 'Exportar cronograma do projeto' })).toBeDisabled()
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

  it('visão geral: resume as etapas financeiras com situação e saldo', async () => {
    renderizarNaRota(rotas, '/projetos/prj-exemplo')
    expect(await screen.findByText('Etapas Financeiras')).toBeInTheDocument()
    expect(await screen.findByLabelText('Etapa 1: Encerrada')).toHaveTextContent(/Saldo/)
    expect(screen.getByLabelText(/^Etapa 3: /)).toHaveTextContent(/Aprovado/)
  })

  it('visão geral: executado, saldo e porcentagem vêm da rota de dados financeiros do projeto', async () => {
    renderizarNaRota(rotas, '/projetos/p1')
    // só a dedução paga de Reagentes (48.500) conta como executado; aprovado 1.200.000
    expect(await screen.findByText('Pago:')).toBeInTheDocument()
    expect(screen.getByText('Pago:').parentElement).toHaveTextContent(/48\.500,00 \(4,04%\)/)
    expect(screen.getByText('Saldo:').parentElement).toHaveTextContent(/1\.151\.500,00/)
  })
})
