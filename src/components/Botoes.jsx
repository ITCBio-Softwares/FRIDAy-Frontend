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
