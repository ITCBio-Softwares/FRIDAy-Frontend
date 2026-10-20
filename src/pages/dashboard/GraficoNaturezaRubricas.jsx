import { useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { formatarMoeda, formatarMoedaCompacta, naturezaDespesaOpcoes, rotuloDe } from '../../data/dados'
import { propsTooltip } from './tooltip'
import { distribuirCores } from './cores'
import FiltroDeProjetos from './FiltroDeProjetos'

// Cor de cada natureza pela posição FIXA dela em naturezaDespesaOpcoes (não pela posição entre as
// visíveis no recorte atual): assim a cor de uma natureza nunca muda ao trocar o filtro de projetos. Com
// 21 naturezas e só 11 cores na paleta (cores.js), repetir é inevitável — `distribuirCores` monta o array
// uma vez, repetindo sempre a cor menos usada até ali, então duas naturezas da mesma cor nunca ficam lado
// a lado no gráfico.
const INDICE_DA_NATUREZA = new Map(naturezaDespesaOpcoes.map((o, i) => [o.valor, i]))
const CORES_POR_NATUREZA = distribuirCores(naturezaDespesaOpcoes.length)
const corDaNatureza = (n) => CORES_POR_NATUREZA[INDICE_DA_NATUREZA.get(n) ?? 0]

// Barras empilhadas: valor orçado das rubricas de cada projeto, por natureza da despesa.
// `dados`/`naturezas` vêm de src/api/dashboard.js (rubricasPorNatureza). Um checkbox por projeto filtra
// quais barras aparecem; guarda só quem foi DESMARCADO (não quem está marcado), pra projeto novo (ex. ao
// trocar de aba de instituição) já nascer marcado, sem precisar sincronizar o estado quando `dados` muda.
export default function GraficoNaturezaRubricas({ dados, naturezas }) {
  const [desmarcados, setDesmarcados] = useState(() => new Set())
  const alternarProjeto = (projeto) =>
    setDesmarcados((atual) => {
      const novo = new Set(atual)
      if (novo.has(projeto)) novo.delete(projeto)
      else novo.add(projeto)
      return novo
    })

  const dadosFiltrados = dados.filter((d) => !desmarcados.has(d.projeto))
  // Só as naturezas que de fato aparecem nos projetos marcados — senão a legenda mostraria uma cor sem
  // nenhuma fatia visível no gráfico.
  const naturezasVisiveis = naturezas.filter((n) => dadosFiltrados.some((d) => Number(d[n] ?? 0) > 0))

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="font-serif font-semibold">Natureza das Rubricas de cada Projeto</div>
        {dados.length > 0 && (
          <FiltroDeProjetos
            projetos={dados.map((d) => d.projeto)}
            desmarcados={desmarcados}
            aoAlternar={alternarProjeto}
            aoMarcarTodos={() => setDesmarcados(new Set())}
          />
        )}
      </div>
      {dados.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 240 }}>
          Sem rubricas suficientes para exibir o gráfico.
        </div>
      ) : dadosFiltrados.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-[var(--color-muted-4)]" style={{ height: 240 }}>
          Nenhum projeto selecionado.
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dadosFiltrados}>
              <CartesianGrid stroke="var(--color-border-faint)" vertical={false} />
              <XAxis dataKey="projeto" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
              <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
              <Tooltip {...propsTooltip} formatter={(v, nome) => [formatarMoeda(v), rotuloDe(naturezaDespesaOpcoes, nome)]} />
              {naturezasVisiveis.map((n) => (
                <Bar key={n} dataKey={n} stackId="natureza" fill={corDaNatureza(n)} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-2.5 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-[var(--color-muted-2)]">
            {naturezasVisiveis.map((n) => (
              <span key={n} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="block h-3 w-3 rounded" style={{ background: corDaNatureza(n) }} />
                {rotuloDe(naturezaDespesaOpcoes, n)}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
