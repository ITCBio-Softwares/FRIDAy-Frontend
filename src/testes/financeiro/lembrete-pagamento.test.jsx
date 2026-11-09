import { describe, expect, it } from 'vitest'
import { screen, fireEvent, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import ConsultaDeducoes from '../../pages/consulta/ConsultaDeducoes'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

const rotas = [<Route key="d" path="/consulta-financeira/deducoes" element={<ConsultaDeducoes />} />]

const daquiADias = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Fixtures: ded-014 (R$ 12.000, a pagar, sem lembrete) e ded-015 (R$ 90.000, pago).
describe('lembrete de pagamento no lançamento', () => {
  describe('formulário', () => {
    it('com situação "a pagar" mostra a data prevista e o lembrete; com "pago" os dois somem', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes/novo')
      expect(await screen.findByLabelText(/Data prevista de pagamento/)).toBeInTheDocument()
      expect(screen.getByRole('checkbox', { name: /Lembrar do pagamento/ })).not.toBeChecked()

      await usuario.selectOptions(screen.getByRole('combobox', { name: /Situação financeira/ }), 'PAGO')
      expect(screen.queryByLabelText(/Data prevista de pagamento/)).not.toBeInTheDocument()
      expect(screen.queryByRole('checkbox', { name: /Lembrar do pagamento/ })).not.toBeInTheDocument()
    })

    it('lembrar sem data prevista é recusado, com a mesma regra do Backend', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes/novo')
      await usuario.click(await screen.findByRole('checkbox', { name: /Lembrar do pagamento/ }))
      await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
      expect(await screen.findByText('Para lembrar do pagamento, informe a data prevista')).toBeInTheDocument()
    })

    it('data prevista anterior a hoje é recusada', async () => {
      const { usuario } = renderizarNaRota(rotas, '/deducoes/novo')
      await usuario.click(await screen.findByRole('checkbox', { name: /Lembrar do pagamento/ }))
      fireEvent.change(screen.getByLabelText(/Data prevista de pagamento/), { target: { value: daquiADias(-3) } })
      await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
      expect(await screen.findByText('A data prevista não pode ser anterior a hoje')).toBeInTheDocument()
    })
  })

  describe('consulta de lançamentos: atalho "Criar lembrete de pagamento"', () => {
    it('só os lançamentos a pagar e sem lembrete têm o atalho', async () => {
      renderizarNaRota(rotas, '/consulta-financeira/deducoes')
      await screen.findAllByRole('article')
      expect(screen.getByRole('button', { name: /Criar lembrete de pagamento do lançamento de.*12\.000,00/ })).toBeInTheDocument()
      // ded-015 está pago: nenhum atalho para os R$ 90.000
      expect(screen.queryByRole('button', { name: /Criar lembrete de pagamento do lançamento de.*90\.000,00/ })).not.toBeInTheDocument()
    })

    it('o atalho abre a edição com o lembrete já marcado; ao informar a data e salvar, grava e volta mostrando o lembrete', async () => {
      const { usuario } = renderizarNaRota(rotas, '/consulta-financeira/deducoes')
      await screen.findAllByRole('article')
      await usuario.click(screen.getByRole('button', { name: /Criar lembrete de pagamento do lançamento de.*12\.000,00/ }))
      expect(localAtual()).toBe('/deducoes/ded-014/editar')
      expect(await screen.findByRole('checkbox', { name: /Lembrar do pagamento/ })).toBeChecked() // veio marcado, ainda não salvo

      const data = daquiADias(10)
      fireEvent.change(screen.getByLabelText(/Data prevista de pagamento/), { target: { value: data } })
      await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
      await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' })) // confirmação

      await waitFor(async () => {
        const salvo = await servicos.deducoes.obter('ded-014')
        expect(salvo.lembrarPagamento).toBe(true)
        expect(salvo.dataPrevistaPagamento).toBe(data)
      })
      expect(await screen.findByText(/Lembrete de pagamento:/)).toBeInTheDocument()
      // com o lembrete criado, o atalho some desse cartão
      expect(screen.queryByRole('button', { name: /Criar lembrete de pagamento do lançamento de.*12\.000,00/ })).not.toBeInTheDocument()
    })
  })
})
