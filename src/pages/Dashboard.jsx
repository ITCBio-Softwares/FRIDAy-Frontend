import { useState } from 'react'
import { instituicaoOpcoes } from '../data/dados'
import { useAlertas, useDashboard, useProjetos } from '../hooks/useDados'
import { ErroCarga } from '../components/Estados'
import StatusBackend from './dashboard/StatusBackend'
import PreviaProjetos from './dashboard/PreviaProjetos'
import PreviaAlertas from './dashboard/PreviaAlertas'
import CartaoValor from './dashboard/CartaoValor'
import GraficoFinanciadores from './dashboard/GraficoFinanciadores'
import GraficoSaldoRestante from './dashboard/GraficoSaldoRestante'
import GraficoEvolucao from './dashboard/GraficoEvolucao'
import GraficoNaturezaRubricas from './dashboard/GraficoNaturezaRubricas'

const TODOS = 'todos' // aba "Todos" (todas as instituições)

// Dashboard Executivo: abas por instituição executora (ITCBIO, UFPE, enum fixo do backend), prévias de
// projetos e alertas, os dois números principais e os gráficos. Cada bloco está em `pages/dashboard/`.
export default function Dashboard() {
  const [escolhido, setEscolhido] = useState(TODOS)
  const projetosQ = useProjetos()
  const alertasQ = useAlertas()

  const instituicaoAtiva = instituicaoOpcoes.find((i) => i.valor === escolhido) ?? null
  const dashQ = useDashboard(instituicaoAtiva?.valor)
  const dash = dashQ.data

  const projetos = (projetosQ.data ?? []).filter((p) => !instituicaoAtiva || p.instituicao === instituicaoAtiva.valor)

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-end gap-0.5">
          {[{ valor: TODOS, rotulo: 'Todos' }, ...instituicaoOpcoes].map((i) => {
            const ativa = (instituicaoAtiva?.valor ?? TODOS) === i.valor
            return (
              <button
                key={i.valor}
                onClick={() => setEscolhido(i.valor)}
                aria-pressed={ativa}
                className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-5 py-2.5 font-medium ${
                  ativa ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-3)]'
                }`}
              >
                {i.rotulo}
              </button>
            )
          })}
        </div>
        <StatusBackend />
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <PreviaProjetos consulta={projetosQ} projetos={projetos} />
        <PreviaAlertas consulta={alertasQ} alertas={alertasQ.data ?? []} />
      </div>

      {dashQ.isError && <ErroCarga erro={dashQ.error} aoTentarNovamente={dashQ.refetch} />}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <CartaoValor valor={dash?.saldoGlobal} rotulo="Saldo global" />
        <CartaoValor valor={dash?.totalExecutado} rotulo="Total executado" />
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[310px_1fr]">
        <GraficoFinanciadores dados={dash?.distribuicaoFinanciadores ?? []} />
        <GraficoSaldoRestante
          execucaoPorProjeto={dash?.execucaoPorProjeto ?? []}
          saldoPorCategoria={dash?.saldoPorCategoria ?? {}}
          projetos={projetos}
        />
      </div>

      <GraficoEvolucao
        visaoGeral={{ dados: dash?.deducoesPorMes?.dados ?? [], categorias: dash?.deducoesPorMes?.categorias ?? [] }}
        porProjeto={dash?.deducoesPorMes?.porProjeto ?? {}}
        projetos={projetos}
      />

      <GraficoNaturezaRubricas dados={dash?.rubricasPorNatureza?.dados ?? []} naturezas={dash?.rubricasPorNatureza?.naturezas ?? []} />
    </div>
  )
}