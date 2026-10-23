import { tipoItemDeducaoOpcoes } from '../../../data/enums'
import { formatarMoeda } from '../../../data/formatadores'
import { CLASSE_INPUT } from './estilos'
import { InputNumerico } from './InputNumerico'

// Itens de uma dedução (produto comprado ou beneficiário pago): cada linha soma no valor total, calculado
// aqui mesmo e mostrado ao vivo — o campo `valor` da dedução nem aparece no formulário, é sintetizado em
// paraPayload (ver FORM_SPECS.deducao).
export function ItensDeducao({ campo, valor, desabilitado, aoMudar }) {
  const linhas = valor ?? []
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))
  const total = linhas.reduce((s, l) => s + (Number(l.valor) || 0), 0)

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted-1">
        {campo.rotulo}
        <span aria-hidden="true" className="text-critical">
          {' '}
          *
        </span>
      </legend>
      {linhas.length === 0 && <p className="text-sm text-muted-4">Nenhum item adicionado.</p>}
      <div className="flex flex-col gap-2">
        {linhas.map((linha, i) => (
          <div key={i} className="flex items-start gap-2">
            <select
              value={linha.tipo ?? ''}
              onChange={(e) => atualizarLinha(i, { tipo: e.target.value })}
              disabled={desabilitado}
              aria-label={`Tipo do item ${i + 1}`}
              className={`${CLASSE_INPUT} !w-auto min-w-0 bg-white`}
            >
              <option value="">Tipo…</option>
              {tipoItemDeducaoOpcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Descrição (produto ou beneficiário)"
              value={linha.descricao ?? ''}
              onChange={(e) => atualizarLinha(i, { descricao: e.target.value })}
              disabled={desabilitado}
              aria-label={`Descrição do item ${i + 1}`}
              className={`${CLASSE_INPUT} min-w-0 flex-1`}
            />
            <InputNumerico
              placeholder="Valor"
              valor={linha.valor ?? ''}
              aoMudar={(v) => atualizarLinha(i, { valor: v })}
              disabled={desabilitado}
              aria-label={`Valor do item ${i + 1}`}
              className={`${CLASSE_INPUT} !w-28 shrink-0`}
            />
            <button
              type="button"
              onClick={() => remover(i)}
              disabled={desabilitado}
              aria-label={`Remover item ${i + 1}`}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-border text-critical hover:bg-red-50 disabled:opacity-50"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => aoMudar([...linhas, { tipo: '', descricao: '', valor: '' }])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-accent hover:underline disabled:opacity-50"
      >
        + Adicionar item
      </button>
      <p className="mt-2 text-sm text-muted-1">
        Total: <strong className="font-mono">{formatarMoeda(total)}</strong>
      </p>
    </fieldset>
  )
}
