import { useNavigate } from 'react-router-dom'
import { formatarData, rotuloProjeto } from '../data/formatadores'
import { corPorPosicao } from '../data/cores'
import { useDadosFinanceirosProjeto, useFinanciadores, useProjetos, useProjetosComInativos } from '../hooks/useDados'
import { FiltroInativos } from '../components/FiltroInativos'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import { FILTRO_SEM_FINANCIADOR, filtrarProjetos } from '../data/filtros'
import { linhasExportacaoProjetos } from '../data/exportacao'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import Paginacao from '../components/Paginacao'
import { useFiltrosNaUrl } from '../hooks/useFiltrosNaUrl'
import { BotaoEditar, BotaoIcone } from '../components/Botoes'
import { BotaoReativar } from '../components/BotaoReativar'
import { CampoDeBusca } from '../components/CaixaDeBusca'
import { ResumoFinanceiro } from '../components/ResumoFinanceiro'

// Aprovado, gasto e saldo do projeto, no mesmo formato do cartão de rubrica da Consulta Financeira. Vêm de
// GET /projetos/{id}/dados-financeiros; enquanto carrega, ou se a rota falhar, saem da mesma conta com os
// campos do próprio projeto (gasto = só o executado pago e ativo, saldo = `saldoDisponivel`).
function DadosFinanceirosDoProjeto({ projeto: p }) {
  const dadosQ = useDadosFinanceirosProjeto(p.id)
  const dados = dadosQ.data
  const orcado = dados ? Number(dados.valorOrcado) : p.valorOrcado != null ? Number(p.valorOrcado) : null
  const gasto = dados ? Number(dados.totalExecutado) : Number(p.valorExecutado ?? 0)
  const saldo = dados ? Number(dados.saldo) : p.saldoDisponivel != null ? Number(p.saldoDisponivel) : null
  return <ResumoFinanceiro orcado={orcado} gasto={gasto} saldo={saldo} className="mb-3" />
}

