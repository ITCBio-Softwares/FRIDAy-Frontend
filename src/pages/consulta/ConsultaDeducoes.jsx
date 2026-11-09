import { Link } from 'react-router-dom'
import { situacaoFinanceiraOpcoes } from '../../data/enums'
import { corPorPosicao } from '../../data/cores'
import { filtrarDeducoes, ordenacaoDeducoesOpcoes, ordenarDeducoes } from '../../data/filtros'
import { useExportarPlanilha } from '../../hooks/useExportarPlanilha'
import { paginar } from '../../data/paginacao'
import { useContas, useDeducoes, useFinanciadores, useProjetos, useRubricas } from '../../hooks/useDados'
import { useUi } from '../../context/useUi'
import { Carregando, ErroCarga } from '../../components/Estados'
import Paginacao from '../../components/Paginacao'
import { InputNumerico } from '../../components/formulario/campos/InputNumerico'
import { useFiltrosNaUrl } from '../../hooks/useFiltrosNaUrl'
import { BotaoIcone } from '../../components/Botoes'
import { CampoDeBusca } from '../../components/CaixaDeBusca'
import { CampoDeFiltro, CLASSE_FILTRO, SelectDeFiltro } from '../../components/CampoDeFiltro'
import { CartaoDeducao } from './CartaoDeducao'
import { linhasExportacaoDeducoes } from '../../data/exportacao'

// Consulta de Lançamentos: todos os lançamentos financeiros do sistema (não só os de uma rubrica), com busca,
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
  const { exportar, exportando } = useExportarPlanilha({
    nome: 'deducoes.xlsx',
    linhas: () => linhasExportacaoDeducoes(filtrados),
  })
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
            <span>Lançamentos</span>
          </nav>
          <h2 className="font-serif text-[26px] font-semibold">Consulta de Lançamentos</h2>
        </div>
        <BotaoIcone icone="adicionar" rotulo="Novo lançamento" onClick={() => ui.openForm('deducao')} />
        <BotaoIcone
          contorno
          icone="download"
          rotulo="Exportar lançamentos filtrados"
          onClick={() => exportar()}
          disabled={filtrados.length === 0 || exportando}
        />
      </div>

      <form
        role="search"
        aria-label="Buscar e filtrar lançamentos"
        onSubmit={(e) => e.preventDefault()}
        className="mb-4 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-end gap-3">
          <CampoDeBusca
            valor={filtro.busca}
            aoMudar={(v) => definir('q', v)}
            placeholder="buscar por rubrica, nota fiscal ou observação"
            rotuloInput="Buscar lançamento"
            className="min-w-[320px]"
          />

          <CampoDeFiltro rotulo="Projeto">
            <SelectDeFiltro value={filtro.projetoId} onChange={(e) => definir('projeto', e.target.value)}>
              <option value="">Todos</option>
              {projetos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.apelido || p.nome}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Financiador">
            <SelectDeFiltro value={filtro.financiadorId} onChange={(e) => definir('financiador', e.target.value)}>
              <option value="">Todos</option>
              {financiadores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.sigla || f.nome}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Conta">
            <SelectDeFiltro value={filtro.contaId} onChange={(e) => definir('conta', e.target.value)}>
              <option value="">Todas</option>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Etapa">
            <SelectDeFiltro value={filtro.etapa} onChange={(e) => definir('etapa', e.target.value)}>
              <option value="">Todas</option>
              {numerosDeEtapa.map((n) => (
                <option key={n} value={n}>
                  Etapa {n}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <CampoDeFiltro rotulo="Rubrica">
            <SelectDeFiltro value={filtro.rubricaId} onChange={(e) => definir('rubrica', e.target.value)}>
              <option value="">Todas</option>
              {rubricas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.projeto ? `${r.nome} (${r.projeto})` : r.nome}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Status">
            <SelectDeFiltro value={filtro.status} onChange={(e) => definir('status', e.target.value)}>
              <option value="">Todos</option>
              {situacaoFinanceiraOpcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Data de">
            <input type="date" value={filtro.dataDe} onChange={(e) => definir('de', e.target.value)} className={CLASSE_FILTRO} />
          </CampoDeFiltro>
          <CampoDeFiltro rotulo="Data até">
            <input type="date" value={filtro.dataAte} onChange={(e) => definir('ate', e.target.value)} className={CLASSE_FILTRO} />
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Valor de (R$)">
            <InputNumerico valor={filtro.valorMin} aoMudar={(v) => definir('valorMin', v)} className={`w-28 ${CLASSE_FILTRO}`} />
          </CampoDeFiltro>
          <CampoDeFiltro rotulo="Valor até (R$)">
            <InputNumerico valor={filtro.valorMax} aoMudar={(v) => definir('valorMax', v)} className={`w-28 ${CLASSE_FILTRO}`} />
          </CampoDeFiltro>

          <CampoDeFiltro rotulo="Ordenar por">
            <SelectDeFiltro value={ordenacao} onChange={(e) => definir('ordenar', e.target.value)}>
              {ordenacaoDeducoesOpcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </SelectDeFiltro>
          </CampoDeFiltro>
        </div>
      </form>

      {deducoesQ.isSuccess && (
        <div className="mb-4 flex items-center gap-3 text-sm text-muted-3" aria-live="polite">
          <span>
            {filtrados.length} de {deducoes.length} lançamentos
          </span>
          {filtroAtivo && (
            <button onClick={() => redefinir({ ordenar: ordenacao })} className="font-medium text-accent hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {deducoesQ.isPending && <Carregando texto="Carregando lançamentos…" forma="cartoes" />}
      {deducoesQ.isError && <ErroCarga erro={deducoesQ.error} aoTentarNovamente={deducoesQ.refetch} />}

      {deducoesQ.isSuccess && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {visiveis.map((d) => (
            <CartaoDeducao
              key={d.id}
              d={d}
              cor={corPorPosicao(projetos, d.projetoId)}
              aoEditar={() => ui.openForm('deducao', d)}
              aoCriarLembrete={() => ui.openForm('deducao', d, { lembrarPagamento: true })}
            />
          ))}
        </div>
      )}
      {deducoesQ.isSuccess && filtrados.length === 0 && (
        <p className="p-[18px] text-muted-3">
          {deducoes.length === 0 ? 'Nenhum lançamento feito ainda.' : 'Nenhum lançamento corresponde ao filtro.'}
        </p>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}
