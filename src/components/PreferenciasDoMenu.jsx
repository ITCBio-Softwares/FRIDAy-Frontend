import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/useAuth'
import { servicos } from '../api/servicos'
import { CHAVES } from '../api/chaves'
import { usePreferencias } from '../context/usePreferencias'
import { TEMAS } from '../data/preferencias'
import Icon from './Icon'

// Preferências pessoais dentro do menu do usuário (MenuUsuario.jsx). Vêm do Backend (ver PreferenciasContext.jsx).

// Alterna entre os temas claro e escuro. O ícone mostra o tema atual: sol no claro, lua no escuro.
export function BotaoTema() {
  const { tema, definirTema } = usePreferencias()
  const escuro = tema === 'escuro'
  const rotulo = TEMAS.find((t) => t.valor === tema)?.rotulo ?? ''
  return (
    <div className="px-3 py-2">
      <button
        type="button"
        onClick={() => definirTema(escuro ? 'claro' : 'escuro')}
        title={`Mudar para o tema ${escuro ? 'claro' : 'escuro'}`}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-border bg-app-bg px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
      >
        <Icon name={escuro ? 'lua' : 'sol'} size={18} />
        Tema: {rotulo}
      </button>
    </div>
  )
}

// Liga ou desliga os alertas do sistema (orçamento, prazo e pagamento) por e-mail. Vale para o e-mail de login da própria
// pessoa e só ela muda isso (nem o cadastro de usuários edita a de outra pessoa). Usa a mesma consulta de preferências do tema.
export function ReceberAlertasPorEmail() {
  const { usuario } = useAuth()
  const cliente = useQueryClient()
  const chave = [CHAVES.preferencias, usuario?.id]
  const preferencia = useQuery({ queryKey: chave, queryFn: servicos.preferencias.obter, retry: false })
  const alterar = useMutation({
    mutationFn: (dados) => servicos.preferencias.atualizar(dados),
    onSuccess: (resposta) => {
      cliente.setQueryData(chave, resposta)
      // O toggle de cada projeto (Visão Geral) depende destas duas escolhas.
      cliente.invalidateQueries({ predicate: ({ queryKey: [raiz, , terceiro] }) => raiz === CHAVES.projetos && terceiro === 'alertas' })
    },
  })
  if (preferencia.data?.receberAlertasEmail === undefined) return null
  return (
    <div className="px-3 py-2">
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={preferencia.data.receberAlertasEmail}
          disabled={alterar.isPending}
          onChange={(e) => alterar.mutate({ receberAlertasEmail: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-accent"
        />
        <span>
          Receber alertas por e-mail
          <span className="block text-xs text-muted-3">Enviados para {usuario?.email}</span>
        </span>
      </label>
      {preferencia.data.receberAlertasEmail && (
        <label className="ml-6 mt-2 flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={preferencia.data.todosOsProjetos !== false}
            disabled={alterar.isPending}
            onChange={(e) => alterar.mutate({ todosOsProjetos: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-accent"
          />
          <span>
            Receber de todos os projetos
            <span className="block text-xs text-muted-3">
              Desmarcado, só os projetos em que você marcou &quot;Quero ser notificado&quot;.
            </span>
          </span>
        </label>
      )}
      {alterar.isError && (
        <p role="alert" className="mt-1 text-xs text-critical">
          Não foi possível salvar: {alterar.error.message}
        </p>
      )}
    </div>
  )
}

// Validade da sessão, só para ler. A validade do token vale para TODOS os usuários (`GET /configuracoes/sistema`), então
// não é uma preferência pessoal e não se edita aqui: alterar é coisa de administrador (tela própria, ainda por fazer).
export function ValidadeDaSessao() {
  const configuracao = useQuery({ queryKey: [CHAVES.configuracaoSistema], queryFn: servicos.configuracoes.sistema, retry: false })
  const horas = configuracao.data?.tokenValidadeHoras
  if (horas == null) return null
  return (
    <p className="px-3 py-2 text-xs text-muted-3">
      Sessão ativa · validade padrão: {horas} {horas === 1 ? 'hora' : 'horas'}
    </p>
  )
}
