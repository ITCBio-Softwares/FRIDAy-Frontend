import { useState } from 'react'
import { projetos, gantt } from '../data/dados'
import GanttChart from '../components/GanttChart'

export default function Cronograma() {
  const [projetoAtivo, setProjetoAtivo] = useState(projetos[0]?.id ?? null)
  const tarefas = gantt.filter((t) => t.projetoId === projetoAtivo)

  return (
    <div className="mx-auto max-w-[1600px]">
      {projetos.length === 0 ? (
        <p className="mb-4 text-sm text-[var(--color-muted-4)]">Nenhum projeto disponível.</p>
      ) : (
        <div className="mb-4 flex flex-wrap gap-2">
          {projetos.map((p) => (
            <button
              key={p.id}
              onClick={() => setProjetoAtivo(p.id)}
              className="rounded-full border border-[var(--color-border)] px-4 py-2 font-medium"
              style={{
                background: projetoAtivo === p.id ? 'var(--color-accent)' : '#fff',
                color: projetoAtivo === p.id ? '#fff' : 'var(--color-muted-1)',
              }}
            >
              {p.id}
            </button>
          ))}
        </div>
      )}

      <section className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-white p-5">
        {tarefas.length === 0 ? (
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
