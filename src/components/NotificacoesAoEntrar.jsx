import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useNotificacoes, useSalvarRegistro } from '../hooks/useDados'
import { useAdiadas, useNaoLidas } from '../hooks/useAdiadas'
import { useElementosDeAlerta } from '../hooks/useElementosDeAlerta'
import { useUi } from '../context/useUi'
import { adiar, darCiencia, deveMostrar, lerVistas, montarAlerta, rotuloIntervalo, textoSobre } from '../data/notificacoes'
import { InputNumerico } from './formulario/campos/InputNumerico'
import { EtiquetaDoLimiar } from './EtiquetaDoLimiar'
import Modal from './Modal'
import { demoPublica } from '../config/demo'

const COR_PADRAO = '#488399'

// Ao entrar no app (uma vez por carregamento da página), mostra UMA janela-resumo com todas as notificações de limiar
// que precisam da atenção da pessoa (ver `deveMostrar` em data/notificacoes.js). As que a pessoa deixou para "ler
// depois" não entram aqui: ficam como não lidas no sino, e cada clique nele leva à página inicial e traz o resumo delas
// de volta (`ui.revisao`); quando o resumo acaba, abre a central de alertas. Falhas ao carregar não atrapalham quem
// entra: o resumo simplesmente não aparece.
export default function NotificacoesAoEntrar() {
  const ui = useUi()
  const notificacoesQ = useNotificacoes()
  const adiadas = useAdiadas()
  const naoLidas = useNaoLidas()
  const [vistas] = useState(lerVistas) // foto do que já foi visto ao entrar
  // Na demonstração pública (src/config/demo.js) a janela não abre sozinha ao entrar: o visitante cai direto no
  // Dashboard. Os alertas continuam no sino, e o resumo pedido por ele (`ui.revisao`) funciona igual.
  const candidatas = demoPublica() ? [] : (notificacoesQ.data ?? []).filter((n) => deveMostrar(n, vistas) && !adiadas.includes(n.id))

  return (
    <>
      <ResumoDeAlertas candidatas={candidatas} />
      {ui.revisao > 0 && <ResumoDeAlertas key={ui.revisao} candidatas={naoLidas} aoTerminar={ui.openAlertas} />}
    </>
  )
}

