import { useState } from 'react'
import { caracterLimiarOpcoes, formatarData, rotuloDe } from '../data/dados'
import { montarAlerta, rotuloIntervalo, rotuloValorLimiar } from '../data/notificacoes'
import { useNotificacoesEntregues } from '../hooks/useDados'
import { useElementosDeAlerta } from '../hooks/useElementosDeAlerta'
import { useModalAcessivel } from '../hooks/useModalAcessivel'
import { Carregando, ErroCarga } from './Estados'

const COR_PADRAO = '#488399'
const POR_PAGINA = 10 // cards mostrados de início e a cada "Ver mais"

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
      style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 12%, var(--color-surface))` }}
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
  const entreguesQ = useNotificacoesEntregues()
  const entregues = entreguesQ.data ?? []
  const elementos = useElementosDeAlerta(entregues.length > 0)

  if (entreguesQ.isPending) return <Carregando texto="Carregando alertas…" />
  if (entreguesQ.isError) return <ErroCarga erro={entreguesQ.error} aoTentarNovamente={entreguesQ.refetch} />
  if (entregues.length === 0) return <p className="text-center text-sm text-[var(--color-muted-4)]">Nenhuma notificação entregue ainda.</p>
  if (elementos.erro) return <ErroCarga erro={elementos.erro} aoTentarNovamente={elementos.refazer} />
  if (!elementos.pronto) return <Carregando texto="Carregando alertas…" />

  const alertas = entregues
    .map((n) => montarAlerta(n, elementos.limiares, elementos.dados))
    .filter(Boolean)
    .sort((x, y) => Date.parse(y.ultimoEnvio) - Date.parse(x.ultimoEnvio))

  return (
    <div className="flex flex-col gap-3">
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
