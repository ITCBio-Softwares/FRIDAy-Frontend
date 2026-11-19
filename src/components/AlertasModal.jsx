import { useState } from 'react'
import { Link } from 'react-router-dom'
import { caracterLimiarOpcoes } from '../data/enums'
import { formatarData, rotuloDe } from '../data/formatadores'
import { darCiencia, montarAlerta, rotuloIntervalo, rotuloValorLimiar } from '../data/notificacoes'
import { useAdiadas, useNaoLidas } from '../hooks/useAdiadas'
import { useNotificacoesEntregues, useProjetos, useSalvarRegistro, useStatusDaRotina } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { useElementosDeAlerta } from '../hooks/useElementosDeAlerta'
import { Carregando, ErroCarga } from './Estados'
import { EtiquetaDoLimiar } from './EtiquetaDoLimiar'
import Modal from './Modal'
import MudancaDeIntervalo from './MudancaDeIntervalo'
import { CampoDeFiltro, CLASSE_FILTRO, SelectDeFiltro } from './CampoDeFiltro'

const COR_PADRAO = '#488399'
const POR_PAGINA = 10 // cards mostrados de início e a cada "Ver mais"
const SEM_FILTRO = { projetoId: '', carater: '', dataInicio: '', dataFim: '' }

// Os três filtros (projeto, caráter e período) são do backend: cada mudança refaz GET /notificacoes.
function FiltrosDeAlertas({ filtro, aoMudar, projetos }) {
  const definir = (chave) => (e) => aoMudar({ ...filtro, [chave]: e.target.value })
  const ativo = Object.values(filtro).some(Boolean)
  return (
    <form role="search" aria-label="Filtrar alertas" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3">
      <CampoDeFiltro rotulo="Projeto">
        <SelectDeFiltro value={filtro.projetoId} onChange={definir('projetoId')}>
          <option value="">Todos</option>
          {projetos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.apelido || p.nome}
            </option>
          ))}
        </SelectDeFiltro>
      </CampoDeFiltro>
      <CampoDeFiltro rotulo="Caráter">
        <SelectDeFiltro value={filtro.carater} onChange={definir('carater')}>
          <option value="">Todos</option>
          {caracterLimiarOpcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </SelectDeFiltro>
      </CampoDeFiltro>
      <CampoDeFiltro rotulo="De">
        <input
          type="date"
          value={filtro.dataInicio}
          max={filtro.dataFim || undefined}
          onChange={definir('dataInicio')}
          className={CLASSE_FILTRO}
        />
      </CampoDeFiltro>
      <CampoDeFiltro rotulo="Até">
        <input
          type="date"
          value={filtro.dataFim}
          min={filtro.dataInicio || undefined}
          onChange={definir('dataFim')}
          className={CLASSE_FILTRO}
        />
      </CampoDeFiltro>
      {ativo && (
        <button
          type="button"
          onClick={() => aoMudar(SEM_FILTRO)}
          className="rounded-md px-3 py-2 text-sm font-medium text-accent hover:bg-accent-soft"
        >
          Limpar filtros
        </button>
      )}
    </form>
  )
}

