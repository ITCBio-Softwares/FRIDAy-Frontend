import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useUi } from '../context/useUi'
import { useAlertas } from '../hooks/useDados'
import { FORM_SPECS } from '../forms/formSpecs'

const titulos = {
  '/dashboard': 'Dashboard Executivo',
  '/usuarios': 'Usuários e Auditoria',
  '/financiadores': 'Financiadores',
  '/projetos': 'Listagem de Projetos',
  '/deducoes': 'Consulta de Deduções',
  '/cronograma': 'Cronograma',
  '/novo': 'Novo elemento',
}

// O menu do usuário (nome, e-mail e logout) foi retirado junto com a autenticação; volta com ela
// (ver docs/TODO.md).
export default function Topbar({ mostrarHome = true }) {
  const location = useLocation()
  const navigate = useNavigate()
  const ui = useUi()
  const alertas = useAlertas()

  const naoLidos = (alertas.data ?? []).filter((a) => !ui.alertasLidos.includes(a.id)).length

  // Telas de formulário: /{recurso}/novo e /{recurso}/{id}/editar
  const partes = location.pathname.split('/').filter(Boolean)
  const formulario = Object.values(FORM_SPECS).find((s) => s.recurso === partes[0])
  const titulo =
    formulario && partes.at(-1) === 'novo'
      ? formulario.titulo
      : formulario && partes.at(-1) === 'editar'
        ? formulario.titulo.replace(/^(Novo|Nova) /, 'Editar ')
        : location.pathname.startsWith('/projetos/') && location.pathname !== '/projetos'
          ? 'Detalhe do Projeto'
          : titulos[location.pathname] || 'FRIDAy'

  return (
    <header className="flex h-[62px] shrink-0 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-white px-6">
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:cursor-not-allowed disabled:text-[var(--color-muted-4)] disabled:hover:bg-transparent"
          >
            <span aria-hidden="true" className="text-lg leading-none">←</span>
          </button>
        )}
        <span className="truncate font-semibold">{titulo}</span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          onClick={() => navigate('/novo')}
          title="Novo elemento"
          aria-label="Novo elemento"
          className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="novo" size={18} />
        </button>
        {mostrarHome && (
          <button
            onClick={() => navigate('/inicio')}
            title="Menu inicial"
            aria-label="Menu inicial"
            className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
          >
            <Icon name="home" size={18} />
          </button>
        )}
        <button
          onClick={ui.openAlertas}
          title="Alertas"
          aria-label={naoLidos > 0 ? `Alertas, ${naoLidos} não lidos` : 'Alertas'}
          className="relative flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="sino" size={18} />
          {naoLidos > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-critical)] px-1 text-[10px] font-bold text-white">
              {naoLidos}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
