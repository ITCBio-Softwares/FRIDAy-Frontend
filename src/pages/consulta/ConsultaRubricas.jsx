import { Link } from 'react-router-dom'
import { categoriaRubricaOpcoes } from '../../data/enums'
import { formatarMoeda, rotuloDe } from '../../data/formatadores'
import { corPorPosicao } from '../../data/cores'
import { enriquecerRubricas, filtrarRubricas, ordenacaoRubricasOpcoes, ordenarRubricas } from '../../data/consultaRubricas'
import { paginar } from '../../data/paginacao'
import { useExportarPlanilha } from '../../hooks/useExportarPlanilha'
import { useContas, useFinanciadores, useProjetos, useRubricas } from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import Paginacao from '../../components/Paginacao'
import { useFiltrosNaUrl } from '../../hooks/useFiltrosNaUrl'
import { BotaoEditar, BotaoIcone } from '../../components/Botoes'
import { CampoDeBusca } from '../../components/CaixaDeBusca'
import { linhasExportacaoRubricas } from '../../data/exportacao'

// Consulta de Rubricas (Consulta Financeira): todas as rubricas do sistema, com busca, filtros (projeto,
// financiador, conta, categoria) e ordenação, tudo na URL. A conta é a efetiva: a da rubrica ou, sem ela, a do projeto.
export default function ConsultaRubricas() {
  const { params, definir, definirPagina, redefinir } = useFiltrosNaUrl()
  const ui = useUi()
  const rubricasQ = useRubricas()
  const projetosQ = useProjetos()
  const financiadoresQ = useFinanciadores()
  const contasQ = useContas()
  const projetos = projetosQ.data ?? []
  const financiadores = financiadoresQ.data ?? []
  const contas = contasQ.data ?? []
  const rubricas = enriquecerRubricas(rubricasQ.data ?? [], projetos, contas, financiadores)

  const filtro = {
    busca: params.get('q') ?? '',
    projetoId: params.get('projeto') ?? '',
    financiadorId: params.get('financiador') ?? '',
    contaId: params.get('conta') ?? '',
    categoria: params.get('categoria') ?? '',
  }
  const ordenacao = params.get('ordenar') || 'nome'

  const filtradas = ordenarRubricas(filtrarRubricas(rubricas, filtro), ordenacao)
  const { exportar, exportando } = useExportarPlanilha({
    recurso: 'rubricas',
    nome: 'rubricas.xlsx',
    linhas: () => linhasExportacaoRubricas(filtradas),
  })
  const filtroAtivo = Object.values(filtro).some(Boolean)
  const { pagina, totalPaginas, visiveis } = paginar(filtradas, Number(params.get('pagina')) || 1)

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <nav aria-label="Você está em" className="text-sm text-muted-3">
            <Link to="/consulta-financeira" className="text-accent hover:underline">
              Consulta Financeira
            </Link>
            <span aria-hidden="true"> › </span>
            <span>Rubricas</span>
          </nav>
          <h2 className="font-serif text-[26px] font-semibold">Consulta de Rubricas</h2>
        </div>
        <BotaoIcone icone="adicionar" rotulo="Nova rubrica" onClick={() => ui.openForm('rubrica')} />
        <BotaoIcone
          contorno
          icone="download"
          rotulo="Exportar rubricas filtradas"
          onClick={() => exportar(params)}
          disabled={filtradas.length === 0 || exportando}
        />
      </div>

      <form
        role="search"
        aria-label="Buscar e filtrar rubricas"
        onSubmit={(e) => e.preventDefault()}
        className="mb-4 flex flex-wrap items-end gap-3"
      >
        <CampoDeBusca
          valor={filtro.busca}
          aoMudar={(v) => definir('q', v)}
          placeholder="buscar por rubrica, projeto ou conta"
          rotuloInput="Buscar rubrica"
          className="min-w-[220px]"
        />
        <Seletor
          rotulo="Projeto"
          valor={filtro.projetoId}
          aoMudar={(v) => definir('projeto', v)}
          opcoes={projetos.map((p) => ({ valor: p.id, rotulo: p.apelido || p.nome }))}
        />
        <Seletor
          rotulo="Financiador"
          valor={filtro.financiadorId}
          aoMudar={(v) => definir('financiador', v)}
          opcoes={financiadores.map((f) => ({ valor: f.id, rotulo: f.sigla || f.nome }))}
        />
        <Seletor
          rotulo="Conta"
          valor={filtro.contaId}
          aoMudar={(v) => definir('conta', v)}
          opcoes={contas.map((c) => ({ valor: c.id, rotulo: c.nome }))}
          todas
        />
        <Seletor
          rotulo="Categoria"
          valor={filtro.categoria}
          aoMudar={(v) => definir('categoria', v)}
          opcoes={categoriaRubricaOpcoes}
          todas
        />
        <label className="flex flex-col gap-1 text-xs text-muted-2">
          Ordenar por
          <select
            value={ordenacao}
            onChange={(e) => definir('ordenar', e.target.value)}
            className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
          >
            {ordenacaoRubricasOpcoes.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.rotulo}
              </option>
            ))}
          </select>
        </label>
      </form>

      {rubricasQ.isSuccess && (
        <div className="mb-4 flex items-center gap-3 text-sm text-muted-3" aria-live="polite">
          <span>
            {filtradas.length} de {rubricas.length} rubricas
          </span>
          {filtroAtivo && (
            <button onClick={() => redefinir({ ordenar: ordenacao })} className="font-medium text-accent hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {rubricasQ.isPending && <Carregando texto="Carregando rubricas…" forma="cartoes" />}
      {rubricasQ.isError && <ErroCarga erro={rubricasQ.error} aoTentarNovamente={rubricasQ.refetch} />}

      {rubricasQ.isSuccess && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {visiveis.map((r) => (
            <CartaoRubrica key={r.id} r={r} cor={corPorPosicao(projetos, r.projetoId)} aoEditar={() => ui.openForm('rubrica', r)} />
          ))}
        </div>
      )}
      {rubricasQ.isSuccess && filtradas.length === 0 && (
        <p className="p-[18px] text-muted-3">
          {rubricas.length === 0 ? 'Nenhuma rubrica cadastrada ainda.' : 'Nenhuma rubrica corresponde ao filtro.'}
        </p>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}

function Seletor({ rotulo, valor, aoMudar, opcoes, todas }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-2">
      {rotulo}
      <select
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
      >
        <option value="">{todas ? 'Todas' : 'Todos'}</option>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </label>
  )
}

// `cor`: a mesma cor do projeto dela (corPorPosicao), pra ficar fácil ver de relance quais rubricas são do
// mesmo projeto numa lista com vários — mesma convenção visual de Contas.jsx/Financiadores.jsx.
function CartaoRubrica({ r, cor, aoEditar }) {
  return (
    <article
      className="flex flex-col rounded-xl border border-border bg-white p-4"
      style={{ opacity: r.ativo === false ? 0.6 : 1, borderTop: cor ? `3px solid ${cor.cor}` : undefined }}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        {/* o nome ocupa sempre 2 linhas (corta com reticências e mostra inteiro no title), e os valores ficam
            sempre no fim do cartão: os cartões da mesma linha ficam com a mesma estrutura, sem vazios */}
        <h3 className="line-clamp-2 min-h-[2lh] text-lg font-semibold leading-snug" title={r.nome}>
          {r.nome}
        </h3>
        <BotaoEditar rotulo={`Editar rubrica ${r.nome}`} onClick={aoEditar} />
      </div>
      <div className="mb-2 text-xs font-semibold text-accent">{rotuloDe(categoriaRubricaOpcoes, r.categoria)}</div>
      <div className="text-muted-1">
        {r.projeto ?? '—'}
        {r.financiador && <span className="text-muted-3"> — {r.financiador}</span>}
      </div>
      <div className="mb-2 text-sm text-muted-3">{r.conta ?? 'Sem conta'}</div>
      <dl className="mt-auto grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <dt className="text-muted-3">Orçado</dt>
        <dd className="text-right font-mono">{formatarMoeda(r.valorOrcado)}</dd>
        <dt className="text-muted-3">Pago</dt>
        <dd className="text-right font-mono">{formatarMoeda(r.gasto)}</dd>
        <dt className="text-muted-3">Saldo</dt>
        <dd
          className="text-right font-mono font-semibold"
          style={{ color: r.saldo != null && r.saldo < 0 ? 'var(--color-critical)' : undefined }}
        >
          {r.saldo != null ? formatarMoeda(r.saldo) : '—'}
        </dd>
      </dl>
    </article>
  )
}
