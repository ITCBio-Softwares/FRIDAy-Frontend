import { useState } from 'react'
import { corStatusMetaOuEtapa, formatarData, prioridadeOpcoes, rotuloDe, statusMetaOuEtapaOpcoes, statusProdutoOpcoes } from '../../data/dados'
import { useExportarPlanilha } from '../../hooks/useExportarPlanilha'
import { useCronogramaDoProjeto, useEtapas, useMetas, useProdutos } from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import Icon, { IconeColorido } from '../../components/Icon'
import IconeElemento from '../../components/IconeElemento'
import { DetalheEtapa, DetalheMeta } from '../../components/DetalhePlanejamento'

// Linhas da planilha dos produtos do projeto (o módulo Produtos, com acompanhamento planejado e real, foi
// incorporado a esta aba): título, meta, etapa, prioridade, status e as quatro datas.
function linhasExportacaoProdutos(produtos, metasPorId, etapasPorId) {
  return [
    ['Título', 'Meta', 'Etapa', 'Prioridade', 'Status', 'Início previsto', 'Entrega prevista', 'Início real', 'Entrega real'],
    ...produtos.map((p) => [
      p.titulo,
      metasPorId.get(p.metaId)?.titulo ?? '',
      etapasPorId.get(p.etapaId)?.titulo ?? '',
      rotuloDe(prioridadeOpcoes, p.prioridade),
      rotuloDe(statusProdutoOpcoes, p.status),
      formatarData(p.dataInicioPrevista),
      formatarData(p.dataEntregaPrevista),
      formatarData(p.dataInicioReal),
      formatarData(p.dataEntregaReal),
    ]),
  ]
}

// Aba "Cronograma" (planejamento físico): árvore de metas e etapas, cada linha com status, edição e uma visão detalhada
// que abre ao clicar (objetivo, prazos, ações, produtos). Os três atalhos de criar e o de exportar os produtos
// do projeto ficam no canto.
export default function PlanejamentoFisico({ projeto }) {
  const ui = useUi()
  const cronogramaQ = useCronogramaDoProjeto(projeto.id)
  const metasQ = useMetas()
  const etapasQ = useEtapas()
  const produtosQ = useProdutos()
  const [expandidos, setExpandidos] = useState([])

  const alternarDetalhe = (nid) => setExpandidos((l) => (l.includes(nid) ? l.filter((x) => x !== nid) : [...l, nid]))
  const cronograma = cronogramaQ.data ?? []
  const metasPorId = new Map((metasQ.data ?? []).map((m) => [m.id, m]))
  const etapasPorId = new Map((etapasQ.data ?? []).map((e) => [e.id, e]))
  const produtosDoProjeto = (produtosQ.data ?? []).filter((p) => p.projetoId === projeto.id)
  const { exportar, exportando } = useExportarPlanilha({
    recurso: 'produtos',
    nome: `produtos-${projeto.apelido || projeto.id}.xlsx`,
    linhas: () => linhasExportacaoProdutos(produtosDoProjeto, metasPorId, etapasPorId),
  })

  return (
    <section className="min-h-[360px] rounded-xl border border-[var(--color-border)] bg-white p-6">
      {/* Criar meta, etapa ou produto, e exportar os produtos do projeto: os atalhos ficam no canto, em vez de
          repetidos em cada linha. Cada "+" usa o símbolo do próprio elemento (o mesmo da árvore), em cinza
          (não é uma ação de destaque). */}
      <div className="mb-3 flex justify-end gap-2">
        {[
          ['meta', 'Nova meta', { projetoId: projeto.id }],
          ['etapa', 'Nova etapa', {}],
          ['produto', 'Novo produto', {}],
        ].map(([form, rotulo, prefill]) => (
          <button
            key={form}
            type="button"
            onClick={() => ui.openForm(form, prefill)}
            title={rotulo}
            aria-label={rotulo}
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-app-bg)]"
          >
            <IconeColorido name={form} cor="var(--color-muted-1)" size={22} />
          </button>
        ))}
        <button
          type="button"
          onClick={() => exportar(new URLSearchParams({ projetoId: projeto.id }))}
          disabled={produtosDoProjeto.length === 0 || exportando}
          title="Exportar produtos do projeto"
          aria-label="Exportar produtos do projeto"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
        >
          <Icon name="download" size={16} />
        </button>
      </div>
      <div className="flex max-w-[980px] flex-col gap-0.5">
        {cronogramaQ.isPending && <Carregando />}
        {cronogramaQ.isError && <ErroCarga erro={cronogramaQ.error} aoTentarNovamente={cronogramaQ.refetch} />}
        {cronogramaQ.isSuccess && cronograma.length === 0 && (
          <p className="mb-2 text-sm text-[var(--color-muted-4)]">Nenhuma meta cadastrada ainda.</p>
        )}
        {cronograma.map((n) => {
          const meta = n.tipo === 'meta'
          const aberto = expandidos.includes(n.id)
          const etapaDoNo = meta ? null : etapasPorId.get(n.id)
          const produtosDoNo = produtosDoProjeto.filter((p) => (meta ? p.metaId === n.id : p.etapaId === n.id))

          return (
            <div key={n.id} style={{ paddingLeft: n.nivel * 26 }}>
              <div className="flex flex-wrap items-center gap-2 rounded-md p-1.5 hover:bg-[var(--color-app-bg)]">
                <button
                  type="button"
                  onClick={() => alternarDetalhe(n.id)}
                  aria-expanded={aberto}
                  aria-controls={`detalhe-${n.id}`}
                  title={aberto ? 'Ocultar detalhes' : 'Ver detalhes'}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 text-left"
                  style={{ fontWeight: meta ? 600 : 400 }}
                >
                  <span aria-hidden="true" className="w-3 shrink-0 text-xs text-[var(--color-muted-3)]">
                    {aberto ? '▾' : '▸'}
                  </span>
                  <IconeElemento tipo={meta ? 'meta' : 'etapa'} size={meta ? 20 : 18} />
                  <span>{n.rotulo}</span>
                </button>
                {n.status && (
                  <span
                    className="flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                    style={{ color: corStatusMetaOuEtapa[n.status], borderColor: corStatusMetaOuEtapa[n.status] }}
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: corStatusMetaOuEtapa[n.status] }} />
                    {rotuloDe(statusMetaOuEtapaOpcoes, n.status)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => ui.openForm(meta ? 'meta' : 'etapa', { id: n.id })}
                  title="Editar"
                  aria-label={`Editar ${n.rotulo}`}
                  className="shrink-0 rounded-md px-2 py-1 text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                >
                  <Icon name="editar" size={16} />
                </button>
              </div>
              {aberto && (
                <div className="mb-2 ml-6">
                  {meta ? (
                    <DetalheMeta
                      id={`detalhe-${n.id}`}
                      meta={metasPorId.get(n.id)}
                      etapas={cronograma.filter((x) => x.tipo === 'etapa' && etapasPorId.get(x.id)?.metaId === n.id)}
                      produtos={produtosDoNo}
                      aoEditarProduto={(p) => ui.openForm('produto', p)}
                    />
                  ) : (
                    <DetalheEtapa
                      id={`detalhe-${n.id}`}
                      etapa={etapaDoNo}
                      produtos={produtosDoNo}
                      aoEditarProduto={(p) => ui.openForm('produto', p)}
                    />
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