// Janela-resumo: uma lista com um cartão por alerta (na cor do limiar) e três saídas:
//  - "Ok" em cada cartão: dá ciência só daquele alerta; "Mudar intervalo" em cada cartão: abre `MudancaDeIntervalo`;
//  - "Marcar todos como lidos": dá ciência de tudo o que resta;
//  - "Ler depois" (cinza, no canto superior esquerdo, sempre à mão): leva tudo o que resta para a central de alertas,
//    como não lido (selo no sino).
// Sem Esc nem clique fora: a pessoa precisa escolher. A lista é montada uma única vez (dar ciência ou salvar um
// intervalo não a reembaralha) e `aoTerminar` é chamado quando ela esvazia.
function ResumoDeAlertas({ candidatas, aoTerminar }) {
  const ui = useUi()

  // Só busca o resto (limiar e nome do elemento) quando há algo a mostrar.
  const precisa = candidatas.length > 0
  const { pronto, limiares, dados } = useElementosDeAlerta(precisa)

  const [lista, setLista] = useState(null)
  if (pronto && lista === null) setLista(candidatas.map((n) => montarAlerta(n, limiares, dados)).filter(Boolean))

  const [mudandoId, setMudandoId] = useState(null)
  const [erro, setErro] = useState(null)
  const salvar = useSalvarRegistro()

  const terminou = lista !== null && lista.length === 0
  useEffect(() => {
    if (terminou) aoTerminar?.()
  }, [terminou]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!lista || lista.length === 0) return null

  const mudando = lista.find((a) => a.id === mudandoId)
  const fecharMudanca = () => {
    setMudandoId(null)
    setErro(null)
  }
  const darCienciaDe = (alerta) => {
    darCiencia(alerta.id)
    setLista((l) => l.filter((a) => a.id !== alerta.id))
  }
  const marcarTodos = () => {
    lista.forEach((alerta) => darCiencia(alerta.id))
    setLista([])
  }
  const lerDepois = () => {
    lista.forEach((alerta) => adiar(alerta.id))
    fecharMudanca()
    setLista([])
  }
  const salvarIntervalo = (dias) => {
    setErro(null)
    salvar.mutate(
      { recurso: 'notificacoes', id: mudandoId, dados: { intervaloNotificacao: dias } },
      {
        onSuccess: () => {
          setLista((l) => l.map((a) => (a.id === mudandoId ? { ...a, intervalo: dias } : a)))
          fecharMudanca()
          ui.showToast(`Intervalo alterado para ${dias} ${dias === 1 ? 'dia' : 'dias'}.`)
        },
        onError: (e) => setErro(e.campos?.intervaloNotificacao ?? e.message),
      }
    )
  }

  return (
    <>
      <Modal
        role="alertdialog"
        ariaLabelledBy="titulo-resumo-alertas"
        ariaDescribedBy="texto-resumo-alertas"
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden"
      >
        <button
          type="button"
          onClick={lerDepois}
          className="absolute left-3 top-3 rounded-md border border-border bg-app-bg px-2.5 py-1 text-xs font-medium text-muted-1 outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-muted-3"
        >
          Ler depois
        </button>
        <div className="px-6 pt-5 text-center">
          <h2 id="titulo-resumo-alertas" className="font-serif text-xl font-semibold">
            {lista.length === 1 ? 'Você tem 1 alerta' : `Você tem ${lista.length} alertas`}
          </h2>
          <p id="texto-resumo-alertas" className="mt-1 text-sm text-muted-3">
            O sistema avisa de novo conforme o intervalo de cada um, até o elemento ser marcado como concluído.
          </p>
        </div>
        <ul aria-label="Alertas pendentes" className="flex min-h-0 flex-col gap-2.5 overflow-y-auto px-6 py-4">
          {lista.map((alerta) => (
            <CartaoDoResumo
              key={alerta.id}
              alerta={alerta}
              aoDarCiencia={() => darCienciaDe(alerta)}
              aoMudarIntervalo={() => setMudandoId(alerta.id)}
              aoIr={lerDepois}
            />
          ))}
        </ul>
        <div className="border-t border-border p-4">
          <button
            type="button"
            onClick={marcarTodos}
            className="w-full rounded-md bg-accent px-4 py-2.5 font-semibold text-white outline-none hover:bg-accent-hover focus-visible:ring-4 focus-visible:ring-accent-soft"
          >
            Marcar todos como lidos
          </button>
        </div>
      </Modal>
      {mudando && (
        <MudancaDeIntervalo
          alerta={mudando}
          salvando={salvar.isPending}
          erro={erro}
          aoSalvar={salvarIntervalo}
          aoCancelar={fecharMudanca}
        />
      )}
    </>
  )
}

