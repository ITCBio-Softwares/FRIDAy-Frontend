import { useState } from 'react'
import { useDeducoes, useEtapas, useLimiaresDoProjeto, useMetas, useProdutos } from '../../hooks/useDados'
import Icon from '../../components/Icon'
import GerenciarLimiaresModal from './GerenciarLimiaresModal'

const clamp = (n) => Math.max(0, Math.min(100, n))

// % do intervalo [inicio, fim] já decorrido, hoje. Sem as duas datas (ou intervalo inválido), não dá pra calcular.
function progressoPorPeriodo(inicio, fim) {
  if (!inicio || !fim) return null
  const i = new Date(inicio).getTime()
  const f = new Date(fim).getTime()
  if (!(f > i)) return null
  return clamp(((Date.now() - i) / (f - i)) * 100)
}

// Normaliza um limiar da API (nome, valor, carater, escopo, escopoId, cor — reformulação de escopo
// polimórfico do backend) pro que o painel precisa pra desenhar a linha pontilhada.
function normalizarLimiar(l) {
  return {
    id: l.id,
    nome: l.nome,
    valor: clamp(Number(l.valor ?? 0)),
    carater: l.carater,
    escopo: l.escopo ?? 'PROJETO',
    escopoId: l.escopoId ?? null,
    cor: l.cor || null, // já vem em hex (CorLimiar é um enum de valores "#rrggbb")
  }
}

// Nome do elemento dono de uma barra e, quando dá pra calcular com os dados já carregados no projeto, o seu
// progresso atual (0-100): financeiro = quanto já foi executado do previsto; cronograma = quanto do prazo
// já passou. Sem dado suficiente (ex.: Meta, que não tem prazo próprio no backend), a barra fica sem
// preenchimento — mais honesto que inventar um número.
function infoDoElemento(escopo, escopoId, carater, ctx) {
  const { projeto, rubricasPorId, metasPorId, etapasPorId, produtosPorId, deducoesPorRubrica, totalExecutadoProjeto } = ctx

  if (escopo === 'PROJETO' || !escopoId) {
    return {
      titulo: carater === 'FINANCEIRO' ? 'Orçamento do projeto' : 'Cronograma do projeto',
      progresso:
        carater === 'FINANCEIRO'
          ? projeto.valorOrcado ? clamp((totalExecutadoProjeto / Number(projeto.valorOrcado)) * 100) : null
          : progressoPorPeriodo(projeto.dataInicio, projeto.dataFim),
    }
  }
  if (escopo === 'RUBRICA') {
    const r = rubricasPorId.get(escopoId)
    const executado = (deducoesPorRubrica.get(escopoId) ?? []).filter((d) => d.ativo !== false).reduce((s, d) => s + Number(d.valor ?? 0), 0)
    return {
      titulo: r?.nome ?? 'Rubrica',
      progresso:
        carater === 'FINANCEIRO'
          ? r?.valorPrevisto ? clamp((executado / Number(r.valorPrevisto)) * 100) : null
          : progressoPorPeriodo(r?.dataInicio, r?.dataConclusao),
    }
  }
  if (escopo === 'META') {
    return { titulo: metasPorId.get(escopoId)?.titulo ?? 'Meta', progresso: null } // meta não tem prazo próprio no backend
  }
  if (escopo === 'ETAPA') {
    const e = etapasPorId.get(escopoId)
    return { titulo: e?.titulo ?? 'Etapa', progresso: carater === 'CRONOGRAMA' ? progressoPorPeriodo(e?.dataInicioPrevista, e?.dataFimPrevista) : null }
  }
  if (escopo === 'PRODUTO') {
    const p = produtosPorId.get(escopoId)
    return {
      titulo: p?.titulo ?? 'Produto',
      progresso: carater === 'CRONOGRAMA' ? progressoPorPeriodo(p?.dataInicioPrevista, p?.dataEntregaPrevista) : null,
    }
  }
  if (escopo === 'DEDUCAO') {
    return { titulo: 'Dedução', progresso: null }
  }
  return { titulo: 'Elemento', progresso: null }
}

