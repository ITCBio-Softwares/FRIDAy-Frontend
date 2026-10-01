import { useNavigate } from 'react-router-dom'
import { corInstituicao, corPorcentagem, rotuloProjeto } from '../../data/dados'
import { Carregando, ErroCarga } from '../../components/Estados'

// Prévia da listagem de projetos. Mostra todos e rola dentro do cartão: a altura (250 px) é de 2,5 itens de
// 92 px (+ 2 espaços de 10 px), e o meio item à mostra indica que há mais para rolar.
export default function PreviaProjetos({ consulta, projetos }) {
  const navigate = useNavigate()

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-[22px] font-semibold">Projetos</h2>
          <p className="mt-0.5 text-[var(--color-muted-3)]">Prévia da listagem de projetos.</p>
        </div>
        <button
          onClick={() => navigate('/projetos')}
          className="rounded-lg border border-[var(--color-border-soft)] px-3 py-1.5 font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)]"
        >
          Ver todos
        </button>
      </div>
      {consulta.isPending ? (
        <Carregando />
      ) : consulta.isError ? (
        <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
      ) : projetos.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhum projeto cadastrado ainda.</p>
      ) : (
        <div
          role="region"
          aria-label="Prévia dos projetos"
          tabIndex={0}
          className="flex max-h-[250px] flex-col gap-2.5 overflow-y-auto pr-1 [scrollbar-width:thin]"
        >
          {projetos.map((p) => (
            <button
              key={p.id}
              onClick={() => navigate(`/projetos/${p.id}`)}
              className="flex min-h-[92px] shrink-0 items-center gap-3 rounded-[9px] border border-[var(--color-border-soft)] p-3 text-left hover:border-[var(--color-accent)]"
              style={p.instituicao ? { borderLeft: `3px solid ${corInstituicao[p.instituicao]}` } : undefined}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{rotuloProjeto(p)}</span>
                <span className="block text-sm text-[var(--color-muted-2)]">
                  {p.financiador} · {p.coordenador}
                </span>
                {p.consumo != null && (
                  <span className="mt-1.5 flex items-center gap-2">
                    <span className="h-1.5 flex-1 rounded bg-[var(--color-border-faint)]">
                      <span className="block h-1.5 rounded" style={{ width: `${p.consumo}%`, background: corPorcentagem(p.consumo) }} />
                    </span>
                    <span className="font-mono text-xs font-semibold" style={{ color: corPorcentagem(p.consumo) }}>
                      {p.consumo}%
                    </span>
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}