import { useState } from 'react'
import { porId } from '../../api/colecoes'
import { useLimiaresDoProjeto, useSalvarRegistro } from '../../hooks/useDados'
import { FORM_SPECS, montarOpcoesDoCampo, valorPadrao } from '../../forms/formSpecs'
import { campoVisivel, montarPayload, validarFormulario } from '../../forms/validacao'
import { caracterLimiarOpcoes, corLimiarOpcoes } from '../../data/enums'
import CampoFormulario from '../../components/formulario/CampoFormulario'
import Modal from '../../components/Modal'
import { CLASSE_INPUT } from '../../components/formulario/campos/estilos'
import { InputNumerico } from '../../components/formulario/campos/InputNumerico'

function tituloDoElemento(escopo, escopoId, { rubricasPorId, metasPorId, etapasPorId, produtosPorId }) {
  if (escopo === 'PROJETO' || !escopoId) return 'Projeto inteiro'
  if (escopo === 'RUBRICA') return rubricasPorId.get(escopoId)?.nome ?? 'Rubrica'
  if (escopo === 'META') return metasPorId.get(escopoId)?.titulo ?? 'Meta'
  if (escopo === 'ETAPA') return etapasPorId.get(escopoId)?.titulo ?? 'Etapa'
  if (escopo === 'PRODUTO') return produtosPorId.get(escopoId)?.titulo ?? 'Produto'
  if (escopo === 'DEDUCAO') return 'Lançamento'
  return 'Elemento'
}

// Uma linha editável de um limiar já existente: nome, valor e cor podem mudar (PUT ao clicar em Salvar);
// caráter e escopo não (mesmo recorte do "Limiares de alerta" dos formulários — ver ListaLimiares em
// CampoFormulario.jsx, mesmo padrão visual).
function LinhaLimiar({ limiar, edicao, aoMudar, aoSalvar, salvando, erro, somenteLeitura }) {
  const valores = edicao ?? { nome: limiar.nome, valor: String(limiar.valor), cor: limiar.cor }
  const sujo = Boolean(edicao)
  const travado = salvando || somenteLeitura

  return (
    <div className="rounded-md border border-border p-3">
      {somenteLeitura && (
        <p className="mb-2 text-xs text-muted-3">O backend só grava limiares do projeto inteiro: este só pode ser consultado.</p>
      )}
      {erro && (
        <p role="alert" className="mb-2 text-sm text-critical">
          {erro}
        </p>
      )}
      <div className="mb-2 flex items-start gap-2">
        <div className={`${CLASSE_INPUT} !w-auto flex-1 border-dashed bg-app-bg text-muted-2`}>
          {caracterLimiarOpcoes.find((o) => o.valor === limiar.carater)?.rotulo ?? limiar.carater}
        </div>
        <InputNumerico
          aceitaDecimal={limiar.carater !== 'CRONOGRAMA'}
          valor={valores.valor}
          aoMudar={(v) => aoMudar({ valor: v })}
          disabled={travado}
          aria-label={`Valor de ${limiar.nome}`}
          className={`${CLASSE_INPUT} !w-24 shrink-0`}
        />
      </div>
      <input
        type="text"
        value={valores.nome}
        onChange={(e) => aoMudar({ nome: e.target.value })}
        disabled={travado}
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
              disabled={travado}
              onClick={() => aoMudar({ cor: o.valor })}
              className="flex h-6 w-6 items-center justify-center rounded-full disabled:opacity-50"
              style={{
                background: o.valor,
                outline: valores.cor === o.valor ? '2px solid var(--color-ink)' : 'none',
                outlineOffset: '2px',
              }}
            />
          ))}
        </div>
        {sujo && !somenteLeitura && (
          <button
            type="button"
            onClick={aoSalvar}
            disabled={salvando || !valores.nome.trim() || valores.valor === ''}
            className="shrink-0 rounded-md bg-accent px-3 py-1 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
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

function NovoLimiarInline({ projeto, listas }) {
  const spec = FORM_SPECS.limiar
  // Sem os níveis de meta/etapa/produto (campos virtuais): o backend só grava limiares do projeto inteiro.
  const camposVisiveis = spec.campos.filter((c) => c.chave !== 'projetoId' && c.chave !== 'ativo' && !c.virtual)
  const [dados, setDados] = useState(() => dadosIniciais(spec, projeto))
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const salvar = useSalvarRegistro()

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
    setErroGeral('')
    try {
      await salvar.mutateAsync({ recurso: 'limiares', dados: montarPayload(spec, dados, false, listas) })
      setDados(dadosIniciais(spec, projeto))
      setErros({})
    } catch (erro) {
      setErroGeral(erro.message)
    }
  }

  return (
    <div className="rounded-md border border-dashed border-border p-4">
      <div className="mb-3 text-sm font-semibold text-ink">Novo limiar</div>
      {erroGeral && (
        <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-critical">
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
        disabled={salvar.isPending}
        className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
      >
        {salvar.isPending ? 'Adicionando…' : '+ Adicionar limiar'}
      </button>
    </div>
  )
}

// Modal do botão "Editar" do Painel de Risco: todos os limiares do projeto (qualquer escopo), agrupados por
// elemento, cada um editável em nome/valor/cor (caráter e escopo não mudam depois de criado); "Novo limiar"
// embutido abaixo, pros que ainda não existem.
export default function GerenciarLimiaresModal({ projeto, listas, aoFechar }) {
  const limiaresQ = useLimiaresDoProjeto(projeto.id)
  const salvarRegistro = useSalvarRegistro()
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
      await salvarRegistro.mutateAsync({
        recurso: 'limiares',
        id: limiar.id,
        dados: { nome: v.nome.trim(), valor: Number(v.valor), cor: v.cor },
      })
      setEdicoes((e) => {
        const { [limiar.id]: _removido, ...resto } = e
        return resto
      })
    } catch (erro) {
      setErroPorId((e) => ({ ...e, [limiar.id]: erro.message }))
    } finally {
      setSalvandoId(null)
    }
  }

  return (
    <Modal aoFechar={aoFechar} z={50} ariaLabelledBy="titulo-limiares-modal" className="max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 id="titulo-limiares-modal" className="font-serif text-lg font-semibold">
          Limiares de alerta
        </h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar" className="text-lg text-muted-3 hover:text-ink">
          ✕
        </button>
      </div>

      {limiaresQ.isPending ? (
        <p className="text-sm text-muted-4">Carregando…</p>
      ) : grupos.size === 0 ? (
        <p className="mb-5 text-sm text-muted-4">Nenhum limiar configurado.</p>
      ) : (
        <div className="mb-5 flex flex-col gap-5">
          {[...grupos.values()].map((g) => (
            <div key={`${g.escopo}:${g.escopoId ?? 'projeto'}`}>
              <div className="mb-2 text-sm font-semibold text-ink">{tituloDoElemento(g.escopo, g.escopoId, ctxTitulos)}</div>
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
                    somenteLeitura={l.escopo !== 'PROJETO'}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <NovoLimiarInline projeto={projeto} listas={listas} />
    </Modal>
  )
}
