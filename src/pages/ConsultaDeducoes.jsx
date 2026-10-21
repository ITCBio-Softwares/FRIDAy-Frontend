import { Link } from 'react-router-dom'
import { situacaoFinanceiraOpcoes } from '../data/enums'
import { corDoProjeto } from '../data/formatadores'
import { filtrarDeducoes, ordenacaoDeducoesOpcoes, ordenarDeducoes } from '../data/filtros'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useContas, useDeducoes, useFinanciadores, useProjetos, useRubricas } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Paginacao from '../components/Paginacao'
import { InputNumerico } from '../components/campos/InputNumerico'
import { useFiltrosNaUrl } from '../hooks/useFiltrosNaUrl'
import { BotaoIcone } from '../components/Botoes'
import { CampoDeBusca } from '../components/CaixaDeBusca'
import { CartaoDeducao } from './consulta/CartaoDeducao'
import { linhasExportacaoDeducoes } from './consulta/linhasExportacaoDeducoes'

// Consulta de Deduções: todos os lançamentos financeiros do sistema (não só os de uma rubrica), com busca,
// filtros (projeto, financiador, período, faixa de valor) e ordenação. Tudo fica na URL, como em Projetos.
// `servicos.deducoes.listar` (src/api/listagens.js) já junta rubrica → projeto → financiador.
export default function ConsultaDeducoes() {
  const { params, definir, definirPagina, redefinir } = useFiltrosNaUrl()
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



  const filtrados = ordenarDeducoes(filtrarDeducoes(deducoes, filtro), ordenacao)
  const { exportar, exportando } = useExportarPlanilha({ recurso: 'deducoes', nome: 'deducoes.xlsx', linhas: () => linhasExportacaoDeducoes(filtrados) })
  const filtroAtivo = Object.values(filtro).some(Boolean)
  const { pagina, totalPaginas, visiveis } = paginar(filtrados, Number(params.get('pagina')) || 1)

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <nav aria-label="Você está em" className="text-sm text-muted-3">
            <Link to="/consulta-financeira" className="text-accent hover:underline">
              Consulta Financeira
            </Link>
            <span aria-hidden="true"> › </span>
            <span>Deduções</span>
          </nav>
          <h2 className="font-serif text-[26px] font-semibold">Consulta de Deduções</h2>
        </div>
        <BotaoIcone icone="adicionar" rotulo="Nova dedução" onClick={() => ui.openForm('deducao')} />
        <BotaoIcone contorno icone="download" rotulo="Exportar deduções filtradas" onClick={() => exportar(params)} disabled={filtrados.length === 0 || exportando} />
      </div>

      <form role="search" aria-label="Buscar e filtrar deduções" onSubmit={(e) => e.preventDefault()} className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <CampoDeBusca
          valor={filtro.busca}
          aoMudar={(v) => definir('q', v)}
          placeholder="buscar por rubrica, nota fiscal ou observação"
          rotuloInput="Buscar dedução"
          className="min-w-[320px]"
        />

          <Campo rotulo="Projeto">
            <select
              value={filtro.projetoId}
              onChange={(e) => definir('projeto', e.target.value)}
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
            />
          </Campo>
          <Campo rotulo="Data até">
            <input
              type="date"
              value={filtro.dataAte}
              onChange={(e) => definir('ate', e.target.value)}
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
            />
          </Campo>

          <Campo rotulo="Valor de (R$)">
            <InputNumerico
              valor={filtro.valorMin}
              aoMudar={(v) => definir('valorMin', v)}
              className="w-28 rounded-full border border-border bg-white px-3.5 py-2 text-sm"
            />
          </Campo>
          <Campo rotulo="Valor até (R$)">
            <InputNumerico
              valor={filtro.valorMax}
              aoMudar={(v) => definir('valorMax', v)}
              className="w-28 rounded-full border border-border bg-white px-3.5 py-2 text-sm"
            />
          </Campo>

          <Campo rotulo="Ordenar por">
            <select
              value={ordenacao}
              onChange={(e) => definir('ordenar', e.target.value)}
              className="rounded-full border border-border bg-white px-3.5 py-2 text-sm"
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
        <div className="mb-4 flex items-center gap-3 text-sm text-muted-3" aria-live="polite">
          <span>
            {filtrados.length} de {deducoes.length} deduções
          </span>
          {filtroAtivo && (
            <button
              onClick={() => redefinir({ ordenar: ordenacao })}
              className="font-medium text-accent hover:underline"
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
        <p className="p-[18px] text-muted-3">
          {deducoes.length === 0 ? 'Nenhuma dedução lançada ainda.' : 'Nenhuma dedução corresponde ao filtro.'}
        </p>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}

function Campo({ rotulo, children }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-2">
      {rotulo}
      {children}
    </label>
  )
}
