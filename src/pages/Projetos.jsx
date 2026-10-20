import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  corDoProjeto,
  formatarData,
  formatarMoeda,
  instituicaoOpcoes,
  rotuloDe,
  rotuloProjeto,
  statusProjetoOpcoes,
} from '../data/dados'
import { useDadosFinanceirosProjeto, useFinanciadores, useProjetos } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'
import { FILTRO_SEM_FINANCIADOR, filtrarProjetos } from '../data/filtros'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import Paginacao from '../components/Paginacao'

// Linhas da planilha da lista filtrada (busca + financiador aplicados).
function linhasExportacao(projetos) {
  return [
    ['Nome', 'Apelido', 'Financiador', 'Instituição', 'Data início', 'Data fim', 'Valor orçado', 'Status'],
    ...projetos.map((p) => [
      p.nome ?? '',
      p.apelido ?? '',
      p.financiador ?? 'Sem financiador',
      p.instituicao ? rotuloDe(instituicaoOpcoes, p.instituicao) : '',
      formatarData(p.dataInicio),
      formatarData(p.dataFim),
      p.valorOrcado != null ? formatarMoeda(p.valorOrcado) : '',
      (p.status ?? []).map((s) => rotuloDe(statusProjetoOpcoes, s)).join(', '),
    ]),
  ]
}

// Orçado, gasto e saldo do projeto, no mesmo formato do cartão de rubrica da Consulta Financeira. Vêm de
// GET /projetos/{id}/dados-financeiros; enquanto carrega, ou se a rota falhar, saem da mesma conta com os
// campos do próprio projeto (gasto = só o executado pago e ativo, saldo = `saldoDisponivel`).
function DadosFinanceirosDoProjeto({ projeto: p }) {
  const dadosQ = useDadosFinanceirosProjeto(p.id)
  const dados = dadosQ.data
  const orcado = dados ? Number(dados.valorOrcado) : p.valorOrcado != null ? Number(p.valorOrcado) : null
  const gasto = dados ? Number(dados.totalExecutado) : Number(p.valorExecutado ?? 0)
  const saldo = dados ? Number(dados.saldo) : p.saldoDisponivel != null ? Number(p.saldoDisponivel) : null
  return (
    <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
      <dt className="text-[var(--color-muted-3)]">Orçado</dt>
      <dd className="text-right font-mono">{orcado != null ? formatarMoeda(orcado) : '—'}</dd>
      <dt className="text-[var(--color-muted-3)]">Gasto</dt>
      <dd className="text-right font-mono">{orcado != null ? formatarMoeda(gasto) : '—'}</dd>
      <dt className="text-[var(--color-muted-3)]">Saldo</dt>
      <dd className="text-right font-mono font-semibold" style={{ color: saldo != null && saldo < 0 ? 'var(--color-critical)' : undefined }}>
        {saldo != null ? formatarMoeda(saldo) : '—'}
      </dd>
    </dl>
  )
}

export default function Projetos() {
  // Busca e filtro ficam na URL (?q=...&financiador=...): sobrevivem ao F5 e podem ser compartilhados.
  const [params, setParams] = useSearchParams()
  const busca = params.get('q') ?? ''
  const filtroFinanciador = params.get('financiador') ?? ''
  const navigate = useNavigate()
  const ui = useUi()
  const projetosQ = useProjetos()
  const financiadoresQ = useFinanciadores()
  const projetos = projetosQ.data ?? []
  const financiadores = financiadoresQ.data ?? []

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

  const filtrados = filtrarProjetos(projetos, { busca, financiadorId: filtroFinanciador })
  const { exportar, exportando } = useExportarPlanilha({ recurso: 'projetos', nome: 'projetos.xlsx', linhas: () => linhasExportacao(filtrados) })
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
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2">
          <span aria-hidden="true" className="text-[var(--color-muted-4)]">⌕</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => definir('q', e.target.value)}
            placeholder="buscar por nome ou código"
            aria-label="Buscar projeto por nome ou código"
            className="flex-1 border-none bg-transparent outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filtro-financiador" className="text-sm text-[var(--color-muted-2)]">
            Financiador
          </label>
          <select
            id="filtro-financiador"
            value={filtroFinanciador}
            onChange={(e) => definir('financiador', e.target.value)}
            className="max-w-[260px] rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm"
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

        <button
          onClick={() => ui.openForm('projeto')}
          title="Novo projeto"
          aria-label="Novo projeto"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="adicionar" size={28} />
        </button>
        <button
          onClick={() => exportar(params)}
          disabled={filtrados.length === 0 || exportando}
          title="Exportar projetos filtrados"
          aria-label="Exportar projetos filtrados"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
        >
          <Icon name="download" size={17} />
        </button>
      </div>

      {projetosQ.isSuccess && (
        <div className="mb-4 flex items-center gap-3 text-sm text-[var(--color-muted-3)]" aria-live="polite">
          <span>
            {filtrados.length} de {projetos.length} projetos
          </span>
          {filtroAtivo && (
            <button
              onClick={() => setParams({}, { replace: true })}
              className="font-medium text-[var(--color-accent)] hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {projetosQ.isPending && <Carregando texto="Carregando projetos…" />}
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
            className="cursor-pointer rounded-xl border border-[var(--color-border)] p-[18px] hover:border-[var(--color-accent)] focus:outline-2 focus:outline-[var(--color-accent)]"
            // O card todo ganha a cor do projeto (a mesma usada na Consulta Financeira, por corDoProjeto), bem diluída em branco.
            style={{ background: `color-mix(in srgb, ${corDoProjeto(projetos, p.id).cor} 14%, var(--color-surface))` }}
          >
            <div className="mb-1 flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <div className="min-w-0 truncate text-2xl font-semibold">{rotuloProjeto(p)}</div>
                {p.instituicao && (
                  <span
                    className="shrink-0 rounded-full bg-[var(--color-app-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-muted-3)]"
                  >
                    {p.instituicao}
                  </span>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  ui.openForm('projeto', p)
                }}
                title="Editar"
                aria-label={`Editar ${rotuloProjeto(p)}`}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
              >
                <Icon name="editar" size={16} />
              </button>
            </div>
            <div className="text-[var(--color-muted-1)]">{p.financiador}</div>
            <div className="mb-2.5 font-mono text-xs text-[var(--color-muted-4)]">
              {formatarData(p.dataInicio)} - {formatarData(p.dataFim)}
            </div>
            <DadosFinanceirosDoProjeto projeto={p} />
            <div className="mb-1.5 text-[var(--color-muted-2)]">Descrição:</div>
            <p className="text-sm text-[var(--color-muted-3)]">{p.descricao || 'Sem descrição.'}</p>
          </div>
        ))}
      </div>
      {projetosQ.isSuccess && filtrados.length === 0 && (
        <div className="p-[18px] text-[var(--color-muted-3)]">
          {projetos.length === 0 ? 'Nenhum projeto cadastrado ainda.' : 'Nenhum projeto corresponde ao filtro.'}
        </div>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}