export default function Projetos() {
  // Busca e filtro ficam na URL (?q=...&financiador=...): sobrevivem ao F5 e podem ser compartilhados.
  const { params, definir, definirPagina, redefinir } = useFiltrosNaUrl()
  const busca = params.get('q') ?? ''
  const filtroFinanciador = params.get('financiador') ?? ''
  const navigate = useNavigate()
  const ui = useUi()
  const mostrarInativos = params.get('inativos') === '1'
  const ativosQ = useProjetos()
  const comInativosQ = useProjetosComInativos({ enabled: mostrarInativos })
  const projetosQ = mostrarInativos ? comInativosQ : ativosQ
  const financiadoresQ = useFinanciadores()
  const projetos = projetosQ.data ?? []
  const financiadores = financiadoresQ.data ?? []

  const filtrados = filtrarProjetos(projetos, { busca, financiadorId: filtroFinanciador })
  const { exportar, exportando } = useExportarPlanilha({
    nome: 'projetos.xlsx',
    linhas: () => linhasExportacaoProjetos(filtrados),
  })
  const contagem = (id) => projetos.filter((p) => (id === FILTRO_SEM_FINANCIADOR ? !p.financiadorId : p.financiadorId === id)).length
  const semFinanciador = contagem(FILTRO_SEM_FINANCIADOR)
  const filtroAtivo = !!(busca || filtroFinanciador)
  const { pagina, totalPaginas, visiveis } = paginar(filtrados, Number(params.get('pagina')) || 1)

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <form
          role="search"
          aria-label="Filtrar projetos"
          onSubmit={(e) => e.preventDefault()}
          className="flex min-w-[220px] flex-1 flex-wrap items-center gap-3"
        >
          <CampoDeBusca
            valor={busca}
            aoMudar={(v) => definir('q', v)}
            placeholder="buscar por nome ou código"
            rotuloInput="Buscar projeto por nome ou código"
            className="min-w-[220px]"
          />

          <div className="flex items-center gap-2">
            <label htmlFor="filtro-financiador" className="text-sm text-muted-2">
              Financiador
            </label>
            <select
              id="filtro-financiador"
              value={filtroFinanciador}
              onChange={(e) => definir('financiador', e.target.value)}
              className="max-w-[260px] rounded-full border border-border bg-white px-3.5 py-2 text-sm"
              style={filtroFinanciador ? { borderColor: 'var(--color-accent)', background: 'var(--color-accent-soft)' } : undefined}
            >
              <option value="">Todos ({projetos.length})</option>
              {financiadores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.sigla || f.nome} ({contagem(f.id)})
                </option>
              ))}
              {semFinanciador > 0 && <option value={FILTRO_SEM_FINANCIADOR}>Sem financiador ({semFinanciador})</option>}
            </select>
          </div>
        </form>

        <FiltroInativos marcado={mostrarInativos} aoMudar={(v) => definir('inativos', v ? '1' : '')} />
        <BotaoIcone icone="adicionar" rotulo="Novo projeto" onClick={() => ui.openForm('projeto')} />
        <BotaoIcone
          contorno
          icone="download"
          rotulo="Exportar projetos filtrados"
          onClick={() => exportar()}
          disabled={filtrados.length === 0 || exportando}
        />
      </div>

      {projetosQ.isSuccess && (
        <div className="mb-4 flex items-center gap-3 text-sm text-muted-3" aria-live="polite">
          <span>
            {filtrados.length} de {projetos.length} projetos
          </span>
          {filtroAtivo && (
            <button onClick={() => redefinir()} className="font-medium text-accent hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {projetosQ.isPending && <Carregando texto="Carregando projetos…" forma="cartoes" />}
      {projetosQ.isError && <ErroCarga erro={projetosQ.error} aoTentarNovamente={projetosQ.refetch} />}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {visiveis.map((p) => (
          <div
            key={p.id}
            onClick={() => navigate(`/projetos/${p.id}`)}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                navigate(`/projetos/${p.id}`)
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Ver detalhes do projeto ${rotuloProjeto(p)}`}
            className="cursor-pointer rounded-xl border border-border p-[18px] hover:border-accent focus:outline-2 focus:outline-accent"
            // O card todo ganha a cor do projeto (a mesma usada na Consulta Financeira, por corPorPosicao), bem diluída em branco.
            style={{
              background: `color-mix(in srgb, ${corPorPosicao(projetos, p.id).cor} 14%, var(--color-surface))`,
              opacity: p.ativo === false ? 0.7 : 1,
            }}
          >
            <div className="mb-1 flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <div className="min-w-0 truncate text-2xl font-semibold">{rotuloProjeto(p)}</div>
                {p.ativo === false && (
                  <span className="shrink-0 rounded-full bg-app-bg px-2 py-0.5 text-[11px] font-semibold text-muted-3">Inativo</span>
                )}
                {p.instituicao && (
                  <span className="shrink-0 rounded-full bg-app-bg px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-3">
                    {p.instituicao}
                  </span>
                )}
              </div>
              {p.ativo === false ? (
                <BotaoReativar recurso="projetos" id={p.id} tipo="Projeto" nome={rotuloProjeto(p)} />
              ) : (
                <BotaoEditar
                  rotulo={`Editar ${rotuloProjeto(p)}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    ui.openForm('projeto', p)
                  }}
                />
              )}
            </div>
            <div className="text-muted-1">{p.financiador}</div>
            <div className="mb-2.5 font-mono text-xs text-muted-4">
              {formatarData(p.dataInicio)} - {formatarData(p.dataFim)}
            </div>
            <DadosFinanceirosDoProjeto projeto={p} />
            <div className="mb-1.5 text-muted-2">Descrição:</div>
            <p className="text-sm text-muted-3">{p.descricao || 'Sem descrição.'}</p>
          </div>
        ))}
      </div>
      {projetosQ.isSuccess && filtrados.length === 0 && (
        <div className="p-[18px] text-muted-3">
          {projetos.length === 0 ? 'Nenhum projeto cadastrado ainda.' : 'Nenhum projeto corresponde ao filtro.'}
        </div>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}
