import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { formatarMoeda, formatarMoedaCompacta } from '../../data/dados'

// Linhas de orçado e executado ao longo das competências.
export default function GraficoEvolucao({ dados }) {
  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-3.5 font-serif font-semibold">Evolução Financeira</div>
      {dados.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
          Sem dados suficientes para exibir o gráfico.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={190}>
          <LineChart data={dados}>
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
  )
}