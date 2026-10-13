import { useState } from 'react'
import { useDeducoes, useEtapas, useLimiares, useMetas, useNotificacoes, useProdutos, useProjetos, useRubricas, useSalvarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { deveMostrar, lerVistas, marcarVista, montarAlerta } from '../data/notificacoes'
import AlertaNotificacao, { MudancaDeIntervalo } from './AlertaNotificacao'

// Ao entrar no app (uma vez por carregamento da página), mostra um alerta por notificação de limiar que
// precisa da atenção da pessoa (ver `deveMostrar` em data/notificacoes.js), um de cada vez.
// Falhas ao carregar não atrapalham quem entra: o alerta simplesmente não aparece.
export default function NotificacoesAoEntrar() {
  const ui = useUi()
  const notificacoesQ = useNotificacoes()
  const [vistas] = useState(lerVistas) // foto do que já foi visto ao entrar
  const candidatas = (notificacoesQ.data ?? []).filter((n) => deveMostrar(n, vistas))

  // Só busca o resto (limiar e nome do elemento) quando há algo a mostrar.
  const precisa = candidatas.length > 0
  const consultas = [
    useLimiares({ enabled: precisa }),
    useProjetos({ enabled: precisa }),
    useRubricas({ enabled: precisa }),
    useMetas({ enabled: precisa }),
    useEtapas({ enabled: precisa }),
    useProdutos({ enabled: precisa }),
    useDeducoes({ enabled: precisa }),
  ]
  const [limiaresQ, projetosQ, rubricasQ, metasQ, etapasQ, produtosQ, deducoesQ] = consultas
  const pronto = precisa && consultas.every((q) => q.isSuccess)

  const [fila, setFila] = useState(null) // montada uma única vez: dar ciência ou salvar não a reembaralha
  if (pronto && fila === null) {
    const dados = { projetos: projetosQ.data, rubricas: rubricasQ.data, metas: metasQ.data, etapas: etapasQ.data, produtos: produtosQ.data, deducoes: deducoesQ.data }
    setFila(candidatas.map((n) => montarAlerta(n, limiaresQ.data, dados)).filter(Boolean))
  }

  const [mudando, setMudando] = useState(false)
  const [erro, setErro] = useState(null)
  const salvar = useSalvarRegistro()

  const atual = fila?.[0]
  if (!atual) return null

  const proxima = () => {
    setMudando(false)
    setErro(null)
    setFila((f) => f.slice(1))
  }
  const confirmar = () => {
    marcarVista(atual.id)
    proxima()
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
      <AlertaNotificacao alerta={atual} aoConfirmar={confirmar} aoMudarIntervalo={() => setMudando(true)} />
      {mudando && (
        <MudancaDeIntervalo alerta={atual} salvando={salvar.isPending} erro={erro} aoSalvar={salvarIntervalo} aoCancelar={() => { setMudando(false); setErro(null) }} />
      )}
    </>
  )
}
