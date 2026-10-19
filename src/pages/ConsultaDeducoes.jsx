import { Link, useSearchParams } from 'react-router-dom'
import {
  corDoProjeto,
  formatarData,
  formatarMoeda,
  rotuloDe,
  situacaoEnvioOpcoes,
  situacaoFinanceiraOpcoes,
  situacaoNotaFiscalOpcoes,
} from '../data/dados'
import { filtrarDeducoes, ordenacaoDeducoesOpcoes, ordenarDeducoes } from '../data/filtros'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useContas, useDeducoes, useFinanciadores, useProjetos, useRubricas } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'
import Paginacao from '../components/Paginacao'

// Linhas da planilha da lista filtrada e ordenada (busca, projeto, financiador, período, faixa de valor e ordenação).
function linhasExportacao(deducoes) {
  return [
    [
      'Data',
      'Competência',
      'Rubrica',
      'Projeto',
      'Financiador',
      'Conta',
      'Etapa',
      'Valor',
      'Situação financeira',
      'Situação de envio',
      'Situação da nota fiscal',
      'Nota fiscal',
      'Justificativa',
    ],
    ...deducoes.map((d) => [
      formatarData(d.dataLancamento),
      d.competencia ?? '',
      d.rubrica ?? '',
      d.projeto ?? '',
      d.financiador ?? '',
      d.conta ?? '',
      d.etapaFinanceiroNumero != null ? `Etapa ${d.etapaFinanceiroNumero}` : '',
      formatarMoeda(d.valor),
      rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira),
      d.situacaoEnvio ? rotuloDe(situacaoEnvioOpcoes, d.situacaoEnvio) : '',
      d.situacaoNotaFiscal ? rotuloDe(situacaoNotaFiscalOpcoes, d.situacaoNotaFiscal) : '',
      d.notaFiscal ?? '',
      d.justificativa ?? '',
    ]),
  ]
}

