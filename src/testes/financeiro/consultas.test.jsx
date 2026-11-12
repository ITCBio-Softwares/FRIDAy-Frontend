import { describe, expect, it } from 'vitest'
import { screen, within, fireEvent, waitFor } from '@testing-library/react'
import { Navigate, Route, useLocation } from 'react-router-dom'
import ConsultaFinanceira from '../../pages/consulta/ConsultaFinanceira'
import ConsultaDeducoes from '../../pages/consulta/ConsultaDeducoes'
import ConsultaRubricas from '../../pages/consulta/ConsultaRubricas'
import { localAtual, renderizarNaRota, textoDaPlanilha } from '../suporte/utilitarios'

describe('ConsultaFinanceira', () => {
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
      expect(screen.getByRole('link', { name: /Lançamentos/ })).toHaveAttribute('href', '/consulta-financeira/deducoes')
      expect(screen.getByRole('link', { name: /Rubricas/ })).toHaveAttribute('href', '/consulta-financeira/rubricas')
    })

    it('escolher "Lançamentos" abre a consulta de lançamentos, com o caminho de volta', async () => {
      const { usuario } = renderizarNaRota(rotas, '/consulta-financeira')
      await usuario.click(screen.getByRole('link', { name: /Lançamentos/ }))
      expect(await screen.findByRole('heading', { name: 'Consulta de Lançamentos' })).toBeInTheDocument()
      await usuario.click(screen.getByRole('link', { name: 'Consulta Financeira' }))
      expect(localAtual()).toBe('/consulta-financeira')
    })

    it('a URL antiga /deducoes leva à nova, mantendo os filtros', async () => {
      renderizarNaRota(rotas, '/deducoes?de=2026-03-01&ate=2026-03-31')
      expect(await screen.findByRole('heading', { name: 'Consulta de Lançamentos' })).toBeInTheDocument()
      expect(localAtual()).toBe('/consulta-financeira/deducoes?de=2026-03-01&ate=2026-03-31')
    })
  })

  describe('Consulta de Rubricas', () => {
    it('lista as rubricas com aprovado, gasto, saldo e a conta (a do projeto quando a rubrica não tem)', async () => {
      renderizarNaRota(rotas, '/consulta-financeira/rubricas')
      const reagentes = (await screen.findAllByRole('article')).find((a) => within(a).queryByRole('heading', { name: 'Reagentes' }))
      expect(reagentes).toHaveTextContent('PROJ-01')
      expect(reagentes).toHaveTextContent('CARCINI-BNB')
      expect(reagentes).not.toHaveTextContent('herdada')
      expect(reagentes).toHaveTextContent(/250\.000,00/) // aprovado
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
      daConta.forEach((c) => expect(c).toHaveTextContent('SOLAR-EPESA'))
      await usuario.selectOptions(screen.getByLabelText('Conta'), '')

      await usuario.type(screen.getByRole('searchbox', { name: 'Buscar rubrica' }), 'reagentes')
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      expect(localAtual()).toBe('/consulta-financeira/rubricas?q=reagentes')
    })
  })
})

