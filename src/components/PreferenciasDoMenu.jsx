import { useQuery } from '@tanstack/react-query'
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
