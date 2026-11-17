import { useAlertasDoProjeto, useDefinirAlertasDoProjeto } from '../../hooks/useDados'

// Toggle da Visão Geral: "Quero ser notificado sobre esse projeto". É da pessoa logada (cada um tem o seu). Ligar sem ter os
// alertas por e-mail ligados liga o e-mail no endereço do login e passa a receber só deste projeto; quem recebe de todos os
// projetos aparece ligado, e desligar um projeto passa a escolher (os outros continuam marcados). Ver "Receber de todos os
// projetos" no menu do usuário.
export default function NotificarProjeto({ projetoId }) {
  const estado = useAlertasDoProjeto(projetoId)
  const alterar = useDefinirAlertasDoProjeto(projetoId)
  if (estado.isPending) return null
  // Em vez de sumir sem explicação, diz o que houve (ex.: o Backend ainda não tem a rota, ou o banco não foi migrado).
  if (estado.isError) {
    return (
      <p role="alert" className="mb-3 text-xs text-critical">
        Não foi possível carregar a opção &quot;Quero ser notificado sobre esse projeto&quot;: {estado.error.message}
      </p>
    )
  }
  const { notificar, receberAlertasEmail, todosOsProjetos } = estado.data
  const dica = !receberAlertasEmail
    ? 'Os alertas por e-mail estão desligados; ao ligar, você recebe só os deste projeto.'
    : notificar && todosOsProjetos
      ? 'Você recebe os alertas de todos os projetos.'
      : null
  return (
    <div className="mb-3">
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={notificar}
          disabled={alterar.isPending}
          onChange={(e) => alterar.mutate(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-accent"
        />
        <span>
          Quero ser notificado sobre esse projeto
          {dica && <span className="block text-xs text-muted-3">{dica}</span>}
        </span>
      </label>
      {alterar.isError && (
        <p role="alert" className="mt-1 text-xs text-critical">
          Não foi possível salvar: {alterar.error.message}
        </p>
      )}
    </div>
  )
}
