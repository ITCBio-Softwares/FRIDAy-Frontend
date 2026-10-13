import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { servicos } from '../../api/servicos'
import { porId } from '../../api/colecoes'
import { useLimiaresDoProjeto } from '../../hooks/useDados'
import { useModalAcessivel } from '../../hooks/useModalAcessivel'
import { FORM_SPECS, montarOpcoesDoCampo, valorPadrao } from '../../forms/formSpecs'
import { campoVisivel, montarPayload, validarFormulario } from '../../forms/validacao'
import { caracterLimiarOpcoes, corLimiarOpcoes } from '../../data/dados'
import CampoFormulario, { CLASSE_INPUT } from '../../components/CampoFormulario'

function tituloDoElemento(escopo, escopoId, { rubricasPorId, metasPorId, etapasPorId, produtosPorId }) {
  if (escopo === 'PROJETO' || !escopoId) return 'Projeto inteiro'
  if (escopo === 'RUBRICA') return rubricasPorId.get(escopoId)?.nome ?? 'Rubrica'
  if (escopo === 'META') return metasPorId.get(escopoId)?.titulo ?? 'Meta'
  if (escopo === 'ETAPA') return etapasPorId.get(escopoId)?.titulo ?? 'Etapa'
  if (escopo === 'PRODUTO') return produtosPorId.get(escopoId)?.titulo ?? 'Produto'
  if (escopo === 'DEDUCAO') return 'Dedução'
  return 'Elemento'
}

