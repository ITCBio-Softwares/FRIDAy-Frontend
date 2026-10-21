// Contagem de requisições GET ao backend falso ao carregar as telas mais pesadas. Serve para medir o efeito
// das otimizações de cache e de filtro no servidor e para acusar regressões (os tetos ficam no fim do trabalho).
import { describe, it, vi, afterEach, beforeEach } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import * as handler from '../api/mock/handler'
import Dashboard from '../pages/Dashboard'
import ProjetoDetalhe from '../pages/ProjetoDetalhe'
import ConsultaDeducoes from '../pages/ConsultaDeducoes'
import { renderizarNaRota } from './suporte/utilitarios'

const rotas = [
  <Route key="d" path="/dashboard" element={<Dashboard />} />,
  <Route key="p" path="/projetos/:id" element={<ProjetoDetalhe />} />,
  <Route key="l" path="/projetos" element={<div>Lista</div>} />,
  <Route key="c" path="/consulta-financeira/deducoes" element={<ConsultaDeducoes />} />,
]

let gets
beforeEach(() => {
  gets = []
  const original = handler.tratar
  vi.spyOn(handler, 'tratar').mockImplementation((metodo, caminho, corpo) => {
    if (metodo === 'GET') gets.push(caminho)
    return original(metodo, caminho, corpo)
  })
})
afterEach(() => vi.restoreAllMocks())

// Espera as consultas terminarem: nenhuma chamada nova por algumas voltas seguidas.
async function esperarQuieto() {
  let estavel = 0
  let anterior = -1
  while (estavel < 4) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25))
    })
    estavel = gets.length === anterior ? estavel + 1 : 0
    anterior = gets.length
  }
  return gets.length
}

const relatar = (tela, total) => process.stdout.write(`DESEMPENHO ${tela}: ${total} GET\n`)

describe('requisições GET por tela', () => {
  it('Dashboard', async () => {
    renderizarNaRota(rotas, '/dashboard')
    await screen.findByText('Saldo global')
    relatar('Dashboard', await esperarQuieto())
  })

  it('detalhe do projeto: Visão Geral', async () => {
    renderizarNaRota(rotas, '/projetos/p1')
    await screen.findByText('Orçamento do projeto')
    relatar('Projeto / Visão Geral', await esperarQuieto())
  })

  it('detalhe do projeto: Orçamento', async () => {
    renderizarNaRota(rotas, '/projetos/p1?aba=financeiro')
    await screen.findByText(/Saldo a alocar/)
    relatar('Projeto / Orçamento', await esperarQuieto())
  })

  it('Consulta de Deduções', async () => {
    renderizarNaRota(rotas, '/consulta-financeira/deducoes')
    await waitFor(() => screen.getAllByRole('article'))
    relatar('Consulta de Deduções', await esperarQuieto())
  })

  it('formulário de nova dedução', async () => {
    renderizarNaRota(rotas, '/deducoes/novo')
    const campo = await screen.findByRole('combobox', { name: 'Rubrica e etapa' })
    await waitFor(() => expectOpcoes(campo))
    relatar('Nova dedução', await esperarQuieto())
  })

  it('salvar uma rubrica (valor total alterado)', async () => {
    const { usuario } = renderizarNaRota(rotas, '/rubricas/rub-equip/editar')
    const valor = await screen.findByRole('textbox', { name: /Valor total da rubrica/ })
    await esperarQuieto()
    await usuario.clear(valor)
    await usuario.type(valor, '300000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    const antes = gets.length
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Detalhe do projeto', {}, { timeout: 100 }).catch(() => null)
    await esperarQuieto()
    relatar('Salvar rubrica', gets.length - antes)
  })
})

function expectOpcoes(campo) {
  if (![...campo.options].some((o) => o.textContent.includes('Equipamentos'))) throw new Error('opções ainda não carregaram')
}
