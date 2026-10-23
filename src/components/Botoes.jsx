import Icon from './Icon'

// Botão só com ícone (34px): "Novo …" é a versão redonda sem borda; `contorno` é a quadrada com borda ("Exportar …").
// `rotulo` serve de nome acessível e de dica (title).
export function BotaoIcone({ icone, rotulo, contorno = false, tamanhoIcone = contorno ? 17 : 28, className = '', ...resto }) {
  const forma = contorno
    ? 'rounded-[9px] border border-border-soft text-muted-1 hover:bg-app-bg disabled:opacity-40'
    : 'rounded-full hover:bg-accent-soft'
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center ${forma} ${className}`}
      {...resto}
    >
      <Icon name={icone} size={tamanhoIcone} />
    </button>
  )
}

// Botão quadrado (28px) de "Editar" dos cartões. `rotulo` é o nome acessível (ex.: "Editar Conta X").
export function BotaoEditar({ rotulo, className = '', ...resto }) {
  return (
    <button
      type="button"
      title="Editar"
      aria-label={rotulo}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-accent hover:bg-accent-soft ${className}`}
      {...resto}
    >
      <Icon name="editar" size={16} />
    </button>
  )
}

const BASE_SOLIDO = 'rounded-md px-5 py-2 text-sm font-medium text-white disabled:opacity-60'

// Botão sólido de ação principal de um formulário ou diálogo (Salvar, Ok, Confirmar). `type="button"` por
// padrão; passe `type="submit"` para submeter o form em volta.
export function BotaoPrimario({ className = '', ...resto }) {
  return <button type="button" className={`${BASE_SOLIDO} bg-accent hover:bg-accent-hover ${className}`} {...resto} />
}

// Mesmo formato de BotaoPrimario, em vermelho: confirmar uma ação destrutiva (ex.: "Sim, excluir" num
// DialogoConfirmacao perigo).
export function BotaoPerigo({ className = '', ...resto }) {
  return <button type="button" className={`${BASE_SOLIDO} bg-critical hover:opacity-90 ${className}`} {...resto} />
}

// Botão com contorno de ação secundária de um formulário ou diálogo (Cancelar, Fechar).
export function BotaoSecundario({ className = '', ...resto }) {
  return (
    <button
      type="button"
      className={`rounded-md border border-border px-4 py-2 text-sm hover:bg-app-bg disabled:opacity-50 ${className}`}
      {...resto}
    />
  )
}
