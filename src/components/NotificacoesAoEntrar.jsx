import { useEffect, useState } from 'react'
import { useNotificacoes, useSalvarRegistro } from '../hooks/useDados'
import { useAdiadas, useNaoLidas } from '../hooks/useAdiadas'
import { useElementosDeAlerta } from '../hooks/useElementosDeAlerta'
import { useUi } from '../context/useUi'
import { adiar, darCiencia, deveMostrar, lerVistas, montarAlerta, rotuloIntervalo, textoSobre } from '../data/notificacoes'
import { InputNumerico } from './formulario/campos/InputNumerico'
import Modal from './Modal'
import { EtiquetaDoLimiar } from './EtiquetaDoLimiar'

const COR_PADRAO = '#488399'

// Ao entrar no app (uma vez por carregamento da página), mostra um alerta por notificação de limiar que
// precisa da atenção da pessoa (ver `deveMostrar` em data/notificacoes.js), um de cada vez. As que a pessoa deixou
// para "ler depois" não entram aqui: ficam como não lidas no sino, e cada clique nele leva à página inicial e traz
// as de volta para o centro da tela (`ui.revisao`); quando a fila acaba, abre a janela de alertas. Falhas ao carregar não atrapalham quem
// entra: o alerta simplesmente não aparece.
export default function NotificacoesAoEntrar() {
  const ui = useUi()
  const notificacoesQ = useNotificacoes()
  const adiadas = useAdiadas()
  const naoLidas = useNaoLidas()
  const [vistas] = useState(lerVistas) // foto do que já foi visto ao entrar
  const candidatas = (notificacoesQ.data ?? []).filter((n) => deveMostrar(n, vistas) && !adiadas.includes(n.id))

  return (
    <>
      <FilaDeAlertas candidatas={candidatas} />
      {ui.revisao > 0 && <FilaDeAlertas key={ui.revisao} candidatas={naoLidas} aoTerminar={ui.openAlertas} />}
    </>
  )
}

// Uma fila de alertas, um de cada vez. Monta a fila uma única vez (dar ciência, adiar ou salvar não a reembaralha)
// e chama `aoTerminar` quando ela esvazia.
function FilaDeAlertas({ candidatas, aoTerminar }) {
  const ui = useUi()

  // Só busca o resto (limiar e nome do elemento) quando há algo a mostrar.
  const precisa = candidatas.length > 0
  const { pronto, limiares, dados } = useElementosDeAlerta(precisa)

  const [fila, setFila] = useState(null) // montada uma única vez: dar ciência ou salvar não a reembaralha
  if (pronto && fila === null) setFila(candidatas.map((n) => montarAlerta(n, limiares, dados)).filter(Boolean))

  const [mudando, setMudando] = useState(false)
  const [erro, setErro] = useState(null)
  const salvar = useSalvarRegistro()

  const atual = fila?.[0]
  const terminou = fila !== null && fila.length === 0
  useEffect(() => {
    if (terminou) aoTerminar?.()
  }, [terminou]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!atual) return null

  const proxima = () => {
    setMudando(false)
    setErro(null)
    setFila((f) => f.slice(1))
  }
  const confirmar = () => {
    darCiencia(atual.id)
    proxima()
  }
  // "Ler depois" leva a pilha inteira (esta e as que ainda faltam) para a central de alertas: ficam todas como não lidas.
  const lerDepois = () => {
    fila.forEach((alerta) => adiar(alerta.id))
    setMudando(false)
    setErro(null)
    setFila([])
  }
  const salvarIntervalo = (dias) => {
    setErro(null)
    salvar.mutate(
      { recurso: 'notificacoes', id: atual.id, dados: { intervaloNotificacao: dias } },
      {
        onSuccess: () => {
          setFila((f) => [{ ...f[0], intervalo: dias }, ...f.slice(1)]) // volta ao alerta já com o novo intervalo
          setMudando(false)
          ui.showToast(`Intervalo alterado para ${dias} ${dias === 1 ? 'dia' : 'dias'}.`)
        },
        onError: (e) => setErro(e.campos?.intervaloNotificacao ?? e.message),
      }
    )
  }

  return (
    <>
      <AlertaNotificacao alerta={atual} aoConfirmar={confirmar} aoLerDepois={lerDepois} aoMudarIntervalo={() => setMudando(true)} />
      {mudando && (
        <MudancaDeIntervalo
          alerta={atual}
          salvando={salvar.isPending}
          erro={erro}
          aoSalvar={salvarIntervalo}
          aoCancelar={() => {
            setMudando(false)
            setErro(null)
          }}
        />
      )}
    </>
  )
}

