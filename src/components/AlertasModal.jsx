import { useState } from 'react'
import { caracterLimiarOpcoes, formatarData, rotuloDe } from '../data/dados'
import { montarAlerta, rotuloIntervalo, rotuloValorLimiar } from '../data/notificacoes'
import { useNotificacoesEntregues, useProjetos } from '../hooks/useDados'
import { useElementosDeAlerta } from '../hooks/useElementosDeAlerta'
import { useModalAcessivel } from '../hooks/useModalAcessivel'
import { Carregando, ErroCarga } from './Estados'

const COR_PADRAO = '#488399'
const POR_PAGINA = 10 // cards mostrados de início e a cada "Ver mais"
const SEM_FILTRO = { projetoId: '', carater: '', dataInicio: '', dataFim: '' }
const CLASSE_CAMPO = 'rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm'

function Campo({ rotulo, children }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-[var(--color-muted-3)]">
      {rotulo}
      {children}
    </label>
  )
}

// Os três filtros (projeto, caráter e período) são do backend: cada mudança refaz GET /notificacoes.
function FiltrosDeAlertas({ filtro, aoMudar, projetos }) {
  const definir = (chave) => (e) => aoMudar({ ...filtro, [chave]: e.target.value })
  const ativo = Object.values(filtro).some(Boolean)
  return (
    <form role="search" aria-label="Filtrar alertas" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3">
      <Campo rotulo="Projeto">
        <select value={filtro.projetoId} onChange={definir('projetoId')} className={CLASSE_CAMPO}>
          <option value="">Todos</option>
          {projetos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.apelido || p.nome}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Caráter">
        <select value={filtro.carater} onChange={definir('carater')} className={CLASSE_CAMPO}>
          <option value="">Todos</option>
          {caracterLimiarOpcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="De">
        <input type="date" value={filtro.dataInicio} max={filtro.dataFim || undefined} onChange={definir('dataInicio')} className={CLASSE_CAMPO} />
      </Campo>
      <Campo rotulo="Até">
        <input type="date" value={filtro.dataFim} min={filtro.dataInicio || undefined} onChange={definir('dataFim')} className={CLASSE_CAMPO} />
      </Campo>
      {ativo && (
        <button type="button" onClick={() => aoMudar(SEM_FILTRO)} className="rounded-md px-3 py-2 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]">
          Limpar filtros
        </button>
      )}
    </form>
  )
}

// Um card por notificação já entregue. Só o texto; borda e fundo na cor do limiar (como o alerta de entrada).
function CartaoAlerta({ a }) {
  const cor = a.cor ?? COR_PADRAO
  const caraterRotulo = rotuloDe(caracterLimiarOpcoes, a.carater).toLowerCase()
  const fem = a.artigoElemento === 'A'
  const esse = fem ? 'essa' : 'esse'
  const concluido = fem ? 'marcada como concluída' : 'marcado como concluído'
  return (
    <li
      className="rounded-[9px] border-2 p-3.5 text-[15px] leading-relaxed"
      style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 12%, white)` }}
    >
      {a.artigoElemento} {a.tipoElemento} <strong>{a.elemento}</strong> atingiu <strong>{rotuloValorLimiar(a.carater, a.valor)}</strong> de seu {caraterRotulo} no dia{' '}
      <strong>{formatarData(a.ultimoEnvio)}</strong>. {a.carater === 'CRONOGRAMA' ? 'Esse valor estava marcado' : 'Essa porcentagem estava marcada'} como alerta{' '}
      <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{a.limiar}</strong>. O sistema enviará notificações periódicas até que {esse} {a.tipoElemento}{' '}
      seja {concluido}. O intervalo entre as notificações foi definido para <strong>{rotuloIntervalo(a.intervalo)}</strong>.
    </li>
  )
}

// Conteúdo do sino: o histórico das notificações que o sistema já entregou, da mais recente para a mais antiga,
// 10 de cada vez.
// Conteúdo da janela de alertas: a lista (10 por vez, com "Ver mais") das notificações já entregues.
export function AlertasPeek() {
  const [limite, setLimite] = useState(POR_PAGINA)
  const [filtro, setFiltro] = useState(SEM_FILTRO)
  const entreguesQ = useNotificacoesEntregues(filtro)
  const projetosQ = useProjetos()
  const entregues = entreguesQ.data ?? []
  const elementos = useElementosDeAlerta(entregues.length > 0)
  const mudarFiltro = (novo) => {
    setFiltro(novo)
    setLimite(POR_PAGINA)
  }
  const filtrando = Object.values(filtro).some(Boolean)

  const corpo = () => {
    if (entreguesQ.isPending) return <Carregando texto="Carregando alertas…" />
    if (entreguesQ.isError) return <ErroCarga erro={entreguesQ.error} aoTentarNovamente={entreguesQ.refetch} />
    if (entregues.length === 0) {
      return (
        <p className="text-center text-sm text-[var(--color-muted-4)]">
          {filtrando ? 'Nenhuma notificação entregue com esses filtros.' : 'Nenhuma notificação entregue ainda.'}
        </p>
      )
    }
    if (elementos.erro) return <ErroCarga erro={elementos.erro} aoTentarNovamente={elementos.refazer} />
    if (!elementos.pronto) return <Carregando texto="Carregando alertas…" />

    const alertas = entregues
      .map((n) => montarAlerta(n, elementos.limiares, elementos.dados))
      .filter(Boolean)
      .sort((x, y) => Date.parse(y.ultimoEnvio) - Date.parse(x.ultimoEnvio))

    return (
      <>
        <ul aria-label="Notificações entregues" className="flex flex-col gap-2.5">
          {alertas.slice(0, limite).map((a) => (
            <CartaoAlerta key={a.id} a={a} />
          ))}
        </ul>
        {alertas.length > limite && (
          <button
            type="button"
            onClick={() => setLimite((l) => l + POR_PAGINA)}
            className="self-center rounded-md border border-[var(--color-border-soft)] px-4 py-1.5 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
          >
            Ver mais ({alertas.length - limite} {alertas.length - limite === 1 ? 'restante' : 'restantes'})
          </button>
        )}
      </>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <FiltrosDeAlertas filtro={filtro} aoMudar={mudarFiltro} projetos={projetosQ.data ?? []} />
      {corpo()}
    </div>
  )
}

// Janela (center peek) do sino do menu superior, aberta pelo UiProvider. Esc, clique fora ou ✕ fecham.
export default function AlertasModal({ aoFechar }) {
  const refModal = useModalAcessivel(true)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div
        ref={refModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-peek-alertas"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="titulo-peek-alertas" className="font-serif text-lg font-semibold">
            Alertas
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)]"
          >
            ✕
          </button>
        </div>
        <AlertasPeek />
      </div>
    </div>
  )
}
