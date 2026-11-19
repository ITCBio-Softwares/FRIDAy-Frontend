import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { CHAVES } from '../api/chaves'
import { useSalvarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { DialogoAviso } from './Dialogos'
import MudancaDeIntervalo from './MudancaDeIntervalo'

// Botão "Mudar o intervalo destes avisos" dos e-mails de alerta: o link é `/dashboard?intervalo=<id da notificação>`. Quem não
// está logado passa pelo login e volta para cá (ExigeLogin guarda a tela pedida). Abre o pop-up de mudança de intervalo por cima
// da tela e, ao salvar ou cancelar, tira o parâmetro da URL. Alerta que não existe mais mostra um aviso.
export default function IntervaloPorLink() {
  const [params, setParams] = useSearchParams()
  const id = params.get('intervalo')
  const ui = useUi()
  const salvar = useSalvarRegistro()
  const [erro, setErro] = useState(null)

  const alertaQ = useQuery({
    queryKey: [CHAVES.notificacoes, 'intervalo-por-link', id],
    queryFn: async () => {
      const notificacao = await servicos.notificacoes.obter(id)
      const limiar = await servicos.limiares.obter(notificacao.limiarId)
      return { id: notificacao.id, intervalo: Number(notificacao.intervaloNotificacao), cor: limiar.cor ?? null, limiar: limiar.nome }
    },
    enabled: Boolean(id),
    retry: false,
  })

  if (!id) return null

  const fechar = () => {
    setErro(null)
    setParams(
      (atual) => {
        const proximos = new URLSearchParams(atual)
        proximos.delete('intervalo')
        return proximos
      },
      { replace: true }
    )
  }
  if (alertaQ.isError)
    return (
      <DialogoAviso
        titulo="Alerta não encontrado"
        mensagem="Este alerta não existe mais (o limiar pode ter sido removido). Os intervalos dos alertas atuais podem ser mudados na janela de alertas, no sino."
        aoFechar={fechar}
      />
    )
  if (!alertaQ.data) return null

  const salvarIntervalo = (dias) => {
    setErro(null)
    salvar.mutate(
      { recurso: 'notificacoes', id, dados: { intervaloNotificacao: dias } },
      {
        onSuccess: () => {
          fechar()
          ui.showToast(`Intervalo alterado para ${dias} ${dias === 1 ? 'dia' : 'dias'}.`)
        },
        onError: (e) => setErro(e.campos?.intervaloNotificacao ?? e.message),
      }
    )
  }
  return <MudancaDeIntervalo alerta={alertaQ.data} salvando={salvar.isPending} erro={erro} aoSalvar={salvarIntervalo} aoCancelar={fechar} />
}
