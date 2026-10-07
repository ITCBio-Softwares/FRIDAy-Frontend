import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { formatarMoeda, formatarMoedaCompacta, naturezaDespesaOpcoes, rotuloDe } from '../../data/dados'
import { propsTooltip } from './tooltip'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro e nem todo navegador
// resolve var(--...) num atributo fill de biblioteca externa (ver GraficoFinanciadores.jsx).
const CORES_NATUREZA = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#C45B8A', '#9abac6']

// Barras empilhadas: valor previsto das rubricas de cada projeto, por natureza da despesa.
// `dados`/`naturezas` vêm de src/api/dashboard.js (rubricasPorNatureza).
export default function GraficoNaturezaRubricas({ dados, naturezas }) {
  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-3.5 font-serif font-semibold">Natureza das Rubricas de cada Projeto</div>
      {dados.length === 0 || naturezas.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 240 }}>
          Sem rubricas suficientes para exibir o gráfico.
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dados}>
              <CartesianGrid stroke="#ececec" vertical={false} />
              <XAxis dataKey="projeto" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
              <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
              <Tooltip {...propsTooltip} formatter={(v, nome) => [formatarMoeda(v), rotuloDe(naturezaDespesaOpcoes, nome)]} />
              {naturezas.map((n, i) => (
                <Bar key={n} dataKey={n} stackId="natureza" fill={CORES_NATUREZA[i % CORES_NATUREZA.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-2.5 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-[var(--color-muted-2)]">
            {naturezas.map((n, i) => (
              <span key={n} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="block h-3 w-3 rounded" style={{ background: CORES_NATUREZA[i % CORES_NATUREZA.length] }} />
                {rotuloDe(naturezaDespesaOpcoes, n)}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
