import { useModalAcessivel } from '../hooks/useModalAcessivel'

// Seletor em "center peek": um cartão no centro da tela, por cima do conteúdo, para escolher um valor de
// status, prioridade etc. Cada opção mostra o seu ícone. O valor atual vem marcado. Esc, clique fora ou
// "Cancelar" fecham sem escolher. Escolher NÃO grava: quem usa decide o que fazer (ex.: pedir confirmação).
//   opcoes: [{ valor, rotulo, icone (elemento React) }]
export default function SeletorCentral({ titulo, subtitulo, opcoes, atual, desabilitado = false, aoEscolher, aoCancelar }) {
  const ref = useModalAcessivel(true)

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && aoCancelar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoCancelar()
        }
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-seletor"
        aria-describedby={subtitulo ? 'subtitulo-seletor' : undefined}
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
      >
        <h2 id="titulo-seletor" className="font-serif text-lg font-semibold">
          {titulo}
        </h2>
        {subtitulo && (
          <p id="subtitulo-seletor" className="mb-3 mt-0.5 text-sm text-[var(--color-muted-2)]">
            {subtitulo}
          </p>
        )}
        <div role="group" aria-label={titulo} className="flex flex-col gap-1.5">
          {opcoes.map((o) => {
            const ehAtual = o.valor === atual
            return (
              <button
                key={o.valor}
                type="button"
                onClick={() => aoEscolher(o.valor)}
                disabled={desabilitado}
                aria-current={ehAtual ? 'true' : undefined}
                className={`flex items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left hover:bg-[var(--color-app-bg)] disabled:opacity-60 ${
                  ehAtual ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]' : 'border-[var(--color-border-soft)]'
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center">{o.icone}</span>
                <span className="flex-1 font-medium">{o.rotulo}</span>
                {ehAtual && <span className="text-xs font-semibold text-[var(--color-accent)]">atual</span>}
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={aoCancelar}
            className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