// Um card por notificação já entregue. Só o texto; borda e fundo na cor do limiar (como o alerta de entrada).
function CartaoAlerta({ a, naoLida, aoIr }) {
  const ui = useUi()
  const salvar = useSalvarRegistro()
  const [mudando, setMudando] = useState(false)
  const [erro, setErro] = useState(null)
  const salvarIntervalo = (dias) => {
    setErro(null)
    salvar.mutate(
      { recurso: 'notificacoes', id: a.id, dados: { intervaloNotificacao: dias } },
      {
        onSuccess: () => {
          setMudando(false)
          ui.showToast(`Intervalo alterado para ${dias} ${dias === 1 ? 'dia' : 'dias'}.`)
        },
        onError: (e) => setErro(e.campos?.intervaloNotificacao ?? e.message),
      }
    )
  }
  const cor = a.cor ?? COR_PADRAO
  const caraterRotulo = rotuloDe(caracterLimiarOpcoes, a.carater).toLowerCase()
  const fem = a.artigoElemento === 'A'
  const esse = fem ? 'essa' : 'esse'
  const concluido = fem ? 'marcada como concluída' : 'marcado como concluído'
  return (
    <li
      className={`rounded-[9px] border-2 p-3.5 text-[15px] leading-relaxed ${naoLida ? 'shadow-md ring-4 ring-offset-2' : ''}`}
      style={{
        borderColor: cor,
        background: `color-mix(in srgb, ${cor} ${naoLida ? 24 : 12}%, var(--color-surface))`,
        '--tw-ring-color': cor,
      }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {naoLida && (
            <span className="rounded-full bg-critical px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Não lida</span>
          )}
          <EtiquetaDoLimiar nome={a.limiar} cor={cor} />
        </div>
        {naoLida && (
          <button
            type="button"
            onClick={() => darCiencia(a.id)}
            className="rounded-md border border-border-soft bg-surface px-3 py-1 text-sm font-medium text-accent hover:bg-accent-soft"
          >
            Marcar como lida
          </button>
        )}
      </div>
      {a.carater === 'PAGAMENTO' ? (
        <>
          {a.artigoElemento} {a.tipoElemento} <strong>{a.elemento}</strong> estava a{' '}
          <strong>{rotuloValorLimiar(a.carater, a.valor)}</strong> ou menos da data prevista de pagamento no dia{' '}
          <strong>{formatarData(a.ultimoEnvio)}</strong>. Essa antecedência estava marcada como alerta{' '}
          <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{a.limiar}</strong>. O sistema enviará lembretes periódicos até
          que {esse} {a.tipoElemento} seja pago. O intervalo entre as notificações foi definido para{' '}
          <strong>{rotuloIntervalo(a.intervalo)}</strong>.
        </>
      ) : a.carater === 'FINANCEIRO' ? (
        <>
          {a.artigoElemento} {a.tipoElemento} <strong>{a.elemento}</strong> atingiu <strong>{rotuloValorLimiar(a.carater, a.valor)}</strong>{' '}
          de seu orçamento no dia <strong>{formatarData(a.ultimoEnvio)}</strong>. Essa porcentagem estava marcada como alerta{' '}
          <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{a.limiar}</strong>. O sistema repete o aviso enquanto o
          consumo estiver nesse limite ou acima. O intervalo entre as notificações foi definido para{' '}
          <strong>{rotuloIntervalo(a.intervalo)}</strong>.
        </>
      ) : (
        <>
          {a.artigoElemento} {a.tipoElemento} <strong>{a.elemento}</strong> atingiu <strong>{rotuloValorLimiar(a.carater, a.valor)}</strong>{' '}
          de seu {caraterRotulo} no dia <strong>{formatarData(a.ultimoEnvio)}</strong>.{' '}
          {a.carater === 'CRONOGRAMA' ? 'Esse valor estava marcado' : 'Essa porcentagem estava marcada'} como alerta{' '}
          <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{a.limiar}</strong>. O sistema enviará notificações periódicas
          até que {esse} {a.tipoElemento} seja {concluido}. O intervalo entre as notificações foi definido para{' '}
          <strong>{rotuloIntervalo(a.intervalo)}</strong>.
        </>
      )}
      {(a.destino || !a.resolvido) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {a.destino && (
            <Link
              to={a.destino}
              onClick={aoIr}
              aria-label={`Ir para o item: ${a.tipoElemento} ${a.elemento}`}
              className="inline-block rounded-md border border-border-soft bg-surface px-3 py-1 text-sm font-medium text-accent hover:bg-accent-soft"
            >
              Ir para o item
            </Link>
          )}
          {!a.resolvido && (
            <button
              type="button"
              onClick={() => setMudando(true)}
              aria-label={`Mudar intervalo do alerta ${a.limiar}`}
              className="rounded-md border border-border-soft bg-surface px-3 py-1 text-sm font-medium text-accent hover:bg-accent-soft"
            >
              Mudar intervalo
            </button>
          )}
        </div>
      )}
      {mudando && (
        <MudancaDeIntervalo
          alerta={a}
          salvando={salvar.isPending}
          erro={erro}
          aoSalvar={salvarIntervalo}
          aoCancelar={() => {
            setMudando(false)
            setErro(null)
          }}
        />
      )}
    </li>
  )
}

