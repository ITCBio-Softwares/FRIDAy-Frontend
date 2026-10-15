import { useUi } from '../context/useUi'
import Icon from '../components/Icon'
import IconeElemento from '../components/IconeElemento'
import { RECURSOS } from '../config/recursos'

// O ícone de cada opção é o do que vai ser criado: os mesmos usados no menu e nas telas (financiador, projeto,
// meta, etapa, produto, usuário, limiar). Rubrica e dedução não têm ícone próprio no conjunto: usam o
// gráfico (orçamento) e a seta de saída (valor deduzido).
const opcoes = [
  ['financiador', 'Novo financiador', { icone: 'financiadores' }],
  ['conta', 'Nova conta', { icone: 'financiadores' }],
  ['projeto', 'Novo projeto', { icone: 'projetos' }],
  ['rubrica', 'Nova rubrica', { icone: 'dashboard' }],
  ['deducao', 'Nova dedução', { icone: 'exportar' }],
  ['meta', 'Nova meta', { elemento: 'meta' }],
  ['etapa', 'Nova etapa', { elemento: 'etapa' }],
  ['produto', 'Novo produto', { elemento: 'produto' }],
  ['limiar', 'Novo limiar de alerta', { icone: 'limiar' }],
  ['usuario', 'Novo usuário', { icone: 'usuarios' }],
]

export default function NovoElemento() {
  const ui = useUi()

  return (
    <div className="mx-auto max-w-[760px]">
      <h2 className="mb-1 font-serif text-2xl font-semibold">Novo elemento</h2>
      <p className="mb-5 text-[var(--color-muted-3)]">Escolha o tipo de registro a cadastrar.</p>
      <div className="flex flex-col gap-2">
        {opcoes.filter(([key]) => key !== 'limiar' || RECURSOS.limiares).map(([key, label, { icone, elemento }]) => (
          <button
            key={key}
            onClick={() => ui.openForm(key)}
            className="flex items-center gap-3 rounded-[10px] border border-[var(--color-border)] bg-white px-4 py-3.5 text-left font-medium hover:border-[var(--color-accent)]"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center">
              {elemento ? <IconeElemento tipo={elemento} size={24} /> : <Icon name={icone} size={24} />}
            </span>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
