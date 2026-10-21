import { CLASSE_INPUT } from './estilos'

// Lista de responsáveis (nome + e-mail) de uma etapa: cada linha vira um registro da tabela RESPONSAVEL no
// backend. `valor` é sempre a lista inteira; adicionar, editar ou remover uma linha manda a lista inteira de
// novo pro aoMudar (o PUT da etapa substitui todos os responsáveis pelos que vierem no campo).
export function ListaResponsaveis({ campo, valor, desabilitado, aoMudar }) {
  const linhas = valor ?? []
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted-1">{campo.rotulo}</legend>
      {linhas.length === 0 && <p className="text-sm text-muted-4">Nenhum responsável adicionado.</p>}
      <div className="flex flex-col gap-2">
        {linhas.map((linha, i) => (
          <div key={i} className="flex items-start gap-2">
            <input
              type="text"
              placeholder="Nome"
              value={linha.nome ?? ''}
              onChange={(e) => atualizarLinha(i, { nome: e.target.value })}
              disabled={desabilitado}
              aria-label={`Nome do responsável ${i + 1}`}
              className={`${CLASSE_INPUT} flex-1`}
            />
            <input
              type="email"
              placeholder="E-mail (opcional)"
              value={linha.email ?? ''}
              onChange={(e) => atualizarLinha(i, { email: e.target.value })}
              disabled={desabilitado}
              aria-label={`E-mail do responsável ${i + 1}`}
              className={`${CLASSE_INPUT} flex-1`}
            />
            <button
              type="button"
              onClick={() => remover(i)}
              disabled={desabilitado}
              aria-label={`Remover responsável ${i + 1}`}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-border text-critical hover:bg-red-50 disabled:opacity-50"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => aoMudar([...linhas, { nome: '', email: '' }])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-accent hover:underline disabled:opacity-50"
      >
        + Adicionar responsável
      </button>
    </fieldset>
  )
}
