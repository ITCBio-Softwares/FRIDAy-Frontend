import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, Cell, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { categoriaRubricaOpcoes, naturezaDespesaOpcoes } from '../../data/enums'
import { formatarMoeda, formatarMoedaCompacta, rotuloDe } from '../../data/formatadores'
import { propsTooltip } from './tooltip'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro e nem todo navegador
// resolve var(--...) num atributo fill de biblioteca externa, e a função clarear() abaixo precisa de hex de
// verdade pra calcular os tons (ver GraficoFinanciadores.jsx).
const CORES_PROJETO = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#C45B8A', '#9abac6']

// O gráfico sempre ocupa a largura inteira do cartão: ao trocar a instituição (menos ou mais projetos), só as
// colunas mudam de largura. `MAX_LARGURA_BARRA` evita colunas gigantes quando sobra só um ou dois projetos.
const MAX_LARGURA_BARRA = 200

// Clareia uma cor hex em direção ao branco (fator 0 = cor original, 1 = branco): usado pra dar um tom
// diferente por natureza dentro da barra empilhada de um mesmo projeto.
function clarear(hex, fator) {
  const n = parseInt(hex.slice(1), 16)
  const canal = (deslocamento) => {
    const c = (n >> deslocamento) & 255
    return Math.round(c + (255 - c) * fator)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${canal(16)}${canal(8)}${canal(0)}`
}

// Saldo restante (aprovado − gasto anterior − deduções) por projeto, uma cor por projeto. O toggle filtra
// por categoria da rubrica: nesse caso a barra de cada projeto vira uma pilha com uma fatia por natureza
// daquela categoria, em tons da cor do projeto (mais clara a cada natureza seguinte).
export default function GraficoSaldoRestante({ execucaoPorProjeto, saldoPorCategoria, projetos }) {
  const [categoria, setCategoria] = useState('')
  const navigate = useNavigate()

  const corDoProjeto = Object.fromEntries(projetos.map((p, i) => [p.id, CORES_PROJETO[i % CORES_PROJETO.length]]))
  // Mesma ideia do clique no gráfico de financiadores: a barra (ou qualquer fatia dela, se estiver
  // empilhada por natureza) leva pra visão geral do projeto.
  const aoClicarNoProjeto = (entry) => entry?.projetoId && navigate(`/projetos/${entry.projetoId}`)

  // `saldoPorCategoria` só tem entrada pras categorias com ao menos uma rubrica no recorte (ver
  // api/dashboard.js) — escolher uma sem entrada (ex.: Outros, sem nenhuma rubrica) tem que mostrar "sem
  // dados", não cair pro saldo geral: por isso o branch é por `categoria` (o que foi escolhido), não por
  // `porCategoria` (o que veio pra essa escolha, que pode não existir).
  const porCategoria = categoria ? saldoPorCategoria[categoria] : null
  const dados = categoria
    ? (porCategoria?.dados ?? [])
    : execucaoPorProjeto.map((t) => ({
        projetoId: t.projetoId,
        projeto: t.projeto,
        saldo: Number(t.orcado ?? 0) - Number(t.executado ?? 0),
      }))
  const naturezas = categoria ? (porCategoria?.naturezas ?? null) : null
  const muitosProjetos = dados.length > 5

  return (
    <section className="min-w-0 rounded-xl border border-border bg-white p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="font-serif font-semibold">Saldo Restante por Projeto</div>
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          aria-label="Categoria do gráfico Saldo Restante por Projeto"
          className="rounded-full border border-border bg-white px-3 py-1 text-xs"
        >
          <option value="">Todas as categorias</option>
          {categoriaRubricaOpcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      </div>
      {dados.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-muted-4" style={{ height: 240 }}>
          Sem dados suficientes para exibir o gráfico.
        </div>
      ) : (
        // Só o nome embaixo da barra identifica o projeto (sem legenda por cor repetindo os mesmos nomes
        // embaixo do gráfico). Margem direita igual à largura do eixo Y (72px, zerando a esquerda) centraliza
        // as barras de verdade — sem isso, o eixo Y empurra a área do gráfico pra direita dentro da caixa.
        <div className="w-full">
          <ResponsiveContainer width="100%" height={muitosProjetos ? 282 : 240}>
            <BarChart data={dados} maxBarSize={MAX_LARGURA_BARRA} margin={{ top: 5, right: 72, bottom: 5, left: 0 }}>
              <CartesianGrid stroke="var(--color-border-faint)" vertical={false} />
              {/* interval={0}: nenhum projeto fica sem o próprio nome embaixo da barra, mesmo com muitos
                  projetos. */}
              {/* Com muitos projetos os nomes não cabem na horizontal: inclinam e o eixo ganha altura. */}
              <XAxis
                dataKey="projeto"
                tick={{ fontSize: muitosProjetos ? 12 : 14 }}
                interval={0}
                tickMargin={10}
                angle={muitosProjetos ? -35 : 0}
                textAnchor={muitosProjetos ? 'end' : 'middle'}
                height={muitosProjetos ? 78 : 36}
              />
              <YAxis tick={{ fontSize: 9.5 }} width={72} tickFormatter={formatarMoedaCompacta} />
              <Tooltip
                {...propsTooltip}
                formatter={(v, nome) => [formatarMoeda(v), naturezas ? rotuloDe(naturezaDespesaOpcoes, nome) : 'Saldo']}
              />
              {naturezas ? (
                naturezas.map((natureza, i) => (
                  <Bar
                    key={natureza}
                    dataKey={natureza}
                    stackId="pilha"
                    radius={i === naturezas.length - 1 ? [4, 4, 0, 0] : undefined}
                    onClick={aoClicarNoProjeto}
                    cursor="pointer"
                  >
                    {dados.map((d) => (
                      <Cell
                        key={d.projetoId}
                        fill={clarear(corDoProjeto[d.projetoId], naturezas.length > 1 ? (i / (naturezas.length - 1)) * 0.6 : 0)}
                      />
                    ))}
                  </Bar>
                ))
              ) : (
                <Bar dataKey="saldo" radius={[4, 4, 0, 0]} onClick={aoClicarNoProjeto} cursor="pointer">
                  {dados.map((d) => (
                    <Cell key={d.projetoId} fill={corDoProjeto[d.projetoId]} />
                  ))}
                </Bar>
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
