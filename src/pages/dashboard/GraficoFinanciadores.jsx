import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { formatarMoeda } from '../../data/dados'
import { propsTooltip } from './tooltip'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro
// e nem todo navegador resolve var(--...) num atributo fill de biblioteca externa.
const CORES_GRAFICO = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#9abac6', '#d8d8d8']

// Rosca do orçamento por financiador, com legenda (nome e valor).
export default function GraficoFinanciadores({ dados }) {
  return (
    <section className="flex flex-col items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="text-center font-serif font-semibold">Orçamento por financiador</div>
      {/* O cartão estica até a altura do vizinho (Orçado vs. Executado); o gráfico e a legenda ficam centralizados no espaço que sobra. */}
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-6">
        {dados.length === 0 ? (
          <div className="flex h-[150px] w-[150px] items-center justify-center rounded-full border border-[var(--color-border)]">
            <span className="px-3 text-center text-xs text-[var(--color-muted-4)]">Sem dados ainda</span>
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius={48} outerRadius={75}>
                  {dados.map((_, i) => (
                    <Cell key={i} fill={CORES_GRAFICO[i % CORES_GRAFICO.length]} />
                  ))}
                </Pie>
                <Tooltip {...propsTooltip} formatter={(v) => formatarMoeda(v)} />
              </PieChart>
            </ResponsiveContainer>
            <ul
              aria-label="Legenda: orçamento por financiador"
              className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-[var(--color-muted-2)]"
            >
              {dados.map((f, i) => (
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
  )
}