// Alerta de notificação ao entrar no app: diz qual elemento atingiu qual limiar e de quê (prazo ou
// orçamento), avisa que o sistema repete a notificação até o elemento ser concluído e mostra o intervalo.
// Dois botões, na cor do limiar (o foco do teclado também: anel interno na cor do limiar; no Ok, que já é sólido, na cor do texto): "Mudar intervalo" (abre `MudancaDeIntervalo`) e "Ok" (concorda com o
// intervalo). "Ler depois" fica à parte, em cinza, no canto superior esquerdo, sempre à mão: leva para a central de alertas, como
// não lidos (selo no sino), este alerta e todos os que ainda faltam na pilha. Sem Esc nem clique fora: a pessoa precisa escolher uma das três.
function AlertaNotificacao({ alerta, aoConfirmar, aoLerDepois, aoMudarIntervalo }) {
  const cor = alerta.cor ?? COR_PADRAO

  return (
    <Modal
      role="alertdialog"
      ariaLabelledBy="titulo-alerta-notificacao"
      ariaDescribedBy="texto-alerta-notificacao"
      className="relative w-full max-w-lg overflow-hidden border-2"
      style={{ borderColor: cor, '--cor-alerta': cor }}
    >
      <button
        type="button"
        onClick={aoLerDepois}
        className="absolute left-3 top-3 rounded-md border border-border bg-app-bg px-2.5 py-1 text-xs font-medium text-muted-1 outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-muted-3"
      >
        Ler depois
      </button>
      <h2 id="titulo-alerta-notificacao" className="px-6 pt-5 text-center font-serif text-xl font-semibold">
        Alerta
      </h2>
      <div className="mt-2 flex justify-center px-6">
        <EtiquetaDoLimiar nome={alerta.limiar} cor={cor} />
      </div>
      <p id="texto-alerta-notificacao" className="px-6 py-5 text-center text-[15px] leading-relaxed text-ink">
        {alerta.artigoElemento} {alerta.tipoElemento} <strong>{alerta.elemento}</strong> atingiu seu limiar{' '}
        <strong style={{ color: `color-mix(in srgb, ${cor} 62%, black)` }}>{alerta.limiar}</strong> de seu {alerta.metrica}. O sistema
        enviará notificações periódicas até que <strong>{alerta.elemento}</strong> seja marcado como concluído. O intervalo entre as
        notificações é de <strong>{rotuloIntervalo(alerta.intervalo)}</strong>.
      </p>
      <div className="grid grid-cols-2 border-t-2" style={{ borderColor: cor }}>
        <button
          type="button"
          onClick={aoMudarIntervalo}
          className="border-r-2 px-4 py-3 font-medium text-ink outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--cor-alerta)]"
          style={{ borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, var(--color-surface))` }}
        >
          Mudar intervalo
        </button>
        <button
          type="button"
          onClick={aoConfirmar}
          className="px-4 py-3 font-semibold outline-none hover:brightness-95 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--foco)]"
          style={{ background: cor, color: textoSobre(cor), '--foco': textoSobre(cor) }}
        >
          Ok
        </button>
      </div>
    </Modal>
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
