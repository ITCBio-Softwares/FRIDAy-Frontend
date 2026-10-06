import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { formatarMoeda, formatarMoedaCompacta } from '../../data/dados'
import { propsTooltip } from './tooltip'

// Barras de orçado x executado por projeto.
export default function GraficoExecucao({ dados }) {
  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-[18px] text-center font-serif font-semibold">Orçado vs. Executado</div>
      {dados.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 190 }}>
          Sem dados suficientes para exibir o gráfico.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={dados}>
            <CartesianGrid stroke="#ececec" vertical={false} />
            <XAxis dataKey="projeto" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
            <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
            <Tooltip {...propsTooltip} formatter={(v) => formatarMoeda(v)} />
            <Bar dataKey="orcado" name="Orçado" fill="#d8d8d8" radius={[4, 4, 0, 0]} />
            <Bar dataKey="executado" name="Executado" fill="#488399" radius={[4, 4, 0, 0]} />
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
  )
}