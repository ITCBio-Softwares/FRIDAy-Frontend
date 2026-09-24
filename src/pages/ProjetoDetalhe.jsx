import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { projetos, rubricas, cronogramaProjeto, formatarMoeda } from '../data/dados'
import { useUi } from '../context/UiContext'

const corRubrica = { OK: 'var(--color-ok)', 'ATENÇÃO': 'var(--color-warn)', 'CRÍTICO': 'var(--color-critical)' }

function Gauge({ percentual, valor, sufixo, rotulo }) {
  const angulo = percentual == null ? 0 : 225 + (percentual / 100) * 243

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-full"
        style={{
          background: `conic-gradient(from 225deg, var(--color-ok) 0 50.6%, var(--color-warn) 50.6% 60.7%, var(--color-critical) 60.7% 67.5%, var(--color-app-bg) 67.5% 100%)`,
        }}
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white">
          <div className="text-center">
            <div className="font-mono text-[19px] font-medium">{valor}</div>
            <div className="text-[10px] text-[var(--color-muted-4)]">{sufixo}</div>
          </div>
        </div>
        <div
          className="absolute bottom-1/2 left-1/2 h-[55px] w-[2.5px] rounded bg-[var(--color-ink)]"
          style={{ transformOrigin: 'bottom center', transform: `rotate(${angulo}deg)` }}
        />
        <div className="absolute h-[11px] w-[11px] rounded-full bg-[var(--color-ink)]" />
      </div>
      <div>
        <div className="mb-1.5 font-semibold">{rotulo}</div>
        <div className="flex flex-col gap-1 text-[11px] text-[var(--color-muted-2)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-ok)' }} /> OK
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-warn)' }} /> ATENÇÃO
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--color-critical)' }} /> CRÍTICO
          </span>
        </div>
      </div>
    </div>
  )
}

