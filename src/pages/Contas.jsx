import { useSearchParams } from 'react-router-dom'
import { corDoFinanciador } from '../data/dados'
import { filtrarContas } from '../data/filtros'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useContas, useFinanciadores } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'
import Paginacao from '../components/Paginacao'

// Linhas da planilha da lista filtrada: nome, financiador, identificador e status.
function linhasExportacao(contas) {
  return [
    ['Nome', 'Financiador', 'Identificador', 'Status'],
    ...contas.map((c) => [c.nome, c.financiador ?? '', c.identificador ?? '', c.ativo === false ? 'Inativa' : 'Ativa']),
  ]
}

// Cartão retangular e compacto, sem ícone nem imagem: financiador no alto, o nome e os dados da conta (o
// identificador separado por " · ") logo abaixo, sem espaços vazios entre eles.
function CartaoConta({ conta: c, aoEditar, cor }) {
  const dados = (c.identificador ?? '').split('·').map((d) => d.trim()).filter(Boolean)

  return (
    <article
      className="relative flex flex-col gap-2 rounded-xl border border-[var(--color-border)] p-4 shadow-sm"
      // O card todo ganha a cor do financiador da conta (a mesma do cartão dele), bem diluída em branco.
      style={{ opacity: c.ativo === false ? 0.7 : 1, background: cor ? `color-mix(in srgb, ${cor.cor} 14%, var(--color-surface))` : 'var(--color-surface)' }}
    >
      <button
        type="button"
        onClick={aoEditar}
        title="Editar"
        aria-label={`Editar ${c.nome}`}
        className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
      >
        <Icon name="editar" size={16} />
      </button>

      <div className="min-w-0 pr-9 text-xs font-medium uppercase tracking-wide text-[var(--color-muted-3)]">
        {c.financiador}
        {c.ativo === false && <span className="ml-2 rounded-full bg-[var(--color-app-bg)] px-2 py-0.5 font-semibold normal-case">Inativa</span>}
      </div>

      <h3 className="line-clamp-2 min-w-0 text-[19px] font-semibold leading-snug" title={c.nome}>
        {c.nome}
      </h3>

      <ul className="min-w-0 space-y-0.5 border-t border-[var(--color-border-soft)] pt-2 text-sm text-[var(--color-muted-3)]">
        {dados.length > 0 ? dados.map((d) => <li key={d} className="truncate" title={d}>{d}</li>) : <li>Sem identificador cadastrado.</li>}
      </ul>
    </article>
  )
}

// Contas bancárias (de quem é o dinheiro: um financiador externo, ou a própria ITCBio quando ela executa
// diretamente): mesmo molde de Financiadores.jsx. Ver docs/PROPOSTA_ROTAS_FINANCEIRO.md — rota ainda não
// existe no backend real (VITE_USE_MOCKS=true pra ver dados de verdade).
export default function Contas() {
  // A busca fica na URL (?q=...): sobrevive ao F5 e pode ser compartilhada.
  const [params, setParams] = useSearchParams()
  const busca = params.get('q') ?? ''
  const ui = useUi()
  const consulta = useContas()
  const financiadores = useFinanciadores().data ?? []
  const contas = consulta.data ?? []
  const filtradas = filtrarContas(contas, busca)
  const { exportar, exportando } = useExportarPlanilha({
    recurso: 'contas',
    nome: 'contas.xlsx',
    linhas: () => linhasExportacao(filtradas),
  })
  const { pagina, totalPaginas, visiveis } = paginar(filtradas, Number(params.get('pagina')) || 1)

  const definirBusca = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor) proximo.set('q', valor)
    else proximo.delete('q')
    proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  const definirPagina = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor > 1) proximo.set('pagina', String(valor))
    else proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-serif text-[26px] font-semibold">Contas</h2>
        <form
          role="search"
          aria-label="Buscar contas"
          onSubmit={(e) => e.preventDefault()}
          className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 sm:max-w-md"
        >
          <span aria-hidden="true" className="text-[var(--color-muted-4)]">⌕</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => definirBusca(e.target.value)}
            placeholder="buscar por nome, identificador ou financiador"
            aria-label="Buscar conta por nome, identificador ou financiador"
            className="flex-1 border-none bg-transparent outline-none"
          />
          {busca && (
            <button
              type="button"
              onClick={() => definirBusca('')}
              aria-label="Apagar o texto da busca"
              className="text-[var(--color-muted-3)] hover:text-[var(--color-ink)]"
            >
              ✕
            </button>
          )}
        </form>
        <button
          onClick={() => ui.openForm('conta')}
          title="Nova conta"
          aria-label="Nova conta"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="adicionar" size={28} />
        </button>
        <button
          onClick={() => exportar(params)}
          disabled={filtradas.length === 0 || exportando}
          title="Exportar contas filtradas"
          aria-label="Exportar contas filtradas"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
        >
          <Icon name="download" size={17} />
        </button>
      </div>

      {consulta.isPending ? (
        <Carregando texto="Carregando contas…" />
      ) : consulta.isError ? (
        <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
      ) : contas.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhuma conta cadastrada ainda.</p>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3 text-sm text-[var(--color-muted-3)]" aria-live="polite">
            <span>
              {filtradas.length} de {contas.length} contas
            </span>
            {busca && (
              <button type="button" onClick={() => definirBusca('')} className="font-medium text-[var(--color-accent)] hover:underline">
                Limpar busca
              </button>
            )}
          </div>

          {filtradas.length === 0 ? (
            <p className="text-[var(--color-muted-3)]">Nenhuma conta corresponde à busca.</p>
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
                {visiveis.map((c) => (
                  <CartaoConta key={c.id} conta={c} aoEditar={() => ui.openForm('conta', c)} cor={corDoFinanciador(financiadores, c.financiadorId)} />
                ))}
              </div>
              <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
            </>
          )}
        </>
      )}
    </div>
  )
}
