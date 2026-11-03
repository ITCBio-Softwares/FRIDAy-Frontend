import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { categoriaRubricaOpcoes, naturezaDespesaOpcoes } from '../../data/enums'
import { formatarMoeda, formatarMoedaCompacta, rotuloDe, rotuloProjeto } from '../../data/formatadores'
import { propsTooltip } from './tooltip'
import { periodoDoMes } from '../../data/filtros'

// Mesmas cores de src/index.css, em hexadecimal — o recharts desenha em SVG puro e nem todo navegador
// resolve var(--...) num atributo fill/stroke de biblioteca externa (ver GraficoFinanciadores.jsx).
// Fixa por categoria (não por posição no array): assim a cor de cada categoria não muda ao trocar de
// projeto no toggle, mesmo que a lista de categorias visíveis seja diferente.
const CORES_CATEGORIA = {
  MATERIAL_PERMANENTE: '#488399',
  MATERIAL_CONSUMO: '#8366C9',
  SERVICO_TERCEIRO: '#E2735F',
  RECURSOS_HUMANOS: '#D9A441',
  OUTROS: '#4F7FBF',
}

// Tooltip só aparece passando o mouse sobre UM PONTO de uma linha (categoriaAtiva, via dot/activeDot — ver
// comentário mais abaixo), não por proximidade do mouse no eixo X (comportamento padrão do recharts): mostra
// o total do mês naquela categoria e a quebra por natureza dela. Quando outras categorias têm, naquele mês,
// um valor perto o bastante do ponto sob o mouse (`limiarSobreposicao`) pra os pontos ficarem visualmente
// em cima um do outro, mostra todas juntas, não só a categoria do ponto que capturou o hover.
function TooltipCategoria({ active, payload, categoriaAtiva, categorias, limiarSobreposicao }) {
  if (!active || !categoriaAtiva || !payload?.length) return null
  const linha = payload[0].payload
  const valorAtivo = Number(linha[categoriaAtiva] ?? 0)
  const categoriasSobrepostas = categorias
    .filter((c) => Math.abs(Number(linha[c] ?? 0) - valorAtivo) <= limiarSobreposicao)
    .sort((a, b) => (a === categoriaAtiva ? -1 : b === categoriaAtiva ? 1 : 0))
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 text-xs shadow-sm">
      <div className="mb-1 font-semibold">{linha.competencia}</div>
      {categoriasSobrepostas.map((c, i) => {
        const naturezas = linha.porNatureza?.[c] ?? []
        return (
          <div key={c} className={i > 0 ? 'mt-2 border-t border-border-faint pt-2' : ''}>
            <div className="font-semibold" style={{ color: CORES_CATEGORIA[c] }}>
              {rotuloDe(categoriaRubricaOpcoes, c)}
            </div>
            <div className="font-mono">Total: {formatarMoeda(linha[c] ?? 0)}</div>
            {naturezas.length > 0 && (
              <ul className="mt-1">
                {naturezas.map(({ natureza, valor }) => (
                  <li key={natureza} className="flex justify-between gap-3">
                    <span>{rotuloDe(naturezaDespesaOpcoes, natureza)}</span>
                    <span className="font-mono">{formatarMoeda(valor)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}

// Deduções ocorridas por mês: deduções lançadas por mês, uma linha por categoria da rubrica (só as categorias com
// alguma dedução no recorte). O toggle no canto troca entre a visão geral (todos os projetos da instituição
// ativa) e a de um projeto específico. Passar o mouse numa linha mostra, no tooltip, o total do mês naquela
// categoria e a lista das deduções por natureza; clicar num ponto abre a Consulta de Deduções filtrada
// naquele período (`visaoGeral`/`porProjeto` vêm de src/api/dashboard.js, deducoesPorMes).
export default function GraficoEvolucao({ visaoGeral, porProjeto, projetos }) {
  const navigate = useNavigate()
  const [projetoId, setProjetoId] = useState('')
  const [categoriaAtiva, setCategoriaAtiva] = useState(null)

  const { dados, categorias } = projetoId ? (porProjeto[projetoId] ?? { dados: [], categorias: [] }) : visaoGeral
  // Dois pontos de categorias diferentes, no mesmo mês, com valores a até 2,5% do maior valor do gráfico um
  // do outro, ficam perto o bastante na tela pra parecerem um só ponto — o tooltip mostra as duas juntas.
  const valorMaximo = Math.max(1, ...dados.flatMap((d) => categorias.map((c) => Number(d[c] ?? 0))))
  const limiarSobreposicao = valorMaximo * 0.06

  // `activeLabel` é o valor do eixo X (a competência) mais perto do clique — não depende de acertar o
  // pixel exato de um ponto (dataKey="competencia" no XAxis). Por isso o clique vai no <LineChart>, não no
  // onClick de dot/activeDot: no recharts 3, o onClick do `activeDot` (a camada que de fato recebe o clique,
  // já que o normal é passar o mouse — ativando-o — antes de clicar) é montado sobre o objeto de config cru
  // passado em `activeDot`, sem o payload do ponto; só o `dot` "parado" (não o ativo) recebe o payload certo.
  const aoClicarNoMes = (estado) => {
    const competencia = estado?.activeLabel
    if (!competencia) return
    const { de, ate } = periodoDoMes(competencia)
    navigate(`/consulta-financeira/deducoes?de=${de}&ate=${ate}`)
  }

  return (
    <section className="rounded-xl border border-border bg-white p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="font-serif font-semibold">Deduções ocorridas por mês</div>
        <select
          value={projetoId}
          onChange={(e) => setProjetoId(e.target.value)}
          aria-label="Projeto do gráfico Deduções ocorridas por mês"
          className="rounded-full border border-border bg-white px-3 py-1 text-xs"
        >
          <option value="">Visão geral</option>
          {projetos.map((p) => (
            <option key={p.id} value={p.id}>
              {rotuloProjeto(p)}
            </option>
          ))}
        </select>
      </div>
      {dados.length === 0 || categorias.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-muted-4" style={{ height: 280 }}>
          Sem deduções suficientes para exibir o gráfico.
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={dados} onClick={aoClicarNoMes} className="cursor-pointer">
              <CartesianGrid stroke="var(--color-border-faint)" vertical={false} />
              <XAxis dataKey="competencia" tick={{ fontSize: 12 }} tickMargin={12} height={40} />
              <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={formatarMoedaCompacta} />
              <Tooltip
                {...propsTooltip}
                content={
                  <TooltipCategoria categoriaAtiva={categoriaAtiva} categorias={categorias} limiarSobreposicao={limiarSobreposicao} />
                }
              />
              {categorias.map((c) => (
                <Line
                  key={c}
                  type="monotone"
                  dataKey={c}
                  stroke={CORES_CATEGORIA[c]}
                  strokeWidth={2}
                  // onMouseEnter/onMouseLeave na Line em si não disparam: o recharts põe uma camada
                  // transparente de rastreio do mouse por cima das curvas (pro tooltip por proximidade no
                  // eixo X), que intercepta o hover antes de chegar no <path>. Os pontos (dot/activeDot) são
                  // a camada mais alta e de fato recebem o hover — por isso o gancho vai neles.
                  dot={{ r: 3, cursor: 'pointer', onMouseEnter: () => setCategoriaAtiva(c), onMouseLeave: () => setCategoriaAtiva(null) }}
                  activeDot={{
                    r: 5,
                    cursor: 'pointer',
                    onMouseEnter: () => setCategoriaAtiva(c),
                    onMouseLeave: () => setCategoriaAtiva(null),
                  }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <p className="mt-1 text-center text-xs text-muted-4">
            Passe o mouse num ponto da linha para ver a quebra por natureza; clique em qualquer lugar do mês para ver as deduções daquele
            período.
          </p>
          <div className="mt-1.5 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-muted-2">
            {categorias.map((c) => (
              <span key={c} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="block h-3 w-3 rounded" style={{ background: CORES_CATEGORIA[c] }} />
                {rotuloDe(categoriaRubricaOpcoes, c)}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
