import { caracterLimiarOpcoes, formatarData, rotuloDe } from '../data/dados'
import { montarAlerta, rotuloIntervalo, rotuloValorLimiar } from '../data/notificacoes'
import { useNotificacoesEntregues } from '../hooks/useDados'
import { useElementosDeAlerta } from '../hooks/useElementosDeAlerta'
import { Carregando, ErroCarga } from './Estados'

const COR_PADRAO = '#488399'

// Um card por notificação já entregue. Só o texto, na cor do limiar.
function CartaoAlerta({ a }) {
  const cor = a.cor ?? COR_PADRAO
  const caraterRotulo = rotuloDe(caracterLimiarOpcoes, a.carater).toLowerCase()
  const fem = a.artigoElemento === 'A'
  const esse = fem ? 'essa' : 'esse'
  const concluido = fem ? 'marcada como concluída' : 'marcado como concluído'
  return (
    <li className="rounded-[9px] border border-[var(--color-border)] bg-white p-3.5 text-[15px] leading-relaxed" style={{ borderLeft: `4px solid ${cor}` }}>
      {a.artigoElemento} {a.tipoElemento} <strong>{a.elemento}</strong> atingiu <strong>{rotuloValorLimiar(a.carater, a.valor)}</strong> de seu {caraterRotulo} no dia{' '}
      <strong>{formatarData(a.ultimoEnvio)}</strong>. {a.carater === 'CRONOGRAMA' ? 'Esse valor estava marcado' : 'Essa porcentagem estava marcada'} como alerta{' '}
      <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{a.limiar}</strong>. O sistema enviará notificações periódicas até que {esse} {a.tipoElemento}{' '}
      seja {concluido}. O intervalo entre as notificações foi definido para <strong>{rotuloIntervalo(a.intervalo)}</strong>.
    </li>
  )
}

// Conteúdo do sino: o histórico das notificações que o sistema já entregou, da mais recente para a mais antiga.
export default function AlertasPeek() {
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
    <ul aria-label="Notificações entregues" className="flex flex-col gap-2.5">
      {alertas.map((a) => (
        <CartaoAlerta key={a.id} a={a} />
      ))}
    </ul>
  )
}