// Uma linha editável de um limiar já existente: nome, valor e cor podem mudar (PUT ao clicar em Salvar);
// caráter e escopo não (mesmo recorte do "Limiares de alerta" dos formulários — ver ListaLimiares em
// CampoFormulario.jsx, mesmo padrão visual).
function LinhaLimiar({ limiar, edicao, aoMudar, aoSalvar, salvando, erro }) {
  const valores = edicao ?? { nome: limiar.nome, valor: String(limiar.valor), cor: limiar.cor }
  const sujo = Boolean(edicao)

  return (
    <div className="rounded-md border border-[var(--color-border)] p-3">
      {erro && <p role="alert" className="mb-2 text-sm text-[var(--color-critical)]">{erro}</p>}
      <div className="mb-2 flex items-start gap-2">
        <div className={`${CLASSE_INPUT} !w-auto flex-1 border-dashed bg-[var(--color-app-bg)] text-[var(--color-muted-2)]`}>
          {caracterLimiarOpcoes.find((o) => o.valor === limiar.carater)?.rotulo ?? limiar.carater}
        </div>
        <input
          type="number"
          value={valores.valor}
          onChange={(e) => aoMudar({ valor: e.target.value })}
          disabled={salvando}
          min={limiar.carater === 'CRONOGRAMA' ? 1 : 0}
          max={limiar.carater === 'FINANCEIRO' ? 100 : undefined}
          aria-label={`Valor de ${limiar.nome}`}
          className={`${CLASSE_INPUT} !w-24 shrink-0`}
        />
      </div>
      <input
        type="text"
        value={valores.nome}
        onChange={(e) => aoMudar({ nome: e.target.value })}
        disabled={salvando}
        aria-label="Nome do limiar"
        className={`${CLASSE_INPUT} mb-2`}
      />
      <div className="flex items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Cor do limiar" className="flex flex-wrap gap-2">
          {corLimiarOpcoes.map((o) => (
            <button
              key={o.valor}
              type="button"
              role="radio"
              aria-checked={valores.cor === o.valor}
              aria-label={o.rotulo}
              title={o.rotulo}
              disabled={salvando}
              onClick={() => aoMudar({ cor: o.valor })}
              className="flex h-6 w-6 items-center justify-center rounded-full disabled:opacity-50"
              style={{ background: o.valor, outline: valores.cor === o.valor ? '2px solid var(--color-ink)' : 'none', outlineOffset: '2px' }}
            />
          ))}
        </div>
        {sujo && (
          <button
            type="button"
            onClick={aoSalvar}
            disabled={salvando || !valores.nome.trim() || valores.valor === ''}
            className="shrink-0 rounded-md bg-[var(--color-accent)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        )}
      </div>
    </div>
  )
}

// Mini formulário embutido, mesmos campos do formulário "Novo Limiar de Alerta" (FORM_SPECS.limiar) menos
// Projeto (fixo nesta tela) e Ativo (sempre true) — reaproveita a mesma validação e o mesmo paraPayload
// (cascata meta/etapa/produto → escopo/escopoId), então cria um limiar de qualquer escopo do projeto, não só
// PROJETO, com o mesmo resultado de abrir o formulário completo.
// Mesma base de valores iniciais que PaginaFormulario.jsx monta ao criar (campos com `padrao`, ex. ativo:
// true), mais o projeto fixo — mesmo sem o campo "Ativo" aparecer aqui (sempre nasce ativo).
const dadosIniciais = (spec, projeto) => ({
  ...Object.fromEntries(spec.campos.filter((c) => c.padrao !== undefined).map((c) => [c.chave, valorPadrao(c)])),
  projetoId: projeto.id,
})

function NovoLimiarInline({ projeto, listas, aoCriado }) {
  const spec = FORM_SPECS.limiar
  const camposVisiveis = spec.campos.filter((c) => c.chave !== 'projetoId' && c.chave !== 'ativo')
  const [dados, setDados] = useState(() => dadosIniciais(spec, projeto))
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  const alterar = (chave) => (valor) => {
    setDados((d) => ({ ...d, [chave]: valor }))
    setErros((e) => (e[chave] ? { ...e, [chave]: undefined } : e))
  }

  const adicionar = async () => {
    const invalidos = validarFormulario(spec, dados, false, listas)
    if (Object.keys(invalidos).length > 0) {
      setErros(invalidos)
      return
    }
    setEnviando(true)
    setErroGeral('')
    try {
      await servicos.limiares.criar(montarPayload(spec, dados, false, listas))
      setDados(dadosIniciais(spec, projeto))
      setErros({})
      await aoCriado()
    } catch (erro) {
      setErroGeral(erro.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="rounded-md border border-dashed border-[var(--color-border)] p-4">
      <div className="mb-3 text-sm font-semibold text-[var(--color-ink)]">Novo limiar</div>
      {erroGeral && (
        <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
          {erroGeral}
        </p>
      )}
      <div className="flex flex-col gap-4">
        {camposVisiveis
          .filter((campo) => campoVisivel(campo, dados, false, listas))
          .map((campo) => {
            const { opcoes, semOpcoes } = montarOpcoesDoCampo(campo, dados, listas)
            return (
              <CampoFormulario
                key={campo.chave}
                campo={campo}
                valor={dados[campo.chave]}
                erro={erros[campo.chave]}
                desabilitado={semOpcoes}
                opcoes={opcoes}
                aoMudar={alterar(campo.chave)}
              />
            )
          })}
      </div>
      <button
        type="button"
        onClick={adicionar}
        disabled={enviando}
        className="mt-4 rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
      >
        {enviando ? 'Adicionando…' : '+ Adicionar limiar'}
      </button>
    </div>
  )
}

// Modal do botão "Editar" do Painel de Risco: todos os limiares do projeto (qualquer escopo), agrupados por
// elemento, cada um editável em nome/valor/cor (caráter e escopo não mudam depois de criado); "Novo limiar"
// embutido abaixo, pros que ainda não existem.
export default function GerenciarLimiaresModal({ projeto, listas, aoFechar }) {
  const refModal = useModalAcessivel(true)
  const queryClient = useQueryClient()
  const limiaresQ = useLimiaresDoProjeto(projeto.id)
  const [edicoes, setEdicoes] = useState({}) // { [limiarId]: { nome, valor, cor } }
  const [salvandoId, setSalvandoId] = useState(null)
  const [erroPorId, setErroPorId] = useState({})

  const ctxTitulos = {
    rubricasPorId: porId(listas.rubricas ?? []),
    metasPorId: porId(listas.metas ?? []),
    etapasPorId: porId(listas.etapas ?? []),
    produtosPorId: porId(listas.produtos ?? []),
  }

  const limiares = (limiaresQ.data ?? []).filter((l) => l.ativo !== false)
  const grupos = new Map()
  for (const l of limiares) {
    const chave = `${l.escopo}:${l.escopoId ?? 'projeto'}`
    if (!grupos.has(chave)) grupos.set(chave, { escopo: l.escopo, escopoId: l.escopoId, limiares: [] })
    grupos.get(chave).limiares.push(l)
  }

  const mudar = (limiar, patch) =>
    setEdicoes((e) => ({
      ...e,
      [limiar.id]: { ...(e[limiar.id] ?? { nome: limiar.nome, valor: String(limiar.valor), cor: limiar.cor }), ...patch },
    }))

  const salvar = async (limiar) => {
    const v = edicoes[limiar.id]
    if (!v) return
    setSalvandoId(limiar.id)
    setErroPorId((e) => ({ ...e, [limiar.id]: undefined }))
    try {
      await servicos.limiares.atualizar(limiar.id, { nome: v.nome.trim(), valor: Number(v.valor), cor: v.cor })
      setEdicoes((e) => {
        const { [limiar.id]: _removido, ...resto } = e
        return resto
      })
      queryClient.invalidateQueries()
    } catch (erro) {
      setErroPorId((e) => ({ ...e, [limiar.id]: erro.message }))
    } finally {
      setSalvandoId(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div
        ref={refModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-limiares-modal"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="titulo-limiares-modal" className="font-serif text-lg font-semibold">
            Limiares de alerta
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)]"
          >
            ✕
          </button>
        </div>

        {limiaresQ.isPending ? (
          <p className="text-sm text-[var(--color-muted-4)]">Carregando…</p>
        ) : grupos.size === 0 ? (
          <p className="mb-5 text-sm text-[var(--color-muted-4)]">Nenhum limiar configurado.</p>
        ) : (
          <div className="mb-5 flex flex-col gap-5">
            {[...grupos.values()].map((g) => (
              <div key={`${g.escopo}:${g.escopoId ?? 'projeto'}`}>
                <div className="mb-2 text-sm font-semibold text-[var(--color-ink)]">
                  {tituloDoElemento(g.escopo, g.escopoId, ctxTitulos)}
                </div>
                <div className="flex flex-col gap-2">
                  {g.limiares.map((l) => (
                    <LinhaLimiar
                      key={l.id}
                      limiar={l}
                      edicao={edicoes[l.id]}
                      aoMudar={(patch) => mudar(l, patch)}
                      aoSalvar={() => salvar(l)}
                      salvando={salvandoId === l.id}
                      erro={erroPorId[l.id]}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <NovoLimiarInline projeto={projeto} listas={listas} aoCriado={() => queryClient.invalidateQueries()} />
      </div>
    </div>
  )
}
