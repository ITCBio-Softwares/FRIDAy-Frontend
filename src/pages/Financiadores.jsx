import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatarMoeda, rotacaoCores } from '../data/dados'
import { filtrarFinanciadores } from '../data/filtros'
import { useFinanciadores, useProjetos } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'

// Faixa horizontal com rolagem por encaixe (scroll-snap). Os cartões têm largura mínima e crescem
// para ocupar a linha: com poucos financiadores preenchem a página; com muitos, rolam.
function Carrossel({ rotulo, total, children }) {
  const faixa = useRef(null)
  const [pode, setPode] = useState({ esquerda: false, direita: false })

  const atualizar = useCallback(() => {
    const el = faixa.current
    if (!el) return
    setPode({
      esquerda: el.scrollLeft > 4,
      direita: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    })
  }, [])

  useEffect(() => {
    const el = faixa.current
    if (!el) return
    atualizar()
    const observador = new ResizeObserver(atualizar)
    observador.observe(el)
    return () => observador.disconnect()
  }, [atualizar, total])

  const rolar = (sentido) => faixa.current?.scrollBy({ left: sentido * faixa.current.clientWidth * 0.9, behavior: 'smooth' })

  const seta = (sentido, visivel, texto) =>
    visivel && (
      <button
        type="button"
        onClick={() => rolar(sentido)}
        aria-label={texto}
        className={`absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--color-border)] bg-white text-2xl text-[var(--color-muted-1)] shadow-md hover:bg-[var(--color-app-bg)] ${
          sentido < 0 ? '-left-3' : '-right-3'
        }`}
      >
        {sentido < 0 ? '‹' : '›'}
      </button>
    )

  return (
    <div className="relative">
      {seta(-1, pode.esquerda, 'Financiadores anteriores')}
      {seta(1, pode.direita, 'Próximos financiadores')}
      <div
        ref={faixa}
        onScroll={atualizar}
        role="region"
        aria-label={rotulo}
        tabIndex={0}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-4 pt-1 [scrollbar-width:thin]"
      >
        {children}
      </div>
    </div>
  )
}

function CartaoFinanciador({ financiador: f, projetos, aoEditar, cor }) {
  const orcado = projetos.reduce((soma, p) => soma + Number(p.valorOrcado ?? 0), 0)
  const iniciais = (f.sigla || f.nome).slice(0, 3).toUpperCase()
  const [logoQuebrada, setLogoQuebrada] = useState(false) // URL da logo inválida: volta para as iniciais

  return (
    <article
      className="grid min-h-[220px] max-w-[520px] shrink-0 grow basis-[300px] snap-start grid-rows-[3rem_1fr_1.25rem_auto] gap-y-2.5 overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-4 pt-[18px] shadow-sm"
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
          <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug" title={f.nome}>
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

      <p className="line-clamp-3 min-h-0 text-sm text-[var(--color-muted-3)]">{f.descricao || 'Sem descrição.'}</p>

      {/* A linha do site é sempre reservada: sem ela, os rodapés dos cartões ficariam em alturas diferentes. */}
      <div className="min-w-0">
        {f.site && (
          <a
            href={f.site}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-sm leading-5 text-[var(--color-accent)] hover:underline"
          >
            {f.site.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>

      <div className="flex items-end justify-between gap-3 border-t border-[var(--color-border-faint)] pt-3">
        <div>
          <div className="text-sm font-semibold">
            {projetos.length} {projetos.length === 1 ? 'projeto' : 'projetos'}
          </div>
          <div className="font-mono text-xs text-[var(--color-muted-4)]">
            {projetos.length > 0 ? `${formatarMoeda(orcado)} orçados` : 'Nenhum projeto vinculado'}
          </div>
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

  const definirBusca = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor) proximo.set('q', valor)
    else proximo.delete('q')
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
            <Carrossel key={busca} rotulo="Lista de financiadores" total={filtrados.length}>
              {filtrados.map((f, i) => (
                <CartaoFinanciador
                  key={f.id}
                  financiador={f}
                  projetos={projetos.filter((p) => p.financiadorId === f.id)}
                  aoEditar={() => ui.openForm('financiador', f)}
                  cor={rotacaoCores[i % rotacaoCores.length]}
                />
              ))}
            </Carrossel>
          )}
        </>
      )}
    </div>
  )
}
