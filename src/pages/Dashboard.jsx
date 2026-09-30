import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import { corNivelAlerta, corPorcentagem, formatarData, formatarMoeda, formatarMoedaCompacta, nivelAlertaOpcoes, rotuloDe, rotuloProjeto } from '../data/dados'
import { USAR_MOCKS } from '../api/client'
import { useAlertas, useDashboard, useEscopos, useProjetos, useSaudeDaApi } from '../hooks/useDados'
import { useUi } from '../context/UiContext'
import { Carregando, ErroCarga } from '../components/Estados'

const TODOS = 'todos' // aba "Todos os escopos"

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro
// e nem todo navegador resolve var(--...) num atributo fill de biblioteca externa.
const CORES_GRAFICO = ['#488399', '#48995F', '#7ED957', '#9abac6', '#d8d8d8']

// Indicador de desenvolvimento: só aparece em `npm run dev` ou com dados de demonstração.
function StatusBackend() {
  const saude = useSaudeDaApi()
  if (USAR_MOCKS) {
    return <div className="text-xs text-[var(--color-muted-3)]">Modo demonstração: dados fictícios</div>
  }
  if (!import.meta.env.DEV) return null

  const status = saude.isPending ? 'verificando' : saude.isError ? 'offline' : 'online'
  const cor = status === 'online' ? 'var(--color-ok)' : status === 'offline' ? 'var(--color-critical)' : 'var(--color-muted-4)'
  const texto = {
    online: 'Backend conectado',
    offline: 'Backend indisponível',
    verificando: 'Verificando conexão com o backend…',
  }[status]

  return (
    <div className="flex items-center gap-2 text-xs text-[var(--color-muted-3)]">
      <span className="h-2 w-2 rounded-full" style={{ background: cor }} />
      {texto}
    </div>
  )
}
export default function Dashboard() {
  const [escolhido, setEscolhido] = useState(TODOS)
  const navigate = useNavigate()
  const ui = useUi()
  const projetosQ = useProjetos()
  const alertasQ = useAlertas()
  const escoposQ = useEscopos()

  // As abas vêm do cadastro de escopos no banco (GET /escopos): aba "Todos" + uma por escopo ativo.
  // Sem escopos cadastrados (ou sem a rota no backend), não há abas e o painel mostra tudo.
  const escopos = (escoposQ.data ?? []).filter((e) => e.ativo !== false)
  const escopoAtivo = escopos.find((e) => e.id === escolhido) ?? null
  const dashQ = useDashboard(escopoAtivo?.id)

  // As prévias mostram tudo e rolam dentro do cartão. A altura (250 px) é de 2,5 itens de 92 px (+ 2 espaços de 10 px):\n  // o meio item à mostra indica que há mais para rolar.
  const previewProjetos = (projetosQ.data ?? []).filter((p) => !escopoAtivo || p.escopoId === escopoAtivo.id)
  const previewAlertas = alertasQ.data ?? []
  const dash = dashQ.data
  const saldoGlobal = dash?.saldoGlobal
  const totalExecutado = dash?.totalExecutado
  const distribuicaoFinanciadores = dash?.distribuicaoFinanciadores ?? []
  const execucaoTrimestral = dash?.execucaoTrimestral ?? []
  const evolucaoFinanceira = dash?.evolucaoFinanceira ?? []

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-end gap-0.5">
          {escoposQ.isPending && <span className="px-2 py-2.5 text-sm text-[var(--color-muted-4)]">Carregando escopos…</span>}
          {escoposQ.isError && (
            <span role="alert" className="px-2 py-2.5 text-sm text-[var(--color-critical)]">
              Não foi possível carregar os escopos.{' '}
              <button type="button" onClick={() => escoposQ.refetch()} className="underline">
                Tentar de novo
              </button>
            </span>
          )}
          {escopos.length > 0 &&
            [{ id: TODOS, nome: 'Todos' }, ...escopos].map((e) => {
              const ativa = (escopoAtivo?.id ?? TODOS) === e.id
              return (
                <button
                  key={e.id}
                  onClick={() => setEscolhido(e.id)}
                  aria-pressed={ativa}
                  className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-5 py-2.5 font-medium ${
                    ativa ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-3)]'
                  }`}
                >
                  {e.nome}
                </button>
              )
            })}
        </div>
        <StatusBackend />
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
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
          {projetosQ.isPending ? (
            <Carregando />
          ) : projetosQ.isError ? (
            <ErroCarga erro={projetosQ.error} aoTentarNovamente={projetosQ.refetch} />
          ) : previewProjetos.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhum projeto cadastrado ainda.</p>
          ) : (
            <div
              role="region"
              aria-label="Prévia dos projetos"
              tabIndex={0}
              className="flex max-h-[250px] flex-col gap-2.5 overflow-y-auto pr-1 [scrollbar-width:thin]"
            >
              {previewProjetos.map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/projetos/${p.id}`)}
                  className="flex min-h-[92px] shrink-0 items-center gap-3 rounded-[9px] border border-[var(--color-border-soft)] p-3 text-left hover:border-[var(--color-accent)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{rotuloProjeto(p)}</span>
                    <span className="block text-sm text-[var(--color-muted-2)]">
                      {p.financiador} · {p.coordenador}
                    </span>
                    {p.consumo != null && (
                      <span className="mt-1.5 flex items-center gap-2">
                        <span className="h-1.5 flex-1 rounded bg-[var(--color-border-faint)]">
                          <span
                            className="block h-1.5 rounded"
                            style={{ width: `${p.consumo}%`, background: corPorcentagem(p.consumo) }}
                          />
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
          {alertasQ.isPending ? (
            <Carregando />
          ) : alertasQ.isError ? (
            <ErroCarga erro={alertasQ.error} aoTentarNovamente={alertasQ.refetch} />
          ) : previewAlertas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhum alerta no momento.</p>
          ) : (
            <div
              role="region"
              aria-label="Prévia dos alertas"
              tabIndex={0}
              className="flex max-h-[250px] flex-col gap-2.5 overflow-y-auto pr-1 [scrollbar-width:thin]"
            >
              {previewAlertas.map((a) => (
                <div key={a.id} className="min-h-[92px] shrink-0 rounded-[9px] border border-[var(--color-border-soft)] p-3">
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
      </div>

      {dashQ.isError && <ErroCarga erro={dashQ.error} aoTentarNovamente={dashQ.refetch} />}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
          <div className={`font-mono text-2xl font-medium ${saldoGlobal == null ? 'text-[var(--color-muted-4)]' : ''}`}>
            {saldoGlobal == null ? '—' : formatarMoeda(saldoGlobal)}
          </div>
          <div className="mt-1 text-xs text-[var(--color-muted-4)]">Saldo global</div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-white p-[18px]">
          <div className={`font-mono text-2xl font-medium ${totalExecutado == null ? 'text-[var(--color-muted-4)]' : ''}`}>
            {totalExecutado == null ? '—' : formatarMoeda(totalExecutado)}
          </div>
          <div className="mt-1 text-xs text-[var(--color-muted-4)]">Total executado</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <section className="flex flex-col items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="text-center font-serif font-semibold">Orçamento por financiador</div>
          {/* O cartão estica até a altura do vizinho (Orçado vs. Executado); o gráfico e a legenda ficam centralizados no espaço que sobra. */}
          <div className="flex w-full flex-1 flex-col items-center justify-center gap-6">
            {distribuicaoFinanciadores.length === 0 ? (
              <div className="flex h-[150px] w-[150px] items-center justify-center rounded-full border border-[var(--color-border)]">
                <span className="px-3 text-center text-xs text-[var(--color-muted-4)]">Sem dados ainda</span>
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={distribuicaoFinanciadores} dataKey="valor" nameKey="nome" innerRadius={48} outerRadius={75}>
                      {distribuicaoFinanciadores.map((_, i) => (
                        <Cell key={i} fill={CORES_GRAFICO[i % CORES_GRAFICO.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatarMoeda(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <ul
                  aria-label="Legenda: orçamento por financiador"
                  className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-[var(--color-muted-2)]"
                >
                  {distribuicaoFinanciadores.map((f, i) => (
                    <li key={f.nome} className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="block h-3 w-3 shrink-0 rounded"
                        style={{ background: CORES_GRAFICO[i % CORES_GRAFICO.length] }}
                      />
                      {f.nome}
                      <span className="font-mono text-xs text-[var(--color-muted-4)]">{formatarMoeda(f.valor)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
          <div className="mb-[18px] text-center font-serif font-semibold">Orçado vs. Executado</div>
          {execucaoTrimestral.length === 0 ? (
            <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
              Sem dados suficientes para exibir o gráfico.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={execucaoTrimestral}>
                <CartesianGrid stroke="#ececec" vertical={false} />
                <XAxis dataKey="trimestre" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
                <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
                <Tooltip formatter={(v) => formatarMoeda(v)} />
                <Bar dataKey="orcado" fill="#d8d8d8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="executado" fill="#488399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          <div className="mt-2.5 flex justify-center gap-5 text-sm text-[var(--color-muted-2)]">
            <span className="flex items-center gap-1.5">
              <span className="block h-3 w-3 rounded bg-[var(--color-border)]" /> Orçado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="block h-3 w-3 rounded" style={{ background: 'var(--color-accent)' }} /> Executado
            </span>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
        <div className="mb-3.5 font-serif font-semibold">Evolução Financeira</div>
        {evolucaoFinanceira.length === 0 ? (
          <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
            Sem dados suficientes para exibir o gráfico.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={evolucaoFinanceira}>
              <CartesianGrid stroke="#ececec" vertical={false} />
              <XAxis dataKey="competencia" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
              <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
              <Tooltip formatter={(v) => formatarMoeda(v)} />
              <Line type="monotone" dataKey="orcado" stroke="#9abac6" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="executado" stroke="#488399" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
        <div className="mt-1.5 flex gap-5 text-sm text-[var(--color-muted-2)]">
          <span className="flex items-center gap-1.5">
            <span className="block h-[3px] w-3.5" style={{ background: 'var(--color-accent-tint)' }} /> Orçado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="block h-[3px] w-3.5" style={{ background: 'var(--color-accent)' }} /> Executado
          </span>
        </div>
      </section>
    </div>
  )
}
