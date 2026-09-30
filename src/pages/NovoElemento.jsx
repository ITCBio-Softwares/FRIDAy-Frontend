import { useUi } from '../context/UiContext'
import IconeElemento from '../components/IconeElemento'

const ICONES_DO_TIPO = ['meta', 'etapa', 'produto']

const opcoes = [
  ['financiador', 'Novo financiador'],
  ['projeto', 'Novo projeto'],
  ['rubrica', 'Nova rubrica'],
  ['deducao', 'Nova dedução'],
  ['meta', 'Nova meta'],
  ['etapa', 'Nova etapa'],
  ['produto', 'Novo produto'],
  ['limiar', 'Novo limiar de alerta'],
  ['usuario', 'Novo usuário'],
]

export default function NovoElemento() {
  const ui = useUi()

  return (
    <div className="mx-auto max-w-[760px]">
      <h2 className="mb-1 font-serif text-2xl font-semibold">Novo elemento</h2>
      <p className="mb-5 text-[var(--color-muted-3)]">Escolha o tipo de registro a cadastrar.</p>
      <div className="flex flex-col gap-2">
        {opcoes.map(([key, label]) => (
          <button
            key={key}
            onClick={() => ui.openForm(key)}
            className="flex items-center gap-3 rounded-[10px] border border-[var(--color-border)] bg-white px-4 py-3.5 text-left font-medium hover:border-[var(--color-accent)]"
          >
            {ICONES_DO_TIPO.includes(key) ? (
              <IconeElemento tipo={key} size={20} />
            ) : (
              <span className="flex h-5 w-5 items-center justify-center font-bold text-[var(--color-accent)]">+</span>
            )}
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
