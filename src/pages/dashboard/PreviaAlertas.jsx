import { corNivelAlerta, formatarData, nivelAlertaOpcoes, rotuloDe } from '../../data/dados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'

// Prévia dos alertas, com a mesma altura e a mesma rolagem da prévia de projetos.
export default function PreviaAlertas({ consulta, alertas }) {
  const ui = useUi()

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-[22px] font-semibold">Alertas</h2>
        <button
          onClick={ui.openAlertas}
          className="rounded-lg border border-[var(--color-border-soft)] px-3 py-1.5 font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)]"
        >
          Ver todos
        </button>
      </div>
      {consulta.isPending ? (
        <Carregando />
      ) : consulta.isError ? (
        <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
      ) : alertas.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhum alerta no momento.</p>
      ) : (
        <div
          role="region"
          aria-label="Prévia dos alertas"
          tabIndex={0}
          className="flex max-h-[250px] flex-col gap-2.5 overflow-y-auto pr-1 [scrollbar-width:thin]"
        >
          {alertas.map((a) => (
            <div
              key={a.id}
              className="min-h-[92px] shrink-0 rounded-[9px] border border-[var(--color-border-soft)] p-3"
              style={{ borderLeft: `3px solid ${corNivelAlerta[a.nivel]}` }}
            >
              <div className="mb-1 flex items-start justify-between gap-2 font-semibold">
                <span>{a.titulo}</span>
                <span className="shrink-0 text-xs font-bold" style={{ color: corNivelAlerta[a.nivel] }}>
                  {rotuloDe(nivelAlertaOpcoes, a.nivel)}
                </span>
              </div>
              <p className="text-sm text-[var(--color-muted-2)]">{a.mensagem || a.contexto || 'Sem descrição.'}</p>
              <div className="mt-1.5 font-mono text-xs text-[var(--color-muted-4)]">{formatarData(a.criadoEm)}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}