// Painel de Risco da Visão Geral: uma barra horizontal por elemento com limiar alocado (projeto, rubrica,
// meta, etapa, produto ou dedução — escopo polimórfico do backend). A barra é cinza de propósito (quem
// chama atenção é a cor do limiar, não a do progresso) e se preenche da esquerda pra direita conforme o
// tempo passa ou deduções são lançadas; cada limiar da barra é uma linha vertical pontilhada na posição do
// seu valor, com o nome (na cor configurada nele) alternando acima/abaixo da barra para não sobrepor.
export default function PainelDeRisco({ projeto, rubricas }) {
  const [gerenciando, setGerenciando] = useState(false)
  const limiaresQ = useLimiaresDoProjeto(projeto.id)
  const metasQ = useMetas()
  const etapasQ = useEtapas()
  const produtosQ = useProdutos()
  const deducoesQ = useDeducoes()

  const rubricasPorId = new Map(rubricas.map((r) => [r.id, r]))
  const metasPorId = new Map((metasQ.data ?? []).map((m) => [m.id, m]))
  const etapasPorId = new Map((etapasQ.data ?? []).map((e) => [e.id, e]))
  const produtosPorId = new Map((produtosQ.data ?? []).map((p) => [p.id, p]))
  const deducoesPorRubrica = new Map()
  for (const d of deducoesQ.data ?? []) {
    if (!deducoesPorRubrica.has(d.rubricaId)) deducoesPorRubrica.set(d.rubricaId, [])
    deducoesPorRubrica.get(d.rubricaId).push(d)
  }
  const idsRubricasDoProjeto = new Set(rubricas.map((r) => r.id))
  const totalExecutadoProjeto = rubricas.reduce((s, r) => s + Number(r.gastoAnterior ?? 0), 0) +
    [...deducoesPorRubrica.entries()]
      .filter(([rubricaId]) => idsRubricasDoProjeto.has(rubricaId))
      .flatMap(([, ds]) => ds)
      .filter((d) => d.ativo !== false)
      .reduce((s, d) => s + Number(d.valor ?? 0), 0)

  const ctx = { projeto, rubricasPorId, metasPorId, etapasPorId, produtosPorId, deducoesPorRubrica, totalExecutadoProjeto }

  // Agrupa os limiares ativos por elemento + caráter: cada combinação vira uma barra, e os limiares dela
  // (podem ser vários, ex. "atenção" e "crítico" do mesmo orçamento) viram as linhas pontilhadas dela.
  const grupos = new Map()
  for (const bruto of (limiaresQ.data ?? []).filter((l) => l.ativo !== false)) {
    const l = normalizarLimiar(bruto)
    const chave = `${l.escopo}:${l.escopoId ?? 'projeto'}:${l.carater}`
    if (!grupos.has(chave)) grupos.set(chave, { escopo: l.escopo, escopoId: l.escopoId, carater: l.carater, limiares: [] })
    grupos.get(chave).limiares.push(l)
  }
  const barras = [...grupos.values()].map((g) => ({ ...g, ...infoDoElemento(g.escopo, g.escopoId, g.carater, ctx) }))

  return (
    <section aria-label="Painel de Risco" className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-lg font-semibold">Painel de Risco</div>
        <button
          onClick={() => setGerenciando(true)}
          title="Editar limiares"
          aria-label="Editar limiares"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="editar" size={20} />
        </button>
      </div>

      {barras.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhum limiar configurado.</p>
      ) : (
        <div className="flex flex-col gap-9">
          {barras.map((b) => (
            <div key={`${b.escopo}:${b.escopoId}:${b.carater}`} className="w-full">
              <div className="mb-5 text-sm font-semibold text-[var(--color-ink)]">{b.titulo}</div>
              {/* Barra cinza de propósito: a cor é o que chama atenção nos limiares, não no progresso. */}
              <div className="relative h-6 w-full overflow-visible rounded-md bg-[var(--color-border-soft)]">
                {b.progresso != null && (
                  <div
                    className="h-full rounded-md bg-[var(--color-muted-3)] transition-[width]"
                    style={{ width: `${b.progresso}%` }}
                  />
                )}
                {b.limiares.map((l, i) => {
                  const emCima = i % 2 === 0 // alterna acima/abaixo da barra pra não sobrepor nomes próximos
                  return (
                    <div key={l.id} className="absolute inset-y-0" style={{ left: `${l.valor}%` }}>
                      <div
                        className={`absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold ${emCima ? '-top-5' : 'top-full mt-1'}`}
                        style={{ color: l.cor ?? 'var(--color-muted-2)' }}
                      >
                        {l.nome}
                      </div>
                      <div className="h-full border-l-2 border-dashed" style={{ borderColor: l.cor ?? 'var(--color-muted-3)' }} />
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {gerenciando && (
        <GerenciarLimiaresModal
          projeto={projeto}
          listas={{ rubricas, metas: metasQ.data, etapas: etapasQ.data, produtos: produtosQ.data }}
          aoFechar={() => setGerenciando(false)}
        />
      )}
    </section>
  )
}