describe('ConsultaDeducoes', () => {
  const rotas = [<Route key="d" path="/deducoes" element={<ConsultaDeducoes />} />]

  // Fixtures (src/api/mock/fixtures.js): d1 = Reagentes/PROJ-01/BNB, R$ 48.500, 10/06/2025, "NF 1234".
  //                                      d2 = Insumos de fermentação/PROJ-02/FACEPE, R$ 90.000, 15/07/2025, "NF 2210".
  // + 26 deduções do seed_financeiro_mock (ded-001..ded-026, todas de 2026 — depois de d1/d2 na ordenação por
  // data): 28 deduções no total agora. A mais recente é ded-026 (08/10/2026) e a segunda é ded-018 (30/09/2026).
  describe('Consulta de Lançamentos', () => {
    it('mostra um cartão por dedução, com rubrica, projeto, financiador e NF; ordenado por mais recente', async () => {
      renderizarNaRota(rotas, '/deducoes')
      const cartoes = await screen.findAllByRole('article')
      expect(cartoes).toHaveLength(28)
      expect(screen.getByText('28 de 28 lançamentos')).toBeInTheDocument()

      // mais recente (08/10/2026) primeiro
      expect(within(cartoes[0]).getByText(/40\.000,00/)).toBeInTheDocument()
      expect(within(cartoes[0]).getByText(/Insumos Químicos e Testes Rápidos/)).toBeInTheDocument()
      expect(within(cartoes[0]).getByText('BNB')).toBeInTheDocument()
      expect(within(cartoes[0]).getByText('NF: NF-1190-AGROQUIM')).toBeInTheDocument()

      expect(within(cartoes[1]).getByText(/18\.750,00/)).toBeInTheDocument()
      expect(within(cartoes[1]).getByText(/Bolsas de Pesquisadores Especialistas em Smart Grids/)).toBeInTheDocument()
      expect(within(cartoes[1]).getByText('EPESA')).toBeInTheDocument()
    })

    it('a busca encontra pela nota fiscal, pela rubrica ou pela observação', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')
      await usuario.type(screen.getByRole('searchbox', { name: 'Buscar lançamento' }), 'NF 1234')
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      expect(screen.getByText('1 de 28 lançamentos')).toBeInTheDocument()
      expect(localAtual()).toBe('/deducoes?q=NF+1234')
    })

    it('filtra por projeto e por financiador', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')

      await usuario.selectOptions(screen.getByLabelText('Projeto'), 'p1')
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      // "Reagentes" aparece duas vezes no cartão (nome da rubrica e na observação "Reagentes — Fornecedor Alfa Ltda.").
      expect(screen.getAllByText(/Reagentes/).length).toBeGreaterThan(0)

      await usuario.selectOptions(screen.getByLabelText('Projeto'), '')
      await usuario.selectOptions(screen.getByLabelText('Financiador'), 'f2')
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      expect(within(screen.getByRole('article')).getByText(/Insumos de fermentação/)).toBeInTheDocument()
    })

    it('filtra por conta, etapa e rubrica', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      const total = (await screen.findAllByRole('article')).length

      // Conta: só as deduções de rubricas cuja conta (a da rubrica ou a do projeto) é a escolhida
      await usuario.selectOptions(screen.getByLabelText('Conta'), 'cta-epesa')
      const daConta = await screen.findAllByRole('article')
      expect(daConta.length).toBeGreaterThan(0)
      expect(daConta.length).toBeLessThan(total)
      daConta.forEach((c) => expect(c).toHaveTextContent('SOLAR-EPESA'))
      await usuario.selectOptions(screen.getByLabelText('Conta'), '')

      // Etapa: pelo número da etapa financeira
      await usuario.selectOptions(screen.getByLabelText('Etapa'), '2')
      const daEtapa = await screen.findAllByRole('article')
      daEtapa.forEach((c) => expect(c).toHaveTextContent('Etapa 2'))
      await usuario.selectOptions(screen.getByLabelText('Etapa'), '')

      // Rubrica: uma rubrica específica
      await usuario.selectOptions(screen.getByLabelText('Rubrica'), 'rub-bolsas')
      const daRubrica = await screen.findAllByRole('article')
      expect(daRubrica.length).toBeGreaterThan(0)
      daRubrica.forEach((c) => expect(c).toHaveTextContent('Bolsas de Pesquisa'))
    })

    it('filtra por status financeiro', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')

      // ded-014 (EXEMPLO-3ETAPAS, R$ 12.000) é a única A_PAGAR do seed_financeiro_mock; as outras 27 são PAGO.
      await usuario.selectOptions(screen.getByLabelText('Status'), 'A_PAGAR')
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      expect(screen.getByText(/12\.000,00/)).toBeInTheDocument()

      await usuario.selectOptions(screen.getByLabelText('Status'), 'PAGO')
      expect(await screen.findAllByRole('article')).toHaveLength(27)
    })

    it('filtra por faixa de valor e por período', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')

      // ded-019 (SOLAR-EPESA, R$ 225.000) é a única dedução acima de 200.000 no conjunto todo.
      await usuario.type(screen.getByLabelText('Valor de (R$)'), '200000')
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      expect(screen.getByText(/225\.000,00/)).toBeInTheDocument()
      await usuario.clear(screen.getByLabelText('Valor de (R$)'))

      fireEvent.change(screen.getByLabelText('Data até'), { target: { value: '2025-06-30' } })
      expect(await screen.findAllByRole('article')).toHaveLength(1)
      expect(screen.getByText(/48\.500,00/)).toBeInTheDocument()
    })

    it('ordenar por "Mais antigas" inverte a ordem padrão', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      const cartoes1 = await screen.findAllByRole('article')
      expect(within(cartoes1[0]).getByText(/40\.000,00/)).toBeInTheDocument() // padrão: mais recente primeiro (ded-026)

      await usuario.selectOptions(screen.getByLabelText('Ordenar por'), 'data_asc')
      const cartoes2 = await screen.findAllByRole('article')
      expect(within(cartoes2[0]).getByText(/48\.500,00/)).toBeInTheDocument() // mais antiga: d1
    })

    it('"Limpar filtros" devolve a lista inteira, mas mantém a ordenação escolhida', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')
      await usuario.selectOptions(screen.getByLabelText('Ordenar por'), 'valor_asc')
      await usuario.type(screen.getByRole('searchbox', { name: 'Buscar lançamento' }), 'NF 1234')
      expect(await screen.findAllByRole('article')).toHaveLength(1)

      await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
      expect(await screen.findAllByRole('article')).toHaveLength(28)
      expect(screen.getByLabelText('Ordenar por')).toHaveValue('valor_asc')
    })

    it('"Editar" num cartão leva à edição daquela dedução', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')
      // Filtra por PROJ-02 pra isolar d2 (há outra dedução de R$ 90.000 — ded-015 — entre as 28 agora).
      await usuario.selectOptions(screen.getByLabelText('Projeto'), 'p2')
      await screen.findAllByRole('article')
      await usuario.click(screen.getByRole('button', { name: /Editar lançamento de.*90\.000,00/ }))
      expect(localAtual()).toBe('/deducoes/d2/editar')
    })

    it('"Novo lançamento" abre o formulário de criação', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')
      await usuario.click(screen.getByRole('button', { name: 'Novo lançamento' }))
      expect(localAtual()).toBe('/deducoes/novo')
    })

    it('com poucas deduções (menos de 50), a paginação não aparece', async () => {
      renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')
      expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument()
    })

    it('exportar gera uma planilha só com as deduções filtradas', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes')
      await screen.findAllByRole('article')
      await usuario.selectOptions(screen.getByLabelText('Projeto'), 'p1')
      expect(await screen.findAllByRole('article')).toHaveLength(1)

      const blobs = []
      const original = URL.createObjectURL
      URL.createObjectURL = (b) => {
        blobs.push(b)
        return 'blob:teste'
      }
      try {
        await usuario.click(screen.getByRole('button', { name: 'Exportar lançamentos filtrados' }))
        await waitFor(() => expect(blobs).toHaveLength(1))
        const texto = await textoDaPlanilha(blobs[0])
        expect(texto).toContain('NF 1234') // d1, da rubrica Reagentes (PROJ-01)
        expect(texto).not.toContain('NF 2210') // d2, do PROJ-02
      } finally {
        URL.createObjectURL = original
      }
    })
  })
})
