import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { formatarMoeda } from '../../data/dados'
import { propsTooltip } from './tooltip'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro
// e nem todo navegador resolve var(--...) num atributo fill de biblioteca externa.
const CORES_GRAFICO = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#9abac6', '#d8d8d8']

// Rosca do orçamento por financiador, com a legenda (só o nome; o valor aparece no hover) à direita dela.
export default function GraficoFinanciadores({ dados }) {
  return (
    <section className="flex min-w-0 flex-col gap-3.5 rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="text-center font-serif font-semibold">Orçamento por financiador</div>
      {/* O cartão estica até a altura do vizinho (Saldo Restante por Projeto); gráfico e legenda, lado a
          lado, ficam centralizados no espaço que sobra. */}
      <div className="flex w-full min-w-0 flex-1 items-center justify-center gap-4">
        {dados.length === 0 ? (
          <div className="flex h-[150px] w-[150px] items-center justify-center rounded-full border border-[var(--color-border)]">
            <span className="px-3 text-center text-xs text-[var(--color-muted-4)]">Sem dados ainda</span>
          </div>
        ) : (
          <>
            <ResponsiveContainer width={130} height={130} className="shrink-0">
              <PieChart>
                <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius={38} outerRadius={62}>
                  {dados.map((_, i) => (
                    <Cell key={i} fill={CORES_GRAFICO[i % CORES_GRAFICO.length]} />
                  ))}
                </Pie>
                <Tooltip {...propsTooltip} formatter={(v) => formatarMoeda(v)} />
              </PieChart>
            </ResponsiveContainer>
            <ul aria-label="Legenda: orçamento por financiador" className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-[var(--color-muted-2)]">
              {dados.map((f, i) => (
                <li key={f.nome} className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="block h-3 w-3 shrink-0 rounded"
                    style={{ background: CORES_GRAFICO[i % CORES_GRAFICO.length] }}
                  />
                  <span className="min-w-0 break-words">{f.nome}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}