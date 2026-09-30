import { corStatusProduto, formatarData, prioridadeOpcoes, rotuloDe, statusMetaOuEtapaOpcoes, statusProdutoOpcoes } from '../data/dados'
import Icon from './Icon'
import IconeElemento from './IconeElemento'

function Item({ rotulo, children }) {
  return (
    <div>
      <dt className="text-xs text-[var(--color-muted-3)]">{rotulo}</dt>
      <dd className="mt-0.5 whitespace-pre-line">{children}</dd>
    </div>
  )
}

const periodo = (inicio, fim) => (inicio || fim ? `${formatarData(inicio)} a ${formatarData(fim)}` : '—')

function ListaDeProdutos({ produtos, titulo, aoEditar }) {
  return (
    <div className="mt-3">
      <div className="mb-1.5 text-xs font-semibold text-[var(--color-muted-2)]">{titulo}</div>
      {produtos.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhum produto.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {produtos.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-[var(--color-border-soft)] bg-white px-2.5 py-1.5 text-sm">
              <IconeElemento tipo="produto" size={16} />
              <span className="min-w-0 flex-1 font-medium">{p.titulo}</span>
              <span className="text-xs font-bold" style={{ color: corStatusProduto[p.status] }}>
                {rotuloDe(statusProdutoOpcoes, p.status)}
              </span>
              <span className="text-xs text-[var(--color-muted-3)]">{rotuloDe(prioridadeOpcoes, p.prioridade)}</span>
              <span className="font-mono text-xs text-[var(--color-muted-3)]">entrega {formatarData(p.dataEntregaPrevista)}</span>
              {p.linkPasta && (
                <a href={p.linkPasta} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[var(--color-accent)] hover:underline">
                  pasta
                </a>
              )}
              <button
                type="button"
                onClick={() => aoEditar(p)}
                aria-label={`Editar produto ${p.titulo}`}
                title="Editar produto"
                className="text-[var(--color-accent)]"
              >
                <Icon name="editar" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Painel que abre sob uma meta: objetivo, situação, quantas etapas tem e os produtos ligados só a ela.
export function DetalheMeta({ id, meta, etapas, produtos, aoEditarProduto }) {
  return (
    <div id={id} className="rounded-md bg-[var(--color-app-bg)] p-3.5">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-x-6 gap-y-3 text-sm">
        <Item rotulo="Situação">{rotuloDe(statusMetaOuEtapaOpcoes, meta?.status)}</Item>
        <Item rotulo="Etapas">{etapas.length}</Item>
        <Item rotulo="Produtos">{produtos.length}</Item>
        <div className="col-span-full">
          <Item rotulo="Objetivo">{meta?.objetivo || '—'}</Item>
        </div>
      </dl>
      <ListaDeProdutos
        titulo="Produtos da meta (sem etapa)"
        produtos={produtos.filter((p) => !p.etapaId)}
        aoEditar={aoEditarProduto}
      />
    </div>
  )
}

// Painel que abre sob uma etapa: responsável, prazos previstos e reais, ações, justificativa e produtos.
export function DetalheEtapa({ id, etapa, produtos, aoEditarProduto }) {
  return (
    <div id={id} className="rounded-md bg-[var(--color-app-bg)] p-3.5">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-6 gap-y-3 text-sm">
        <Item rotulo="Situação">{rotuloDe(statusMetaOuEtapaOpcoes, etapa?.status)}</Item>
        <Item rotulo="Responsável">{etapa?.responsavel || '—'}</Item>
        <Item rotulo="Previsto">{periodo(etapa?.dataInicioPrevista, etapa?.dataFimPrevista)}</Item>
        <Item rotulo="Realizado">{periodo(etapa?.dataInicioReal, etapa?.dataFimReal)}</Item>
        {etapa?.descricao && (
          <div className="col-span-full">
            <Item rotulo="Descrição">{etapa.descricao}</Item>
          </div>
        )}
        <div className="col-span-full">
          <Item rotulo="Ações previstas">{etapa?.acoes || '—'}</Item>
        </div>
        {etapa?.justificativaAtraso && (
          <div className="col-span-full">
            <Item rotulo="Justificativa de atraso">{etapa.justificativaAtraso}</Item>
          </div>
        )}
      </dl>
      <ListaDeProdutos titulo="Produtos da etapa" produtos={produtos} aoEditar={aoEditarProduto} />
    </div>
  )
}