// Consulta de Deduções: todos os lançamentos financeiros do sistema (não só os de uma rubrica), com busca,
// filtros (projeto, financiador, período, faixa de valor) e ordenação. Tudo fica na URL, como em Projetos.
// `servicos.deducoes.listar` (src/api/listagens.js) já junta rubrica → projeto → financiador.
export default function ConsultaDeducoes() {
  const [params, setParams] = useSearchParams()
  const ui = useUi()
  const deducoesQ = useDeducoes()
  const projetosQ = useProjetos()
  const financiadoresQ = useFinanciadores()
  const contasQ = useContas()
  const rubricasQ = useRubricas()
  const deducoes = deducoesQ.data ?? []
  const projetos = projetosQ.data ?? []
  const financiadores = financiadoresQ.data ?? []
  const contas = contasQ.data ?? []
  const rubricas = rubricasQ.data ?? []
  // Etapas que aparecem nas deduções (por número: "Etapa 1", "Etapa 2"...), para o filtro de etapa.
  const numerosDeEtapa = [...new Set(deducoes.map((d) => d.etapaFinanceiroNumero).filter((n) => n != null))].sort((a, b) => a - b)

  const filtro = {
    busca: params.get('q') ?? '',
    projetoId: params.get('projeto') ?? '',
    financiadorId: params.get('financiador') ?? '',
    contaId: params.get('conta') ?? '',
    etapa: params.get('etapa') ?? '',
    rubricaId: params.get('rubrica') ?? '',
    status: params.get('status') ?? '',
    dataDe: params.get('de') ?? '',
    dataAte: params.get('ate') ?? '',
    valorMin: params.get('valorMin') ?? '',
    valorMax: params.get('valorMax') ?? '',
  }
  const ordenacao = params.get('ordenar') || 'data_desc'

  const definir = (chave, valor) => {
    const proximo = new URLSearchParams(params)
    if (valor) proximo.set(chave, valor)
    else proximo.delete(chave)
    proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  const definirPagina = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor > 1) proximo.set('pagina', String(valor))
    else proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  const filtrados = ordenarDeducoes(filtrarDeducoes(deducoes, filtro), ordenacao)
  const { exportar, exportando } = useExportarPlanilha({ recurso: 'deducoes', nome: 'deducoes.xlsx', linhas: () => linhasExportacao(filtrados) })
  const filtroAtivo = Object.values(filtro).some(Boolean)
  const { pagina, totalPaginas, visiveis } = paginar(filtrados, Number(params.get('pagina')) || 1)

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <nav aria-label="Você está em" className="text-sm text-[var(--color-muted-3)]">
            <Link to="/consulta-financeira" className="text-[var(--color-accent)] hover:underline">
              Consulta Financeira
            </Link>
            <span aria-hidden="true"> › </span>
            <span>Deduções</span>
          </nav>
          <h2 className="font-serif text-[26px] font-semibold">Consulta de Deduções</h2>
        </div>
        <button
          onClick={() => ui.openForm('deducao')}
          title="Nova dedução"
          aria-label="Nova dedução"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="adicionar" size={28} />
        </button>
        <button
          onClick={() => exportar(params)}
          disabled={filtrados.length === 0 || exportando}
          title="Exportar deduções filtradas"
          aria-label="Exportar deduções filtradas"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
        >
          <Icon name="download" size={17} />
        </button>
      </div>

      <form role="search" aria-label="Buscar e filtrar deduções" onSubmit={(e) => e.preventDefault()} className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-[320px] flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2">
            <span aria-hidden="true" className="text-[var(--color-muted-4)]">⌕</span>
            <input
              type="search"
              value={filtro.busca}
              onChange={(e) => definir('q', e.target.value)}
              placeholder="buscar por rubrica, nota fiscal ou observação"
              aria-label="Buscar dedução"
              className="flex-1 border-none bg-transparent outline-none"
            />
          </div>

          <Campo rotulo="Projeto">
            <select
              value={filtro.projetoId}
              onChange={(e) => definir('projeto', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Todos</option>
              {projetos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.apelido || p.nome}
                </option>
              ))}
            </select>
          </Campo>

          <Campo rotulo="Financiador">
            <select
              value={filtro.financiadorId}
              onChange={(e) => definir('financiador', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Todos</option>
              {financiadores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.sigla || f.nome}
                </option>
              ))}
            </select>
          </Campo>

          <Campo rotulo="Conta">
            <select
              value={filtro.contaId}
              onChange={(e) => definir('conta', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Todas</option>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </Campo>

          <Campo rotulo="Etapa">
            <select
              value={filtro.etapa}
              onChange={(e) => definir('etapa', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Todas</option>
              {numerosDeEtapa.map((n) => (
                <option key={n} value={n}>
                  Etapa {n}
                </option>
              ))}
            </select>
          </Campo>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Campo rotulo="Rubrica">
            <select
              value={filtro.rubricaId}
              onChange={(e) => definir('rubrica', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Todas</option>
              {rubricas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.projeto ? `${r.nome} (${r.projeto})` : r.nome}
                </option>
              ))}
            </select>
          </Campo>

          <Campo rotulo="Status">
            <select
              value={filtro.status}
              onChange={(e) => definir('status', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Todos</option>
              {situacaoFinanceiraOpcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </Campo>

          <Campo rotulo="Data de">
            <input
              type="date"
              value={filtro.dataDe}
              onChange={(e) => definir('de', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            />
          </Campo>
          <Campo rotulo="Data até">
            <input
              type="date"
              value={filtro.dataAte}
              onChange={(e) => definir('ate', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            />
          </Campo>

          <Campo rotulo="Valor de (R$)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={filtro.valorMin}
              onChange={(e) => definir('valorMin', e.target.value)}
              className="w-28 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            />
          </Campo>
          <Campo rotulo="Valor até (R$)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={filtro.valorMax}
              onChange={(e) => definir('valorMax', e.target.value)}
              className="w-28 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            />
          </Campo>

          <Campo rotulo="Ordenar por">
            <select
              value={ordenacao}
              onChange={(e) => definir('ordenar', e.target.value)}
              className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
            >
              {ordenacaoDeducoesOpcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </Campo>
        </div>
      </form>

      {deducoesQ.isSuccess && (
        <div className="mb-4 flex items-center gap-3 text-sm text-[var(--color-muted-3)]" aria-live="polite">
          <span>
            {filtrados.length} de {deducoes.length} deduções
          </span>
          {filtroAtivo && (
            <button
              onClick={() => setParams({ ordenar: ordenacao }, { replace: true })}
              className="font-medium text-[var(--color-accent)] hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {deducoesQ.isPending && <Carregando texto="Carregando deduções…" />}
      {deducoesQ.isError && <ErroCarga erro={deducoesQ.error} aoTentarNovamente={deducoesQ.refetch} />}

      {deducoesQ.isSuccess && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {visiveis.map((d) => (
            <CartaoDeducao key={d.id} d={d} cor={corDoProjeto(projetos, d.projetoId)} aoEditar={() => ui.openForm('deducao', d)} />
          ))}
        </div>
      )}
      {deducoesQ.isSuccess && filtrados.length === 0 && (
        <p className="p-[18px] text-[var(--color-muted-3)]">
          {deducoes.length === 0 ? 'Nenhuma dedução lançada ainda.' : 'Nenhuma dedução corresponde ao filtro.'}
        </p>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}

function Campo({ rotulo, children }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-[var(--color-muted-2)]">
      {rotulo}
      {children}
    </label>
  )
}

// `cor`: a mesma cor do projeto dela (corDoProjeto), pra ficar fácil ver de relance quais lançamentos são
// do mesmo projeto numa lista com vários — mesma convenção visual de Contas.jsx/Financiadores.jsx.
function CartaoDeducao({ d, cor, aoEditar }) {
  return (
    <article
      className="rounded-xl border border-[var(--color-border)] bg-white p-4"
      style={{ opacity: d.ativo === false ? 0.6 : 1, borderTop: cor ? `3px solid ${cor.cor}` : undefined }}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="font-mono text-2xl font-semibold">{formatarMoeda(d.valor)}</span>
        <button
          onClick={aoEditar}
          title="Editar"
          aria-label={`Editar dedução de ${formatarMoeda(d.valor)}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>
      <div className="mb-2 text-xs font-semibold text-[var(--color-accent)]">
        {rotuloDe(situacaoFinanceiraOpcoes, d.situacaoFinanceira)}
        {d.ativo === false && <span className="ml-2 text-[var(--color-critical)]">Inativa</span>}
      </div>
      <div className="text-[var(--color-muted-1)]">
        {d.rubrica ?? '—'}
        {d.projeto && <span className="text-[var(--color-muted-3)]"> — {d.projeto}</span>}
      </div>
      <div className="mb-2 text-sm text-[var(--color-muted-3)]">
        {d.financiador ?? 'Sem financiador'}
        {d.conta && <span> · {d.conta}</span>}
        {d.etapaFinanceiroNumero != null && <span> · Etapa {d.etapaFinanceiroNumero}</span>}
      </div>
      <div className="mb-2 font-mono text-xs text-[var(--color-muted-4)]">
        {d.competencia ?? '—'} · lançada em {formatarData(d.dataLancamento)}
      </div>
      {d.notaFiscal && <div className="text-xs text-[var(--color-muted-3)]">NF: {d.notaFiscal}</div>}
      {d.observacao && (
        <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted-3)]" title={d.observacao}>
          {d.observacao}
        </p>
      )}
    </article>
  )
}
