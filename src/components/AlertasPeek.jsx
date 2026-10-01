import { corNivelAlerta, formatarData, nivelAlertaOpcoes, rotuloDe } from '../data/dados'
import { useAlertas } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from './Estados'
import Icon from './Icon'

// Fundo suave do círculo do alerta, na mesma cor do nível (sem criar outro token: é só a cor com baixa opacidade).
const fundoNivel = (nivel) => `color-mix(in srgb, ${corNivelAlerta[nivel]} 16%, white)`

function Coluna({ titulo, itens, lidos, marcar }) {
  return (
    <section>
      <div className="mb-3 text-center text-[17px] text-[var(--color-muted-2)]">{titulo}</div>
      {itens.length === 0 ? (
        <p className="text-center text-sm text-[var(--color-muted-4)]">Nenhum alerta nesta categoria.</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {itens.map((a) => {
            const lido = lidos.includes(a.id)
            return (
              <div
                key={a.id}
                className="flex gap-3 rounded-[9px] border border-[var(--color-border)] bg-white p-3"
                style={{ opacity: lido ? 0.45 : 1, borderLeft: `3px solid ${corNivelAlerta[a.nivel]}` }}
              >
                <div
                  aria-hidden="true"
                  className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full font-bold"
                  style={{ background: fundoNivel(a.nivel), color: corNivelAlerta[a.nivel] }}
                >
                  !
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <span className="font-semibold">{a.titulo}</span>
                    <button
                      onClick={() => marcar(a.id)}
                      title={lido ? 'Marcar como não lido' : 'Marcar como lido'}
                      aria-label={`${lido ? 'Marcar como não lido' : 'Marcar como lido'}: ${a.titulo}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-soft)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                    >
                      <Icon name="check" size={14} className={lido ? 'opacity-40' : ''} />
                    </button>
                  </div>
                  <div className="my-0.5 mb-2 text-[var(--color-muted-2)]">{a.mensagem || a.contexto || 'Sem descrição.'}</div>
                  <div className="flex items-center justify-between gap-2.5 text-xs">
                    <span className="font-bold" style={{ color: corNivelAlerta[a.nivel] }}>
                      {rotuloDe(nivelAlertaOpcoes, a.nivel)}
                    </span>
                    <span className="font-mono text-[var(--color-muted-4)]">{formatarData(a.criadoEm)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default function AlertasPeek() {
  const { alertasLidos, alternarAlertaLido } = useUi()
  const consulta = useAlertas()

  if (consulta.isPending) return <Carregando texto="Carregando alertas…" />
  if (consulta.isError) return <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />

  const cronograma = consulta.data.filter((a) => a.grupo === 'cronograma')
  const orcamento = consulta.data.filter((a) => a.grupo === 'orcamento')

  return (
    <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2">
      <Coluna titulo="Cronograma" itens={cronograma} lidos={alertasLidos} marcar={alternarAlertaLido} />
      <Coluna titulo="Orçamento" itens={orcamento} lidos={alertasLidos} marcar={alternarAlertaLido} />
    </div>
  )
}
