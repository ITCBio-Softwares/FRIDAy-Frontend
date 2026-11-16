import { useState } from 'react'
import { useReativarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { DialogoAviso, DialogoConfirmacao } from './Dialogos'

// "Reativar" no cartão de um registro inativo (financiador, projeto ou conta): no lugar do lápis, que leva a um 404
// (o backend não abre um financiador ou projeto inativo). Pede confirmação, porque reativar pode mexer em registros
// ligados, e mostra a recusa do backend (400/409) num diálogo, com a mensagem recebida.
//   recurso  'financiadores' | 'projetos' | 'contas'      tipo  'Financiador' | 'Projeto' | 'Conta'      nome  como aparece no cartão
const EFEITO = {
  financiadores: 'As contas que foram inativadas junto com ele também voltam.',
  projetos: 'Se o financiador dele estiver inativo, ele também será reativado.',
  contas: 'A conta volta às listas e às escolhas dos formulários.',
}

export function BotaoReativar({ recurso, id, tipo, nome, feminino = false, className = '' }) {
  const [etapa, setEtapa] = useState(null) // null | 'confirmar' | 'recusada'
  const reativar = useReativarRegistro()
  const ui = useUi()

  const confirmar = () =>
    reativar.mutate(
      { recurso, id },
      {
        onSuccess: () => {
          setEtapa(null)
          ui.showToast(`${tipo} ${feminino ? 'reativada' : 'reativado'}`)
        },
        onError: () => setEtapa('recusada'),
      }
    )

  // O cartão do projeto inteiro é clicável: nada daqui (nem o que sobe do diálogo, que é um portal) deve navegar.
  const parar = (e) => e.stopPropagation()
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <span onClick={parar} onKeyDown={parar} className={className}>
      <button
        type="button"
        onClick={() => setEtapa('confirmar')}
        aria-label={`Reativar ${nome}`}
        className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-accent hover:bg-accent-soft"
      >
        Reativar
      </button>
      {etapa === 'confirmar' && (
        <DialogoConfirmacao
          titulo={`Reativar ${tipo.toLowerCase()}?`}
          mensagem={`${nome} volta a aparecer nas listas e nas escolhas dos formulários. ${EFEITO[recurso]}`}
          rotuloConfirmar="Reativar"
          ocupado={reativar.isPending}
          aoConfirmar={confirmar}
          aoCancelar={() => setEtapa(null)}
        />
      )}
      {etapa === 'recusada' && reativar.isError && (
        <DialogoAviso
          titulo={`Não foi possível reativar ${feminino ? 'a' : 'o'} ${tipo.toLowerCase()}`}
          mensagem={reativar.error.message}
          aoFechar={() => {
            setEtapa(null)
            reativar.reset()
          }}
        />
      )}
    </span>
  )
}
