import { caracterLimiarOpcoes, corLimiarOpcoes } from '../../../data/enums'
import { CLASSE_INPUT } from './estilos'
import { InputNumerico } from './InputNumerico'
import { CARATERES_POR_ESCOPO, caraterEmDias } from '../../../data/limiares'

// Limiares deste elemento (projeto/rubrica/meta/etapa/produto/lançamento): vão em lote para o backend (PUT
// /limiares/projeto/{id}/sincronizar), só depois que o elemento salvar com sucesso (ver PaginaFormulario.jsx),
// já com escopo/escopoId resolvidos pelo formulário — por isso cada linha só pede o que o limiar tem de
// próprio: caráter, valor (dias de antecedência no cronograma e no pagamento, % no orçamento), nome e cor.
// `campo.escopo` limita os caráteres ao que aquele escopo suporta (ex.: meta, etapa e produto só têm prazo;
// lançamento só tem pagamento), a mesma matriz que o backend confere.
export function ListaLimiares({ campo, valor, desabilitado, aoMudar }) {
  const linhas = valor ?? []
  const existentes = linhas.filter((l) => l.id)
  const permitidos = CARATERES_POR_ESCOPO[campo.escopo ?? 'PROJETO']
  const caratereOpcoes = caracterLimiarOpcoes.filter((o) => permitidos.includes(o.valor))
  // Com um caráter só (meta, etapa, produto, lançamento), a linha nova já nasce com ele.
  const linhaNova = { carater: caratereOpcoes.length === 1 ? caratereOpcoes[0].valor : '', valor: '', nome: '', cor: '' }
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted-1">{campo.rotulo}</legend>
      {linhas.length === 0 && <p className="text-sm text-muted-4">Nenhum limiar adicionado.</p>}
      <div className="flex flex-col gap-3">
        {linhas.map((linha, i) => {
          const existente = Boolean(linha.id)
          return (
            <div key={linha.id ?? `novo-${i}`} className="rounded-md border border-border p-3">
              <div className="mb-2 flex items-start gap-2">
                {existente ? (
                  <div className={`${CLASSE_INPUT} !w-auto flex-1 border-dashed bg-app-bg text-muted-2`}>
                    {caracterLimiarOpcoes.find((o) => o.valor === linha.carater)?.rotulo ?? linha.carater}
                  </div>
                ) : (
                  <select
                    value={linha.carater ?? ''}
                    onChange={(e) => atualizarLinha(i, { carater: e.target.value, valor: '' })}
                    disabled={desabilitado}
                    aria-label={`Caráter do limiar ${i + 1}`}
                    className={`${CLASSE_INPUT} !w-auto min-w-0 flex-1 bg-white`}
                  >
                    <option value="">Selecione o caráter…</option>
                    {caratereOpcoes.map((o) => (
                      <option key={o.valor} value={o.valor}>
                        {o.rotulo}
                      </option>
                    ))}
                  </select>
                )}
                <InputNumerico
                  aceitaDecimal={!caraterEmDias(linha.carater)}
                  placeholder={caraterEmDias(linha.carater) ? 'Dias' : linha.carater === 'FINANCEIRO' ? '%' : 'Valor'}
                  valor={linha.valor ?? ''}
                  aoMudar={(v) => atualizarLinha(i, { valor: v })}
                  disabled={desabilitado || !linha.carater}
                  aria-label={`Valor do limiar ${i + 1}`}
                  className={`${CLASSE_INPUT} !w-24 shrink-0`}
                />
                {!existente && (
                  <button
                    type="button"
                    onClick={() => remover(i)}
                    disabled={desabilitado}
                    aria-label={`Remover limiar ${i + 1}`}
                    className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-border text-critical hover:bg-red-50 disabled:opacity-50"
                  >
                    ✕
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Nome do limiar"
                value={linha.nome ?? ''}
                onChange={(e) => atualizarLinha(i, { nome: e.target.value })}
                disabled={desabilitado}
                aria-label={`Nome do limiar ${i + 1}`}
                className={`${CLASSE_INPUT} mb-2`}
              />
              <div role="radiogroup" aria-label={`Cor do limiar ${i + 1}`} className="flex flex-wrap gap-2">
                {corLimiarOpcoes.map((o) => (
                  <button
                    key={o.valor}
                    type="button"
                    role="radio"
                    aria-checked={linha.cor === o.valor}
                    aria-label={o.rotulo}
                    title={o.rotulo}
                    disabled={desabilitado}
                    onClick={() => atualizarLinha(i, { cor: o.valor })}
                    className="flex h-6 w-6 items-center justify-center rounded-full disabled:opacity-50"
                    style={{
                      background: o.valor,
                      outline: linha.cor === o.valor ? '2px solid var(--color-ink)' : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {existentes.length > 0 && <div className="mb-1 mt-3 text-sm font-medium text-muted-1">Novo limiar</div>}
      <button
        type="button"
        onClick={() => aoMudar([...linhas, linhaNova])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-accent hover:underline disabled:opacity-50"
      >
        + Adicionar limiar
      </button>
    </fieldset>
  )
}