// Conteúdo do sino: o histórico das notificações que o sistema já entregou, da mais recente para a mais antiga,
// 10 de cada vez.
// Conteúdo da janela de alertas: a lista (10 por vez, com "Ver mais") das notificações já entregues.
export function AlertasPeek({ aoIr }) {
  const [limite, setLimite] = useState(POR_PAGINA)
  const [filtro, setFiltro] = useState(SEM_FILTRO)
  const entreguesQ = useNotificacoesEntregues(filtro)
  const adiadas = useAdiadas()
  const projetosQ = useProjetos()
  const entregues = entreguesQ.data ?? []
  const elementos = useElementosDeAlerta(entregues.length > 0)
  const mudarFiltro = (novo) => {
    setFiltro(novo)
    setLimite(POR_PAGINA)
  }
  const filtrando = Object.values(filtro).some(Boolean)

  const corpo = () => {
    if (entreguesQ.isPending) return <Carregando texto="Carregando alertas…" forma="lista" />
    if (entreguesQ.isError) return <ErroCarga erro={entreguesQ.error} aoTentarNovamente={entreguesQ.refetch} />
    if (entregues.length === 0) {
      return (
        <p className="text-center text-sm text-muted-4">
          {filtrando ? 'Nenhuma notificação entregue com esses filtros.' : 'Nenhuma notificação entregue ainda.'}
        </p>
      )
    }
    if (elementos.erro) return <ErroCarga erro={elementos.erro} aoTentarNovamente={elementos.refazer} />
    if (!elementos.pronto) return <Carregando texto="Carregando alertas…" forma="lista" />

    const naoLida = (a) => adiadas.includes(a.id) && !a.resolvido
    const alertas = entregues
      .map((n) => montarAlerta(n, elementos.limiares, elementos.dados))
      .filter(Boolean)
      // As deixadas para "ler depois" ficam no topo e em destaque; o resto, da mais recente para a mais antiga.
      .sort((x, y) => naoLida(y) - naoLida(x) || Date.parse(y.ultimoEnvio) - Date.parse(x.ultimoEnvio))

    return (
      <>
        <ul aria-label="Notificações entregues" className="flex flex-col gap-2.5">
          {alertas.slice(0, limite).map((a) => (
            <CartaoAlerta key={a.id} a={a} naoLida={adiadas.includes(a.id) && !a.resolvido} aoIr={aoIr} />
          ))}
        </ul>
        {alertas.length > limite && (
          <button
            type="button"
            onClick={() => setLimite((l) => l + POR_PAGINA)}
            className="self-center rounded-md border border-border-soft px-4 py-1.5 text-sm font-medium text-accent hover:bg-accent-soft"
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

// Rodapé da janela de alertas: diz quando a verificação automática de prazos, pagamentos e orçamento rodou pela última vez, ou que
// ela está desligada neste servidor (aí esses alertas só saem se alguém chamar a rotina à mão). Se o servidor não informa, some.
function StatusDaRotina() {
  const statusQ = useStatusDaRotina()
  const s = statusQ.data
  if (!s) return null
  const ultima = s.ultimaExecucao
  const hora = ultima?.concluidaEm ? String(ultima.concluidaEm).slice(11, 16) : null
  return (
    <p className="mt-4 border-t border-border-faint pt-3 text-xs text-muted-3">
      {!s.agendadorAtivo
        ? 'A verificação diária automática de prazos e pagamentos está desligada neste servidor: esses alertas só saem quando a rotina é executada manualmente.'
        : `Prazos, pagamentos e orçamento são verificados todo dia às ${s.horario}. ${
            ultima
              ? `Última verificação: ${formatarData(ultima.data)}${hora ? ` às ${hora}` : ''} (${ultima.alertasDisparados} ${ultima.alertasDisparados === 1 ? 'alerta' : 'alertas'}).`
              : 'Ainda não rodou neste servidor.'
          }`}
    </p>
  )
}

// Janela (center peek) do sino do menu superior, aberta pelo UiProvider. Esc, clique fora ou ✕ fecham.
export default function AlertasModal({ aoFechar }) {
  const ui = useUi()
  const naoLidas = useNaoLidas()
  const n = naoLidas.length
  return (
    <Modal aoFechar={aoFechar} z={50} ariaLabelledBy="titulo-peek-alertas" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h2 id="titulo-peek-alertas" className="font-serif text-lg font-semibold">
            Alertas
          </h2>
          {n > 0 && (
            <>
              <button
                type="button"
                onClick={ui.abrirResumo}
                title="Abre o resumo dos alertas não lidos"
                className="rounded-md border border-border-soft bg-surface px-3 py-1 text-sm font-medium text-accent hover:bg-accent-soft"
              >
                Resumo ({n} {n === 1 ? 'não lido' : 'não lidos'})
              </button>
              <button
                type="button"
                onClick={() => naoLidas.forEach((x) => darCiencia(x.id))}
                className="rounded-md border border-border-soft bg-surface px-3 py-1 text-sm font-medium text-muted-1 hover:bg-app-bg"
              >
                Marcar todos como lidos
              </button>
            </>
          )}
        </div>
        <button type="button" onClick={aoFechar} aria-label="Fechar" className="text-lg text-muted-3 hover:text-ink">
          ✕
        </button>
      </div>
      <AlertasPeek aoIr={aoFechar} />
      <StatusDaRotina />
    </Modal>
  )
}