// Um alerta da janela-resumo: borda e fundo na cor do limiar (como os cartões da central de alertas), o que foi
// atingido, o intervalo e os botões do próprio alerta.
function CartaoDoResumo({ alerta, aoDarCiencia, aoMudarIntervalo, aoIr }) {
  const cor = alerta.cor ?? COR_PADRAO
  return (
    <li
      className="rounded-[9px] border-2 p-3.5 text-[15px] leading-relaxed"
      style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 12%, var(--color-surface))`, '--cor-alerta': cor }}
    >
      <div className="mb-1.5">
        <EtiquetaDoLimiar nome={alerta.limiar} cor={cor} />
      </div>
      <p>
        {alerta.artigoElemento} {alerta.tipoElemento} <strong>{alerta.elemento}</strong> atingiu o limiar{' '}
        <strong style={{ color: `color-mix(in srgb, ${cor} 62%, var(--color-ink))` }}>{alerta.limiar}</strong> de seu {alerta.metrica}. Novo
        aviso a cada <strong>{rotuloIntervalo(alerta.intervalo)}</strong>.
      </p>
      <div className="mt-2.5 flex flex-wrap justify-end gap-2">
        {alerta.destino && (
          <Link
            to={alerta.destino}
            onClick={aoIr}
            title="Abre o item e deixa os alertas que restam na central, no sino"
            aria-label={`Ir para o item: ${alerta.tipoElemento} ${alerta.elemento}`}
            className="rounded-md border border-border bg-surface px-3 py-1 text-sm font-medium text-muted-1 outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[var(--cor-alerta)]"
          >
            Ir para o item
          </Link>
        )}
        <button
          type="button"
          onClick={aoMudarIntervalo}
          aria-label={`Mudar intervalo de ${alerta.elemento}`}
          className="rounded-md border px-3 py-1 text-sm font-medium outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[var(--cor-alerta)]"
          style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, var(--color-surface))` }}
        >
          Mudar intervalo
        </button>
        <button
          type="button"
          onClick={aoDarCiencia}
          aria-label={`Ok, ciente do alerta de ${alerta.elemento}`}
          className="rounded-md px-4 py-1 text-sm font-semibold outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[var(--cor-alerta)]"
          style={{ background: cor, color: textoSobre(cor) }}
        >
          Ok
        </button>
      </div>
    </li>
  )
}

// Segundo pop-up: intervalo atual e caixa para digitar o novo (dias inteiros, 1 ou mais).
function MudancaDeIntervalo({ alerta, salvando, erro, aoSalvar, aoCancelar }) {
  const [texto, setTexto] = useState('')
  const cor = alerta.cor ?? COR_PADRAO
  const novo = Number(texto)
  const valido = texto.trim() !== '' && Number.isInteger(novo) && novo >= 1

  return (
    <Modal
      aoFechar={aoCancelar}
      fecharNoClique={false}
      z={70}
      as="form"
      ariaLabelledBy="titulo-mudanca-intervalo"
      onSubmit={(e) => {
        e.preventDefault()
        if (valido && !salvando) aoSalvar(novo)
      }}
      className="w-full max-w-sm overflow-hidden border-2"
      style={{ borderColor: cor, '--cor-alerta': cor }}
    >
      <div className="flex flex-col gap-3 px-6 py-5">
        <h2 id="titulo-mudanca-intervalo" className="text-center font-serif text-xl font-semibold">
          Mudança de Intervalo
        </h2>
        <p className="text-center">
          Intervalo atual: <strong>{rotuloIntervalo(alerta.intervalo)}</strong>
        </p>
        <label className="flex items-center justify-center gap-2">
          Novo intervalo (dias):
          <InputNumerico
            aceitaDecimal={false}
            valor={texto}
            aoMudar={setTexto}
            aria-invalid={texto !== '' && !valido}
            className="w-24 rounded-md border-2 border-border px-2 py-1 text-center outline-none focus:border-[var(--cor-alerta)]"
          />
        </label>
        {texto !== '' && !valido && (
          <p role="alert" className="text-center text-sm text-critical">
            Informe um número inteiro de dias, 1 ou mais.
          </p>
        )}
        {erro && (
          <p role="alert" className="text-center text-sm text-critical">
            {erro}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 border-t-2" style={{ borderColor: cor }}>
        <button
          type="button"
          onClick={aoCancelar}
          className="border-r-2 px-4 py-3 font-medium text-ink outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--cor-alerta)]"
          style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, var(--color-surface))` }}
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!valido || salvando}
          className="px-4 py-3 font-semibold outline-none hover:brightness-95 disabled:opacity-50 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--foco)]"
          style={{ background: cor, color: textoSobre(cor), '--foco': textoSobre(cor) }}
        >
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </Modal>
  )
}
