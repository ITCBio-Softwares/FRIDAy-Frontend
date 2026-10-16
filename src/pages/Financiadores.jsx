import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { corDoFinanciador, formatarMoeda } from '../data/dados'
import { filtrarFinanciadores } from '../data/filtros'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useFinanciadores, useProjetos } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'
import Paginacao from '../components/Paginacao'

// Linhas da planilha da lista filtrada (busca aplicada): nome, sigla, site, projetos vinculados, total orçado e status.
function linhasExportacao(financiadores, projetos) {
  return [
    ['Nome', 'Sigla', 'Site', 'Projetos', 'Total orçado', 'Status'],
    ...financiadores.map((f) => {
      const doFinanciador = projetos.filter((p) => p.financiadorId === f.id)
      const orcado = doFinanciador.reduce((soma, p) => soma + Number(p.valorOrcado ?? 0), 0)
      return [f.nome, f.sigla ?? '', f.site ?? '', doFinanciador.length, formatarMoeda(orcado), f.ativo === false ? 'Inativo' : 'Ativo']
    }),
  ]
}

function CartaoFinanciador({ financiador: f, projetos, aoEditar, cor }) {
  const orcado = projetos.reduce((soma, p) => soma + Number(p.valorOrcado ?? 0), 0)
  const iniciais = (f.sigla || f.nome).slice(0, 3).toUpperCase()
  const [logoQuebrada, setLogoQuebrada] = useState(false) // URL da logo inválida: volta para as iniciais

  return (
    <article
      className="flex min-h-[220px] max-w-[480px] flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-4 pt-[18px] shadow-sm"
      style={{ opacity: f.ativo === false ? 0.7 : 1, borderTop: `3px solid ${cor.cor}` }}
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg font-mono text-sm font-semibold"
          style={{ background: cor.fundo, color: cor.cor }}
        >
          {f.logoUrl && !logoQuebrada ? (
            <img src={f.logoUrl} alt="" className="h-full w-full object-contain" onError={() => setLogoQuebrada(true)} />
          ) : (
            iniciais
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 min-h-[2lh] text-[17px] font-semibold leading-snug" title={f.nome}>
            {f.nome}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted-3)]">
            {f.sigla && <span className="font-mono">{f.sigla}</span>}
            {f.ativo === false && (
              <span className="rounded-full bg-[var(--color-app-bg)] px-2 py-0.5 font-semibold">Inativo</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={aoEditar}
          title="Editar"
          aria-label={`Editar ${f.nome}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="editar" size={16} />
        </button>
      </div>

      <p className="mt-2.5 line-clamp-3 min-h-[3lh] text-sm text-[var(--color-muted-3)]">{f.descricao || 'Sem descrição.'}</p>

      {/* a linha do site sempre ocupa o mesmo espaço, com ou sem site, pra os cartões ficarem iguais */}
      <div className="mb-3 mt-1.5 h-5 min-w-0">
        {f.site && (
          <a
            href={f.site}
            target="_blank"
            rel="noopener noreferrer"
            className="block min-w-0 truncate text-sm leading-5 text-[var(--color-accent)] hover:underline"
          >
            {f.site.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>

      {/* empurra o rodapé pro final do cartão, não importa o tamanho da descrição acima (cartões esticam
          até a altura do maior da linha, na grade) */}
      {/* rodapé de altura fixa: contagem + botão na primeira linha e o valor orçado, sem quebrar, na segunda */}
      <div className="mt-auto border-t border-[var(--color-border-faint)] pt-3">
        <div className="flex h-9 items-center justify-between gap-3">
          <div className="text-sm font-semibold">
            {projetos.length} {projetos.length === 1 ? 'projeto' : 'projetos'}
          </div>
          {projetos.length > 0 && (
            <Link
              to={`/projetos?financiador=${f.id}`}
              className="shrink-0 rounded-lg border border-[var(--color-border-soft)] px-3 py-1.5 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-app-bg)]"
            >
              Ver projetos
            </Link>
          )}
        </div>
        <div className="mt-1 truncate font-mono text-xs text-[var(--color-muted-4)]">
          {projetos.length > 0 ? `${formatarMoeda(orcado)} orçados` : 'Nenhum projeto vinculado'}
        </div>
      </div>
    </article>
  )
}

export default function Financiadores() {
  // A busca fica na URL (?q=...): sobrevive ao F5 e pode ser compartilhada.
  const [params, setParams] = useSearchParams()
  const busca = params.get('q') ?? ''
  const ui = useUi()
  const consulta = useFinanciadores()
  const projetosQ = useProjetos()
  const financiadores = consulta.data ?? []
  const projetos = projetosQ.data ?? []
  const filtrados = filtrarFinanciadores(financiadores, busca)
  const { exportar, exportando } = useExportarPlanilha({
    recurso: 'financiadores',
    nome: 'financiadores.xlsx',
    linhas: () => linhasExportacao(filtrados, projetos),
  })
  const { pagina, totalPaginas, visiveis } = paginar(filtrados, Number(params.get('pagina')) || 1)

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
        <h2 className="mr-auto font-serif text-[26px] font-semibold">Financiadores</h2>
        <form
          role="search"
          aria-label="Buscar financiadores"
          onSubmit={(e) => e.preventDefault()}
          className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 sm:max-w-md"
        >
          <span aria-hidden="true" className="text-[var(--color-muted-4)]">⌕</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => definirBusca(e.target.value)}
            placeholder="buscar por nome, sigla ou site"
            aria-label="Buscar financiador por nome, sigla ou site"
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
          onClick={() => ui.openForm('financiador')}
          title="Novo financiador"
          aria-label="Novo financiador"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="adicionar" size={28} />
        </button>
        <button
          onClick={() => exportar(params)}
          disabled={filtrados.length === 0 || exportando}
          title="Exportar financiadores filtrados"
          aria-label="Exportar financiadores filtrados"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
        >
          <Icon name="download" size={17} />
        </button>
      </div>

      {consulta.isPending ? (
        <Carregando texto="Carregando financiadores…" />
      ) : consulta.isError ? (
        <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
      ) : financiadores.length === 0 ? (
        <p className="text-sm text-[var(--color-muted-4)]">Nenhum financiador cadastrado ainda.</p>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3 text-sm text-[var(--color-muted-3)]" aria-live="polite">
            <span>
              {filtrados.length} de {financiadores.length} financiadores
            </span>
            {busca && (
              <button type="button" onClick={() => definirBusca('')} className="font-medium text-[var(--color-accent)] hover:underline">
                Limpar busca
              </button>
            )}
          </div>

          {filtrados.length === 0 ? (
            <p className="text-[var(--color-muted-3)]">Nenhum financiador corresponde à busca.</p>
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
                {visiveis.map((f) => (
                  <CartaoFinanciador
                    key={f.id}
                    financiador={f}
                    projetos={projetos.filter((p) => p.financiadorId === f.id)}
                    aoEditar={() => ui.openForm('financiador', f)}
                    cor={corDoFinanciador(financiadores, f.id)}
                  />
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
