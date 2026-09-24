import { useEffect, useState } from 'react'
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
import { alertas, projetos, corPorcentagem, distribuicaoFinanciadores, execucaoTrimestral, evolucaoFinanceira, saldoGlobal, totalExecutado, formatarMoeda } from '../data/dados'
import { api } from '../api/client'
import { useUi } from '../context/UiContext'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro
// e nem todo navegador resolve var(--...) num atributo fill de biblioteca externa.
const CORES_GRAFICO = ['#488399', '#48995F', '#7ED957', '#9abac6', '#d8d8d8']

function StatusBackend() {
  const [status, setStatus] = useState('verificando')

  useEffect(() => {
    api
      .get('/health')
      .then(() => setStatus('online'))
      .catch(() => setStatus('offline'))
  }, [])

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
  const [escopo, setEscopo] = useState('UFPE')
  const navigate = useNavigate()
  const ui = useUi()

  const previewProjetos = projetos.filter((p) => p.escopo === escopo).slice(0, 5)
  const previewAlertas = alertas.slice(0, 3)

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-0.5">
          {['UFPE', 'INTERNO ITCBIO'].map((e) => (
            <button
              key={e}
              onClick={() => setEscopo(e)}
              className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-5 py-2.5 font-medium ${
                escopo === e ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-3)]'
              }`}
            >
              {e}
            </button>
          ))}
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
          {previewProjetos.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhum projeto cadastrado ainda.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {previewProjetos.map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/projetos/${p.id}`)}
                  className="flex items-center gap-3 rounded-[9px] border border-[var(--color-border-soft)] p-3 text-left hover:border-[var(--color-accent)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.id}</span>
                    <span className="block text-sm text-[var(--color-muted-2)]">
                      {p.financiador} · {p.coordenador}
                    </span>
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
          {previewAlertas.length === 0 ? (
            <p className="text-sm text-[var(--color-muted-4)]">Nenhum alerta no momento.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {previewAlertas.map((a) => (
                <div key={a.id} className="rounded-[9px] border border-[var(--color-border-soft)] p-3">
                  <div className="mb-1 flex justify-between gap-2 font-semibold">{a.titulo}</div>
                  <div className="mb-2 text-[var(--color-muted-2)]">{a.contexto}</div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 rounded bg-[var(--color-border-faint)]">
                      <div
                        className="h-1.5 rounded"
                        style={{ width: `${a.pct}%`, background: corPorcentagem(a.pct) }}
                      />
                    </div>
                    <span className="font-mono text-xs font-semibold" style={{ color: corPorcentagem(a.pct) }}>
                      {a.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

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
          {distribuicaoFinanciadores.length === 0 ? (
            <div className="flex h-[150px] w-[150px] items-center justify-center rounded-full border border-[var(--color-border)]">
              <span className="px-3 text-center text-xs text-[var(--color-muted-4)]">Sem dados ainda</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={distribuicaoFinanciadores} dataKey="valor" nameKey="nome" innerRadius={45} outerRadius={70}>
                  {distribuicaoFinanciadores.map((_, i) => (
                    <Cell key={i} fill={CORES_GRAFICO[i % CORES_GRAFICO.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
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
                <XAxis dataKey="trimestre" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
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
              <XAxis dataKey="competencia" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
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
