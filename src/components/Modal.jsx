import { createPortal } from 'react-dom'
import { useModalAcessivel } from '../hooks/useModalAcessivel'

// z-index tem que ser uma classe literal pro Tailwind reconhecer em tempo de build (gerar a partir de uma
// string montada não funciona) — por isso o mapa, em vez de `z-[${z}]`.
const Z = { 50: 'z-50', 55: 'z-[55]', 60: 'z-[60]', 70: 'z-[70]' }

// Fundo escurecido + caixa central, igual nos 8 modais do app: trava o foco (useModalAcessivel), fecha no Esc
// e no clique fora de `aoFechar` for passada — sem ela, a pessoa é obrigada a escolher um dos botões (ex.:
// AlertaNotificacao em NotificacoesAoEntrar.jsx). `fecharNoClique=false` mantém o Esc mas tira o clique fora
// (ex.: MudancaDeIntervalo, que já tem um botão "Cancelar"). Pra travar os dois enquanto uma ação está em
// andamento, a chamadora passa `aoFechar={ocupado ? undefined : aoCancelar}`.
// `as="form"` troca a caixa de `<div>` pra `<form>` (ex.: MudancaDeIntervalo, que submete com Enter).
export default function Modal({
  aoFechar,
  fecharNoClique = true,
  z = 60,
  as: Caixa = 'div',
  role = 'dialog',
  ariaLabelledBy,
  ariaDescribedBy,
  onSubmit,
  style,
  className = '',
  children,
}) {
  const ref = useModalAcessivel(true)

  // Vai para o <body> (portal): um modal aberto dentro de um cartão esmaecido (opacity, overflow) herdaria a transparência
  // e ficaria preso ao cartão, como o "Reativar" dos cartões inativos.
  return createPortal(
    <div
      className={`fixed inset-0 ${Z[z]} flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm`}
      onClick={aoFechar && fecharNoClique ? (e) => e.target === e.currentTarget && aoFechar() : undefined}
      onKeyDown={
        aoFechar
          ? (e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                aoFechar()
              }
            }
          : undefined
      }
    >
      <Caixa
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        onSubmit={onSubmit}
        style={style}
        className={`rounded-2xl bg-white shadow-xl ${className}`}
      >
        {children}
      </Caixa>
    </div>,
    document.body
  )
}
