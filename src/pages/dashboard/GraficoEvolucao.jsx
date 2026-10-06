import { useNavigate } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { formatarMoeda, formatarMoedaCompacta, naturezaDespesaOpcoes, rotuloDe } from '../../data/dados'
import { propsTooltip } from './tooltip'
import { periodoDoMes } from '../../data/filtros'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro e nem todo navegador
// resolve var(--...) num atributo fill de biblioteca externa (ver GraficoFinanciadores.jsx).
const CORES_NATUREZA = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#C45B8A', '#9abac6']

// Evolução Financeira: deduções lançadas por mês, empilhadas por natureza da despesa da rubrica.
// Clicar num mês abre a Consulta de Deduções já filtrada naquele período (`dados`/`naturezas` vêm de
// src/api/dashboard.js, deducoesPorMes).
export default function GraficoEvolucao({ dados, naturezas }) {
  const navigate = useNavigate()

  const aoClicarNoMes = (ponto) => {
    const competencia = ponto?.competencia ?? ponto?.payload?.competencia
    if (!competencia) return
    const { de, ate } = periodoDoMes(competencia)
    navigate(`/deducoes?de=${de}&ate=${ate}`)
  }

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-3.5 font-serif font-semibold">Evolução Financeira</div>
      {dados.length === 0 || naturezas.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
          Sem deduções suficientes para exibir o gráfico.
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={dados}>
              <CartesianGrid stroke="#ececec" vertical={false} />
              <XAxis dataKey="competencia" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
              <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
              <Tooltip {...propsTooltip} formatter={(v, nome) => [formatarMoeda(v), rotuloDe(naturezaDespesaOpcoes, nome)]} />
              {naturezas.map((n, i) => (
                <Bar
                  key={n}
                  dataKey={n}
                  stackId="mes"
                  fill={CORES_NATUREZA[i % CORES_NATUREZA.length]}
                  cursor="pointer"
                  onClick={aoClicarNoMes}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-center text-xs text-[var(--color-muted-4)]">Clique num mês para ver as deduções daquele período.</p>
          <div className="mt-1.5 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-[var(--color-muted-2)]">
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
