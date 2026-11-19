import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Route } from 'react-router-dom'
import AlertasModal from '../../components/AlertasModal'
import { servicos } from '../../api/servicos'
import { gravarSessao } from '../../api/sessao'
import { renderizarNaRota } from '../suporte/utilitarios'
import { tabelas } from '../../api/mock/crud'
import Historico from '../../pages/Historico'

const rotas = [
  <Route key="a" path="/inicio" element={<AlertasModal aoFechar={() => {}} />} />,
  <Route key="h" path="/historico" element={<Historico />} />,
]
const logar = () =>
  gravarSessao({
    token: 'mock-token-u1',
    usuario: { id: 'u1', nome: 'Gabriela', email: 'g@x.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' },
  })

const comStatus = async (status, fazer) => {
  const original = servicos.notificacoes.statusDaRotina
  servicos.notificacoes.statusDaRotina = status
  try {
    await fazer()
  } finally {
    servicos.notificacoes.statusDaRotina = original
  }
}

describe('rotina diária de alertas (agendador)', () => {
  it('a janela de alertas mostra o horário e a última verificação', async () => {
    logar()
    renderizarNaRota(rotas, '/inicio')
    expect(await screen.findByText(/verificados todo dia às 07:00/)).toBeInTheDocument()
    expect(screen.getByText(/Última verificação: \d{2}\/\d{2}\/\d{4} às 07:00 \(2 alertas\)/)).toBeInTheDocument()
  })

  it('avisa quando o agendador está desligado neste servidor', async () => {
    logar()
    await comStatus(
      async () => ({ agendadorAtivo: false, horario: '07:00', fuso: 'America/Sao_Paulo', ultimaExecucao: null }),
      async () => {
        renderizarNaRota(rotas, '/inicio')
        expect(await screen.findByText(/verificação diária automática de prazos e pagamentos está desligada/)).toBeInTheDocument()
      }
    )
  })

  it('ligado mas ainda sem execução', async () => {
    logar()
    await comStatus(
      async () => ({ agendadorAtivo: true, horario: '08:30', fuso: 'America/Sao_Paulo', ultimaExecucao: null }),
      async () => {
        renderizarNaRota(rotas, '/inicio')
        expect(await screen.findByText(/todo dia às 08:30\. Ainda não rodou neste servidor/)).toBeInTheDocument()
      }
    )
  })

  it('servidor sem a rota (versão antiga): o rodapé some e a janela continua funcionando', async () => {
    logar()
    await comStatus(
      () => Promise.reject(new Error('Not Found')),
      async () => {
        renderizarNaRota(rotas, '/inicio')
        expect(await screen.findByRole('heading', { name: 'Alertas' })).toBeInTheDocument()
        expect(screen.queryByText(/verificados todo dia/)).not.toBeInTheDocument()
      }
    )
  })

  it('o histórico mostra "Rotina de alertas" para a ação EXECUTAR_ROTINA', async () => {
    tabelas.logs.push({
      id: 'log-rotina',
      ocorridoEm: '2026-09-06T07:00:03',
      usuarioId: null,
      usuarioNome: null,
      acao: 'EXECUTAR_ROTINA',
      entidade: 'ROTINA',
      entidadeId: null,
      descricao: 'Rotina diária de alertas de 06/09/2026: 2 alerta(s) disparado(s).',
      ipOrigem: null,
    })
    renderizarNaRota(rotas, '/historico')
    expect(await screen.findByText(/Rotina diária de alertas de 06\/09\/2026/)).toBeInTheDocument()
    expect(screen.queryByText('EXECUTAR_ROTINA')).not.toBeInTheDocument()
  })
})
