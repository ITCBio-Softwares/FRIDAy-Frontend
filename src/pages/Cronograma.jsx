import { useEffect, useMemo, useRef, useState } from 'react'
import Gantt from 'frappe-gantt'
import 'frappe-gantt/dist/frappe-gantt.css'
import { rotuloProjeto } from '../data/dados'
import { useGantt, useProjetos } from '../hooks/useDados'
import { Carregando, ErroCarga } from '../components/Estados'

// Gráfico de Gantt (biblioteca frappe-gantt) desenhado dentro de um <div>. Só esta página o usa.
function GanttChart({ tasks, viewMode = 'Month' }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.innerHTML = ''
    if (tasks.length > 0) new Gantt(container, tasks, { view_mode: viewMode })
    // frappe-gantt não tem destroy(): limpar o DOM evita gráfico antigo sobrando
    return () => {
      container.innerHTML = ''
    }
  }, [tasks, viewMode])

  return <div ref={containerRef} />
}

export default function Cronograma() {
  const [escolhido, setEscolhido] = useState(null)
  const projetosQ = useProjetos()
  const ganttQ = useGantt()

  const projetos = projetosQ.data ?? []
  const gantt = ganttQ.data ?? []
  // Enquanto ninguém escolheu, mostra o primeiro projeto da lista.
  const projetoAtivo = escolhido ?? projetos[0]?.id ?? null
  // memoizado: o GanttChart redesenha o SVG sempre que a referência do array muda
  const tarefas = useMemo(
    () => (ganttQ.data ?? []).filter((t) => t.projetoId === projetoAtivo),
    [ganttQ.data, projetoAtivo]
  )

  return (
    <div className="mx-auto max-w-[1600px]">
      {projetosQ.isPending ? (
        <Carregando texto="Carregando projetos…" />
      ) : projetosQ.isError ? (
        <ErroCarga erro={projetosQ.error} aoTentarNovamente={projetosQ.refetch} />
      ) : projetos.length === 0 ? (
        <p className="mb-4 text-sm text-[var(--color-muted-4)]">Nenhum projeto disponível.</p>
      ) : (
        <div className="mb-4 flex flex-wrap gap-2">
          {projetos.map((p) => (
            <button
              key={p.id}
              onClick={() => setEscolhido(p.id)}
              aria-pressed={projetoAtivo === p.id}
              className="rounded-full border border-[var(--color-border)] px-4 py-2 font-medium"
              style={{
                background: projetoAtivo === p.id ? 'var(--color-accent)' : 'var(--color-surface)',
                color: projetoAtivo === p.id ? '#fff' : 'var(--color-muted-1)',
              }}
            >
              {rotuloProjeto(p)}
            </button>
          ))}
        </div>
      )}

      <section className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-white p-5">
        {ganttQ.isPending ? (
          <Carregando texto="Carregando cronograma…" />
        ) : ganttQ.isError ? (
          <ErroCarga erro={ganttQ.error} aoTentarNovamente={ganttQ.refetch} />
        ) : tarefas.length === 0 ? (
          <p className="text-sm text-[var(--color-muted-4)]">
            {gantt.length === 0
              ? 'Nenhuma meta ou etapa cadastrada ainda.'
              : 'Nenhuma meta ou etapa cadastrada para este projeto.'}
          </p>
        ) : (
          <GanttChart tasks={tarefas} />
        )}
      </section>
    </div>
  )
}