export default function ProjetoDetalhe() {
  const { id } = useParams()
  const [aba, setAba] = useState('geral')
  const [buscaRubrica, setBuscaRubrica] = useState('')
  const ui = useUi()
  const projeto = projetos.find((p) => p.id === id) || {
    id,
    financiador: '—',
    coordenador: '—',
    escopo: '—',
    inicio: '—',
    fim: '—',
    consumo: null,
    saldoTotal: null,
  }

  const rubricasFiltradas = rubricas.filter((r) =>
    r.nome.toLowerCase().includes(buscaRubrica.toLowerCase())
  )

  const abas = [
    ['geral', 'Visão Geral'],
    ['financeiro', 'Execução Financeira'],
    ['plano', 'Planejamento Físico'],
  ]

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-[18px] flex gap-0.5 border-b border-[var(--color-border)]">
        {abas.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setAba(key)}
            className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-4 py-2.5 font-medium ${
              aba === key ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-2)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {aba === 'geral' && (
        <section className="rounded-xl border border-[var(--color-border)] bg-white p-6">
          <div className="grid grid-cols-1 gap-[26px] lg:grid-cols-3">
            <div>
              <div className="font-serif text-[34px] font-semibold tracking-tight">{projeto.id}</div>
              <div className="text-[var(--color-muted-1)]">{projeto.financiador}</div>
              <div className="mb-3 font-mono text-xs text-[var(--color-muted-4)]">
                {projeto.inicio} - {projeto.fim}
              </div>
              <div className="mb-1.5">
                <span className="text-[var(--color-muted-2)]">Escopo:</span>{' '}
                <span className="rounded-md border border-[var(--color-border)] px-2 py-0.5 font-mono text-xs">
                  {projeto.escopo}
                </span>
              </div>
              <div className="mb-4 text-[var(--color-muted-2)]">
                Coordenador: <span className="text-[var(--color-ink)]">{projeto.coordenador}</span>
              </div>
              <div className="mb-1.5 text-[var(--color-muted-2)]">Descrição:</div>
              <p className="text-sm text-[var(--color-muted-3)]">{projeto.descricao || 'Sem descrição.'}</p>
            </div>

            <div>
              <div className="mb-3 text-lg font-semibold">Rubricas</div>
              {rubricas.length === 0 ? (
                <p className="text-sm text-[var(--color-muted-4)]">Nenhuma rubrica cadastrada.</p>
              ) : (
                <div className="rounded-[9px] border border-[var(--color-border)] p-2">
                  {rubricas.map((r) => (
                    <div key={r.nome} className="flex items-center gap-2.5 rounded-md p-2 hover:bg-[var(--color-app-bg)]">
                      <span className="h-2 w-2 rounded-full" style={{ background: corRubrica[r.status] }} />
                      <span>{r.nome}</span>
                      <span className="ml-auto text-xs font-bold" style={{ color: corRubrica[r.status] }}>
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col items-start gap-4">
              <div className="text-lg font-semibold">Painel de Risco</div>
              <Gauge
                percentual={projeto.consumo}
                valor={projeto.consumo != null ? `${projeto.consumo}%` : '—'}
                sufixo="consumo"
                rotulo="Orçamento"
              />
              <Gauge percentual={null} valor="—" sufixo="meses atraso" rotulo="Cronograma" />
            </div>
          </div>
        </section>
      )}

      {aba === 'financeiro' && (
        <div>
          <div className="mb-4 rounded-[9px] border border-[var(--color-border)] bg-white p-3 text-center font-medium">
            Saldo total a alocar:{' '}
            <span className="font-mono">
              {projeto.saldoTotal != null ? formatarMoeda(projeto.saldoTotal) : '—'}
            </span>
          </div>
          <div className="mb-4 flex items-center gap-3">
            <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2">
              <span className="text-[var(--color-muted-4)]">⌕</span>
              <input
                value={buscaRubrica}
                onChange={(e) => setBuscaRubrica(e.target.value)}
                placeholder="buscar rubrica"
                aria-label="Buscar rubrica"
                className="flex-1 border-none bg-transparent outline-none"
              />
            </div>
            <button
              onClick={() => ui.openForm('rubrica')}
              title="Nova rubrica"
              aria-label="Nova rubrica"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--color-accent)] text-lg font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
            >
              +
            </button>
          </div>
          {rubricasFiltradas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">
              {rubricas.length === 0 ? 'Nenhuma rubrica cadastrada.' : 'Nenhuma rubrica corresponde à busca.'}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
              {rubricasFiltradas.map((r) => (
                <div key={r.nome} className="rounded-xl border border-[var(--color-border)] bg-white p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[22px] font-semibold">{r.nome}</span>
                  </div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="text-[13px] text-[var(--color-muted-2)]">Valor Previsto:</span>
                    <span className="font-mono text-sm">{r.valorPrevisto || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--color-muted-4)]">
                      Criado em: {r.criadoEm || '—'}
                    </span>
                    <span className="h-2 w-2 rounded-full" style={{ background: corRubrica[r.status] }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {aba === 'plano' && (
        <section className="min-h-[360px] rounded-xl border border-[var(--color-border)] bg-white p-6">
          <div className="flex max-w-[760px] flex-col gap-0.5">
            {cronogramaProjeto.length === 0 && (
              <p className="mb-2 text-sm text-[var(--color-muted-4)]">Nenhuma meta cadastrada ainda.</p>
            )}
            {cronogramaProjeto.map((n) => (
              <div
                key={n.id}
                className="flex items-center gap-2 rounded-md p-1.5 hover:bg-[var(--color-app-bg)]"
                style={{ paddingLeft: n.nivel * 26 }}
              >
                <span
                  className="flex flex-1 items-center gap-2.5 rounded-md p-1.5 text-left"
                  style={{ fontWeight: n.tipo === 'meta' ? 600 : 400 }}
                >
                  <span style={{ color: n.tipo === 'meta' ? 'var(--color-accent)' : 'var(--color-muted-4)' }}>▦</span>
                  <span>{n.rotulo}</span>
                </span>
              </div>
            ))}
            <button
              onClick={() => ui.openForm('meta')}
              className="mt-2 flex w-fit items-center gap-2.5 rounded-md p-1.5 font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
            >
              <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full border-[1.5px] border-[var(--color-accent)]">
                +
              </span>
              Nova meta
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
