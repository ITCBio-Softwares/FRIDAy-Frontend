import { useState } from 'react'
import { produtos, corPrioridade } from '../data/dados'

const STATUS = [
  ['Planejado', 'var(--color-muted-2)', '□'],
  ['Em Andamento', 'var(--color-warn)', '⚡'],
  ['Concluído', 'var(--color-ok)', '✓'],
  ['Entregue', 'var(--color-accent)', '✓'],
]

export default function Produtos() {
  const [aba, setAba] = useState('planejado')
  const [statusPorProduto, setStatusPorProduto] = useState({})
  const [menuAberto, setMenuAberto] = useState(null)

  return (
    <div className="mx-auto flex h-full max-w-[1600px] flex-col">
      <h2 className="mb-3.5 text-center font-serif text-[26px] font-semibold">Produtos</h2>
      <div className="mb-4 flex gap-0.5">
        {[
          ['planejado', 'Planejado'],
          ['real', 'Real'],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setAba(key)}
            className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-4 py-2 font-medium ${
              aba === key ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-2)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto rounded-b-xl rounded-tr-xl border border-[var(--color-border)] bg-white p-[18px]">
        {(() => {
          const real = aba === 'real'
          // Na aba "Real" só mostramos produtos que já tiveram um status marcado
          // (via o menu de cada card) — "Planejado" continua mostrando todos.
          const produtosExibidos = real
            ? produtos.filter((p) => statusPorProduto[p.nome] !== undefined)
            : produtos

          if (produtosExibidos.length === 0) {
            return (
              <p className="text-sm text-[var(--color-muted-4)]">
                {produtos.length === 0
                  ? 'Nenhum produto cadastrado ainda.'
                  : 'Nenhum produto com status registrado ainda — marque um pelo menu do card na aba Planejado.'}
              </p>
            )
          }

          return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {produtosExibidos.map((p) => {
            const st = STATUS[statusPorProduto[p.nome] ?? 0]
            const cor = real ? st[1] : corPrioridade[p.prioridade]
            return (
              <div key={p.nome} className="relative flex min-h-[132px] flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-white p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <span className="text-[19px] font-semibold">{p.nome}</span>
                  <button
                    onClick={() => setMenuAberto(menuAberto === p.nome ? null : p.nome)}
                    title={real ? 'Alterar status' : 'Alterar prioridade'}
                    aria-label={`${real ? 'Alterar status' : 'Alterar prioridade'} de ${p.nome}`}
                    aria-haspopup="true"
                    aria-expanded={menuAberto === p.nome}
                    className="flex h-[26px] w-[26px] shrink-0 items-center justify-center"
                    style={{ color: cor }}
                  >
                    {real ? (
                      <span className="flex h-[17px] w-[17px] items-center justify-center rounded border-[1.8px] text-[11px] font-bold" style={{ borderColor: cor }}>
                        {st[2]}
                      </span>
                    ) : (
                      <span className="block h-3.5 w-3.5 rounded-full" style={{ background: cor }} />
                    )}
                  </button>
                </div>
                <span className="w-fit rounded-md border border-[var(--color-border)] px-2 py-0.5 font-mono text-[11px]">
                  {p.projeto}
                </span>
                <span className="text-xs text-[var(--color-muted-2)]">
                  {real ? 'Início: — · Entrega: —' : 'Prazo: —'}
                </span>

                {menuAberto === p.nome && (
                  <div className="absolute right-3 top-[34px] z-10 w-48 overflow-hidden rounded-[10px] border border-[var(--color-border)] bg-white shadow-lg">
                    <div className="border-b border-[var(--color-border-soft)] bg-[var(--color-app-bg)] px-3 py-2 text-xs text-[var(--color-muted-3)]">
                      {real ? 'Status' : 'Prioridade'}
                    </div>
                    {(real ? STATUS : Object.entries(corPrioridade)).map((opt, j) => {
                      const label = real ? opt[0] : opt[0]
                      const cor2 = real ? opt[1] : opt[1]
                      return (
                        <button
                          key={label}
                          onClick={() => {
                            setStatusPorProduto((m) => ({ ...m, [p.nome]: j }))
                            setMenuAberto(null)
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[var(--color-app-bg)]"
                        >
                          <span className="h-2 w-2 rounded-full" style={{ background: cor2 }} />
                          {label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
          )
        })()}
      </div>
    </div>
  )
}
