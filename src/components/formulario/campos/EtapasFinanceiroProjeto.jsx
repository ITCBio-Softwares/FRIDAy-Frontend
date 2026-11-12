import { formatarMoeda } from '../../../data/formatadores'
import { CLASSE_INPUT } from './estilos'
import { InputNumerico } from './InputNumerico'

// Etapas financeiras do projeto (parcelas do financiador): cada linha vira uma EtapaFinanceiro, uma vez que
// o projeto for salvo (mesmo mecanismo pós-save de `novosLimiares`/`criarLimiaresNovos`, ver
// PaginaFormulario.jsx). `opcoes.valorOrcado` (resolvido em montarOpcoesDoCampo, formSpecs.js) é o valor
// aprovado que o projeto tem preenchido agora, usado só pra mostrar o percentual e a soma restante ao vivo —
// sem nenhuma etapa preenchida, o projeto nasce com uma "Etapa Única" (100%) automática.
export function EtapasFinanceiroProjeto({ campo, valor, desabilitado, opcoes, aoMudar }) {
  const linhas = valor ?? []
  const valorOrcado = Number(opcoes.valorOrcado) || 0
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))
  const somaDistribuida = linhas.reduce((s, l) => s + (Number(l.valorDistribuido) || 0), 0)
  const restante = valorOrcado - somaDistribuida

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted-1">{campo.rotulo}</legend>
      {linhas.length === 0 && (
        <p className="text-sm text-muted-4">
          Nenhuma etapa adicionada: o projeto tem uma única "Etapa Única" (100% do aprovado). Adicione etapas para dividir o valor em
          parcelas; as rubricas serão redistribuídas.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {linhas.map((linha, i) => {
          const percentual = valorOrcado > 0 ? ((Number(linha.valorDistribuido) || 0) / valorOrcado) * 100 : 0
          return (
            <div key={i} className="rounded-md border border-border p-3">
              {linha.status === 'encerrada' && (
                <p className="mb-1.5 text-xs text-muted-3">
                  Etapa encerrada (o saldo dela já foi registrado): mudar os valores pede confirmação.
                </p>
              )}
              <div className="mb-2 flex items-start gap-2">
                <InputNumerico
                  aceitaDecimal={false}
                  placeholder="Nº"
                  valor={linha.numero ?? ''}
                  aoMudar={(v) => atualizarLinha(i, { numero: v })}
                  disabled={desabilitado}
                  aria-label={`Número da etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} !w-16 shrink-0`}
                />
                <input
                  type="date"
                  value={linha.dataInicio ?? ''}
                  onChange={(e) => atualizarLinha(i, { dataInicio: e.target.value })}
                  disabled={desabilitado}
                  aria-label={`Início da etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} min-w-0 flex-1`}
                />
                <input
                  type="date"
                  value={linha.dataFim ?? ''}
                  onChange={(e) => atualizarLinha(i, { dataFim: e.target.value })}
                  disabled={desabilitado}
                  aria-label={`Término da etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  onClick={() => remover(i)}
                  disabled={desabilitado}
                  aria-label={`Remover etapa ${i + 1}`}
                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-border text-critical hover:bg-red-50 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
              <div className="flex items-center gap-2">
                <InputNumerico
                  placeholder="Valor distribuído (R$)"
                  valor={linha.valorDistribuido ?? ''}
                  aoMudar={(v) => atualizarLinha(i, { valorDistribuido: v })}
                  disabled={desabilitado}
                  aria-label={`Valor distribuído na etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} min-w-0 flex-1`}
                />
                <span className="w-16 shrink-0 text-right font-mono text-sm text-muted-2">{percentual.toFixed(2)}%</span>
              </div>
            </div>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => aoMudar([...linhas, { numero: linhas.length + 1, dataInicio: '', dataFim: '', valorDistribuido: '' }])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-accent hover:underline disabled:opacity-50"
      >
        + Adicionar etapa
      </button>
      {linhas.length > 0 && (
        <p className="mt-2 text-sm" style={{ color: restante === 0 ? 'var(--color-ok)' : 'var(--color-critical)' }}>
          {restante === 0
            ? 'A soma das etapas bate com o valor aprovado.'
            : `Falta distribuir ${formatarMoeda(restante)} (soma das etapas tem que fechar com o valor aprovado).`}
        </p>
      )}
    </fieldset>
  )
}
