import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import MenuUsuario from './MenuUsuario'
import { useUi } from '../context/useUi'
import { useProjeto } from '../hooks/useDados'
import { useNaoLidas } from '../hooks/useAdiadas'
import { FORM_SPECS } from '../forms/formSpecs'
import { rotuloProjeto } from '../data/formatadores'
import { RECURSOS } from '../config/recursos'

const titulos = {
  '/dashboard': 'Dashboard Executivo',
  '/usuarios': 'Usuários e Auditoria',
  '/financiadores': 'Financiadores',
  '/contas': 'Contas',
  '/projetos': 'Listagem de Projetos',
  '/consulta-financeira': 'Consulta Financeira',
  '/consulta-financeira/deducoes': 'Consulta de Lançamentos',
  '/consulta-financeira/rubricas': 'Consulta de Rubricas',
  '/cronograma': 'Cronograma',
  '/responsaveis': 'Responsáveis',
  '/novo': 'Novo elemento',
  '/historico': 'Histórico de atividades',
}

// O menu do usuário (nome, e-mail e logout) foi retirado junto com a autenticação; volta com ela.
export default function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const ui = useUi()
  const naoLidas = useNaoLidas().length

  // Telas de formulário: /{recurso}/novo e /{recurso}/{id}/editar
  const partes = location.pathname.split('/').filter(Boolean)
  const formulario = Object.values(FORM_SPECS).find((s) => s.recurso === partes[0])
  // Detalhe do projeto (/projetos/:id, sem /novo nem /editar): busca o projeto só pelo nome ao lado do
  // título. Mesma queryKey de ProjetoDetalhe.jsx (useProjeto), então lê do cache em vez de pedir de novo.
  const idProjetoDetalhe = partes[0] === 'projetos' && partes.length === 2 && partes[1] !== 'novo' ? partes[1] : null
  const projetoQ = useProjeto(idProjetoDetalhe)
  const titulo =
    formulario && partes.at(-1) === 'novo'
      ? formulario.titulo
      : formulario && partes.at(-1) === 'editar'
        ? formulario.titulo.replace(/^(Novo|Nova) /, 'Editar ')
        : idProjetoDetalhe
          ? `Detalhe do Projeto${projetoQ.data ? ` — ${rotuloProjeto(projetoQ.data)}` : ''}`
          : titulos[location.pathname] || 'FRIDAy'

  return (
    <header className="flex h-[62px] shrink-0 items-center justify-between gap-4 border-b border-border bg-white px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Só aparece quando há de onde voltar nesta sessão (location.key muda a cada navegação; um F5 ou
            link aberto direto na URL zera pra "default"). Cobre quem chegou aqui por um link dentro da
            tela (ex.: "Ver projetos" de um financiador, um cartão do Dashboard) e não pela barra lateral.
            Fica desabilitado (cinza) quando a navegação mais recente foi pela barra lateral
            (state.viaMenu, posto pelo NavLink em Sidebar.jsx): trocar de seção pelo menu é um salto
            deliberado, não faz sentido "desfazer" com o Voltar. */}
        {location.key !== 'default' && (
          <button
            onClick={() => navigate(-1)}
            disabled={location.state?.viaMenu === true}
            title="Voltar"
            aria-label="Voltar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-border-soft text-muted-1 hover:bg-app-bg disabled:cursor-not-allowed disabled:text-muted-4 disabled:hover:bg-transparent"
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
        )}
        <span className="truncate font-semibold">{titulo}</span>
      </div>

      <div className="flex items-center gap-2.5">
        {RECURSOS.historico && (
          <button
            onClick={() => navigate('/historico')}
            title="Histórico de atividades"
            aria-label="Histórico de atividades"
            className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-border-soft text-muted-1 hover:bg-app-bg"
          >
            <Icon name="historico" size={18} />
          </button>
        )}
        <button
          onClick={() => navigate('/novo')}
          title="Novo elemento"
          aria-label="Novo elemento"
          className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-border-soft text-muted-1 hover:bg-app-bg"
        >
          <Icon name="novo" size={18} />
        </button>
        {/* Com não lidas ("Ler depois"), o clique leva à página inicial com a pilha de alertas no centro da tela; sem elas, abre a janela de alertas. */}
        <button
          onClick={naoLidas > 0 ? ui.reverNaoLidas : ui.openAlertas}
          title={naoLidas > 0 ? `Alertas — ${naoLidas} não ${naoLidas === 1 ? 'lido' : 'lidos'}` : 'Alertas'}
          aria-label={naoLidas > 0 ? `Alertas (${naoLidas} não ${naoLidas === 1 ? 'lido' : 'lidos'})` : 'Alertas'}
          className="relative flex h-9 w-9 items-center justify-center rounded-[9px] border border-border-soft hover:bg-app-bg"
        >
          <Icon name="sino" size={18} />
          {naoLidas > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-critical px-1 text-[11px] font-bold leading-none text-white"
            >
              {naoLidas > 9 ? '9+' : naoLidas}
            </span>
          )}
        </button>
        <MenuUsuario />
      </div>
    </header>
  )
}
