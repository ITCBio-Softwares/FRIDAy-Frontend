import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { projetos, financiadores, corPorcentagem } from '../data/dados'
import { useUi } from '../context/UiContext'
import Icon from '../components/Icon'

export default function Projetos() {
  const [busca, setBusca] = useState('')
  const [filtroAberto, setFiltroAberto] = useState(false)
  const [filtroFinanciador, setFiltroFinanciador] = useState('')
  const navigate = useNavigate()
  const ui = useUi()

  const filtrados = projetos.filter(
    (p) =>
      p.id.toLowerCase().includes(busca.toLowerCase()) &&
      (!filtroFinanciador || p.financiador === filtroFinanciador)
  )

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2">
          <span className="text-[var(--color-muted-4)]">⌕</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="buscar por código"
            aria-label="Buscar projeto por código"
            className="flex-1 border-none bg-transparent outline-none"
          />
        </div>
        <button
          onClick={() => ui.openForm('projeto')}
          title="Novo projeto"
          aria-label="Novo projeto"
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--color-accent)] text-lg font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          +
        </button>
        <div className="relative shrink-0">
          <button
            onClick={() => setFiltroAberto((v) => !v)}
            title="Filtrar"
            aria-label="Filtrar"
            aria-expanded={filtroAberto}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)]"
            style={{ background: filtroAberto ? 'var(--color-accent-soft)' : '#fff' }}
          >
            <Icon name="filtro" size={17} />
          </button>
          {filtroAberto && (
            <div className="absolute right-0 top-11 z-30 w-[min(300px,86vw)] rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-lg">
              <label htmlFor="filtro-financiador" className="mb-1.5 block text-[var(--color-muted-2)]">Financiador:</label>
              <select
                id="filtro-financiador"
                value={filtroFinanciador}
                onChange={(e) => setFiltroFinanciador(e.target.value)}
                className="w-full rounded-md border border-[var(--color-border)] bg-white px-2.5 py-2"
              >
                <option value="">Todos</option>
                {financiadores.map((f) => (
                  <option key={f.nome} value={f.nome}>
                    {f.nome}
                  </option>
                ))}
              </select>
              <div className="mt-3.5 flex justify-end gap-2.5">
                <button
                  onClick={() => setFiltroFinanciador('')}
                  className="rounded-lg border border-[var(--color-border)] px-4 py-2 hover:bg-[var(--color-app-bg)]"
                >
                  Limpar
                </button>
                <button
                  onClick={() => setFiltroAberto(false)}
                  className="rounded-lg bg-[var(--color-accent)] px-4 py-2 font-medium text-white hover:bg-[var(--color-accent-hover)]"
                >
                  Aplicar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
        {filtrados.map((p) => (
          <div
            key={p.id}
            onClick={() => navigate(`/projetos/${p.id}`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                navigate(`/projetos/${p.id}`)
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Ver detalhes do projeto ${p.id}`}
            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-white p-[18px] hover:border-[var(--color-accent)] focus:outline-2 focus:outline-[var(--color-accent)]"
          >
            <div className="mb-1 flex items-start justify-between gap-2.5">
              <div className="text-2xl font-semibold">{p.id}</div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  ui.openForm('projeto', {
                    nome: p.id,
                    financiador: p.financiador,
                    escopo: p.escopo,
                    responsavel: p.responsavel,
                    descricao: p.descricao,
                  })
                }}
                title="Editar"
                aria-label={`Editar ${p.id}`}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
              >
                ✎
              </button>
            </div>
            <div className="text-[var(--color-muted-1)]">{p.financiador}</div>
            <div className="mb-2.5 font-mono text-xs text-[var(--color-muted-4)]">
              {p.inicio} - {p.fim}
            </div>
            <div className="mb-1 flex items-center gap-2">
              <div className="h-2 flex-1 rounded bg-[var(--color-border-faint)]">
                <div className="h-2 rounded" style={{ width: `${p.consumo}%`, background: corPorcentagem(p.consumo) }} />
              </div>
              <span className="font-mono text-xs font-semibold" style={{ color: corPorcentagem(p.consumo) }}>
                {p.consumo}%
              </span>
            </div>
            <div className="mb-3 text-xs text-[var(--color-muted-4)]">do saldo consumido</div>
            <div className="mb-1.5 text-[var(--color-muted-2)]">Descrição:</div>
            <p className="text-sm text-[var(--color-muted-3)]">{p.descricao || 'Sem descrição.'}</p>
          </div>
        ))}
      </div>
      {filtrados.length === 0 && (
        <div className="p-[18px] text-[var(--color-muted-3)]">
          {projetos.length === 0 ? 'Nenhum projeto cadastrado ainda.' : 'Nenhum projeto corresponde ao filtro.'}
        </div>
      )}
    </div>
  )
}
