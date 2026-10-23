import { useNavigate } from 'react-router-dom'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { formatarMoeda } from '../../data/formatadores'
import { propsTooltip } from './tooltip'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro
// e nem todo navegador resolve var(--...) num atributo fill de biblioteca externa.
const CORES_GRAFICO = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#9abac6', '#d8d8d8']

// "Sem financiador" (api/dashboard.js) é um balde, não um financiador de verdade: não leva a lugar nenhum.
const SEM_FINANCIADOR = 'Sem financiador'

// Rosca do orçamento por financiador, com a legenda (só o nome; o valor aparece no hover) à direita dela.
// Clicar numa fatia ou no nome na legenda abre Financiadores já filtrado por aquele nome.
export default function GraficoFinanciadores({ dados }) {
  const navigate = useNavigate()
  const aoClicarNoFinanciador = (nome) => {
    if (nome === SEM_FINANCIADOR) return
    navigate(`/financiadores?q=${encodeURIComponent(nome)}`)
  }

  return (
    <section className="flex min-w-0 flex-col gap-3.5 rounded-xl border border-border bg-white p-5">
      <div className="text-center font-serif font-semibold">Orçamento por financiador</div>
      {/* O cartão estica até a altura do vizinho (Saldo Restante por Projeto); gráfico e legenda, lado a
          lado, ficam centralizados no espaço que sobra. */}
      <div className="flex w-full min-w-0 flex-1 items-center justify-center gap-4">
        {dados.length === 0 ? (
          <div className="flex h-[150px] w-[150px] items-center justify-center rounded-full border border-border">
            <span className="px-3 text-center text-xs text-muted-4">Sem dados ainda</span>
          </div>
        ) : (
          <>
            <ResponsiveContainer width={130} height={130} className="shrink-0">
              <PieChart>
                <Pie
                  data={dados}
                  dataKey="valor"
                  nameKey="nome"
                  innerRadius={38}
                  outerRadius={62}
                  onClick={(entry) => aoClicarNoFinanciador(entry.nome)}
                >
                  {dados.map((f, i) => (
                    <Cell
                      key={i}
                      fill={CORES_GRAFICO[i % CORES_GRAFICO.length]}
                      cursor={f.nome === SEM_FINANCIADOR ? 'default' : 'pointer'}
                    />
                  ))}
                </Pie>
                <Tooltip {...propsTooltip} formatter={(v) => formatarMoeda(v)} />
              </PieChart>
            </ResponsiveContainer>
            <ul aria-label="Legenda: orçamento por financiador" className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-muted-2">
              {dados.map((f, i) => (
                <li key={f.nome} className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="block h-3 w-3 shrink-0 rounded"
                    style={{ background: CORES_GRAFICO[i % CORES_GRAFICO.length] }}
                  />
                  {f.nome === SEM_FINANCIADOR ? (
                    <span className="min-w-0 break-words">{f.nome}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => aoClicarNoFinanciador(f.nome)}
                      title={`Ver ${f.nome} em Financiadores`}
                      className="min-w-0 break-words text-left hover:text-accent hover:underline"
                    >
                      {f.nome}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
