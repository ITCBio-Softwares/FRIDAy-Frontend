import { createContext, useContext, useEffect, useState } from 'react'
import {
  financiadores,
  projetos,
  rubricas,
  cronogramaProjeto,
  corPrioridade,
  statusProjetoOpcoes,
  statusFinanceiroOpcoes,
  categoriaRubricaOpcoes,
  naturezaDespesaOpcoes,
  statusMetaOuEtapaOpcoes,
  statusProdutoOpcoes,
} from '../data/dados'
import AlertasPeek from '../components/AlertasPeek'
import { useModalAcessivel } from '../hooks/useModalAcessivel'

const metas = cronogramaProjeto.filter((n) => n.tipo === 'meta').map((n) => n.rotulo)

// Selects com opcoes: [] ainda são estrutura pendente de alinhar com o backend
// (ex: o vínculo de Produto com Projeto/Meta) — não é só falta de valores de enum.
// Os selects de enum (status, categoria, natureza, prioridade) já usam os valores
// reais de src/models/enums.py do backend, traduzidos em src/data/dados.js.
const FORM_SPECS = {
  financiador: {
    titulo: 'Novo Financiador',
    campos: [
      { chave: 'nome', rotulo: 'Nome do financiador', tipo: 'texto' },
      { chave: 'sigla', rotulo: 'Sigla', tipo: 'texto' },
      { chave: 'site', rotulo: 'Site', tipo: 'texto' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
    ],
  },
  projeto: {
    titulo: 'Novo Projeto',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'apelido', rotulo: 'Apelido', tipo: 'texto' },
      { chave: 'coordenador', rotulo: 'Coordenador', tipo: 'texto' },
      { chave: 'financiador', rotulo: 'Financiador', tipo: 'select', opcoes: financiadores.map((f) => f.nome), editavelEmEdicao: false },
      { chave: 'dataInicio', rotulo: 'Data de início', tipo: 'data' },
      { chave: 'dataConclusao', rotulo: 'Data de conclusão', tipo: 'data' },
      { chave: 'valorOrcado', rotulo: 'Valor orçado', tipo: 'float' },
      { chave: 'status', rotulo: 'Status', tipo: 'multiSelect', opcoes: statusProjetoOpcoes, editavelEmEdicao: false },
      { chave: 'linkPasta', rotulo: 'Link da pasta compartilhada', tipo: 'texto' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'limiarAtencaoOrcamento', rotulo: 'Limiar de atenção orçamento (%)', tipo: 'inteiro' },
      { chave: 'limiarCriticoOrcamento', rotulo: 'Limiar crítico orçamento (%)', tipo: 'inteiro' },
      { chave: 'limiarAtencaoCronograma', rotulo: 'Limiar de atenção cronograma (meses)', tipo: 'inteiro' },
      { chave: 'limiarCriticoCronograma', rotulo: 'Limiar crítico cronograma (meses)', tipo: 'inteiro' },
    ],
  },
  rubrica: {
    titulo: 'Nova Rubrica',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'projeto', rotulo: 'Projeto', tipo: 'select', opcoes: projetos.map((p) => p.id), editavelEmEdicao: false },
      { chave: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: categoriaRubricaOpcoes, editavelEmEdicao: false },
      { chave: 'natureza', rotulo: 'Natureza', tipo: 'select', opcoes: naturezaDespesaOpcoes, editavelEmEdicao: false },
      { chave: 'dataInicio', rotulo: 'Data de início', tipo: 'data' },
      { chave: 'dataConclusao', rotulo: 'Data de conclusão', tipo: 'data' },
      { chave: 'valorPrevisto', rotulo: 'Valor previsto', tipo: 'float' },
      { chave: 'gastoAnterior', rotulo: 'Gasto anterior ao sistema', tipo: 'float' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
    ],
  },
  deducao: {
    titulo: 'Nova Dedução',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'rubrica', rotulo: 'Rubrica', tipo: 'select', opcoes: rubricas.map((r) => r.nome), editavelEmEdicao: false },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusFinanceiroOpcoes, editavelEmEdicao: false },
      { chave: 'natureza', rotulo: 'Natureza', tipo: 'select', opcoes: naturezaDespesaOpcoes, editavelEmEdicao: false },
      { chave: 'competencia', rotulo: 'Competência', tipo: 'data' },
      { chave: 'numeroNotaFiscal', rotulo: 'Número da nota fiscal', tipo: 'inteiro' },
      { chave: 'valor', rotulo: 'Valor', tipo: 'float' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
    ],
  },
  meta: {
    titulo: 'Nova Meta',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'projeto', rotulo: 'Projeto', tipo: 'select', opcoes: projetos.map((p) => p.id), editavelEmEdicao: false },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, editavelEmEdicao: false },
      { chave: 'dataInicio', rotulo: 'Data de início', tipo: 'data' },
      { chave: 'dataConclusao', rotulo: 'Data de conclusão', tipo: 'data' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'limiaresPersonalizados', rotulo: 'Limiares personalizados', tipo: 'listaLimiares' },
    ],
  },
  etapa: {
    titulo: 'Nova Etapa',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'responsavel', rotulo: 'Responsável', tipo: 'texto' },
      { chave: 'meta', rotulo: 'Meta', tipo: 'select', opcoes: metas, editavelEmEdicao: false },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, editavelEmEdicao: false },
      { chave: 'dataInicioPrevista', rotulo: 'Data de início prevista', tipo: 'data' },
      { chave: 'dataConclusaoPrevista', rotulo: 'Data de conclusão prevista', tipo: 'data' },
      { chave: 'dataInicioReal', rotulo: 'Data de início real', tipo: 'data' },
      { chave: 'dataConclusaoReal', rotulo: 'Data de conclusão real', tipo: 'data' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'limiaresPersonalizados', rotulo: 'Limiares personalizados', tipo: 'listaLimiares' },
    ],
  },
  produto: {
    titulo: 'Novo Produto',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'prioridade', rotulo: 'Prioridade', tipo: 'select', opcoes: Object.keys(corPrioridade), editavelEmEdicao: false },
      { chave: 'associacaoTipo', rotulo: 'Produto do projeto ou da meta?', tipo: 'select', opcoes: ['Projeto', 'Meta'], editavelEmEdicao: false },
      {
        chave: 'projetoAssociado',
        rotulo: 'Projeto',
        tipo: 'select',
        opcoes: projetos.map((p) => p.id),
        editavelEmEdicao: false,
        mostrarSe: (d) => d.associacaoTipo === 'Projeto',
      },
      {
        chave: 'metaAssociada',
        rotulo: 'Meta',
        tipo: 'select',
        opcoes: metas,
        editavelEmEdicao: false,
        mostrarSe: (d) => d.associacaoTipo === 'Meta',
      },
      { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusProdutoOpcoes, editavelEmEdicao: false },
      { chave: 'dataInicioPrevista', rotulo: 'Data de início prevista', tipo: 'data' },
      { chave: 'dataConclusaoPrevista', rotulo: 'Data de conclusão prevista', tipo: 'data' },
      { chave: 'dataInicioReal', rotulo: 'Data de início real', tipo: 'data' },
      { chave: 'dataConclusaoReal', rotulo: 'Data de conclusão real', tipo: 'data' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
      { chave: 'limiaresPersonalizados', rotulo: 'Limiares personalizados', tipo: 'listaLimiares' },
    ],
  },
  usuario: {
    titulo: 'Novo Usuário',
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { chave: 'email', rotulo: 'E-mail', tipo: 'texto' },
      { chave: 'senha', rotulo: 'Senha', tipo: 'senha', editavelEmEdicao: false },
    ],
  },
}

const UiContext = createContext(null)

export function UiProvider({ children }) {
  const [formKey, setFormKey] = useState(null)
  const [formData, setFormData] = useState({})
  const [modoEdicao, setModoEdicao] = useState(false)
  const [toastMsg, setToastMsg] = useState(null)
  const [alertasAberto, setAlertasAberto] = useState(false)

  const openForm = (key, valoresIniciais = null) => {
    setFormKey(key)
    setFormData(valoresIniciais || {})
    setModoEdicao(!!valoresIniciais)
  }
  const closeForm = () => setFormKey(null)

  const openAlertas = () => setAlertasAberto(true)
  const closeAlertas = () => setAlertasAberto(false)

  useEffect(() => {
    const aoTeclar = (e) => {
      if (e.key === 'Escape') {
        closeForm()
        closeAlertas()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  const setCampo = (chave) => (e) => {
    const valor = e.target.value
    setFormData((dados) => ({ ...dados, [chave]: valor }))
  }

  const setCampoMultiplo = (chave) => (e) => {
    const valores = Array.from(e.target.selectedOptions).map((o) => o.value)
    setFormData((dados) => ({ ...dados, [chave]: valores }))
  }

  const adicionarLimiar = (chave) => () => {
    setFormData((dados) => ({ ...dados, [chave]: [...(dados[chave] || []), { nome: '', valor: '' }] }))
  }

  const setCampoLimiar = (chave, indice, subcampo) => (e) => {
    const valor = e.target.value
    setFormData((dados) => {
      const lista = [...(dados[chave] || [])]
      lista[indice] = { ...lista[indice], [subcampo]: valor }
      return { ...dados, [chave]: lista }
    })
  }

  const removerLimiar = (chave, indice) => () => {
    setFormData((dados) => ({ ...dados, [chave]: (dados[chave] || []).filter((_, i) => i !== indice) }))
  }

  const showToast = (msg) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 2200)
  }

  const spec = formKey ? FORM_SPECS[formKey] : null
  const tituloModal = spec ? (modoEdicao ? spec.titulo.replace(/^(Novo|Nova) /, 'Editar ') : spec.titulo) : ''
  const camposVisiveis = spec ? spec.campos.filter((c) => !c.mostrarSe || c.mostrarSe(formData)) : []

  const salvar = () => {
    // Ainda não há endpoint no backend para receber isso — por enquanto só
    // confirmamos que os dados do formulário estão sendo capturados de verdade.
    console.log(`[${tituloModal}] dados prontos para envio quando a API existir:`, formData)
    closeForm()
    showToast(`${tituloModal} — registro ${modoEdicao ? 'atualizado' : 'salvo'}`)
  }

  const fecharAoClicarFora = (fechar) => (e) => {
    if (e.target === e.currentTarget) fechar()
  }

  const refModalAlertas = useModalAcessivel(alertasAberto)
  const refModalForm = useModalAcessivel(!!spec)

  return (
    <UiContext.Provider value={{ openForm, showToast, openAlertas }}>
      {children}

      {alertasAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6"
          onClick={fecharAoClicarFora(closeAlertas)}
        >
          <div
            ref={refModalAlertas}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-peek-alertas"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="titulo-peek-alertas" className="font-serif text-lg font-semibold">
                Alertas
              </h2>
              <button
                onClick={closeAlertas}
                aria-label="Fechar"
                className="text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)]"
              >
                ✕
              </button>
            </div>
            <AlertasPeek />
          </div>
        </div>
      )}

      {spec && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6"
          onClick={fecharAoClicarFora(closeForm)}
        >
          <div
            ref={refModalForm}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-formulario"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="titulo-modal-formulario" className="text-lg font-semibold">
                {tituloModal}
              </h2>
              <button
                onClick={closeForm}
                aria-label="Fechar"
                className="text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)]"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {camposVisiveis.map((campo) => {
                const idCampo = `campo-${campo.chave}`
                const semOpcoes = (campo.tipo === 'select' || campo.tipo === 'multiSelect') && campo.opcoes.length === 0
                const desabilitado = semOpcoes || (modoEdicao && campo.editavelEmEdicao === false)
                const classeInput =
                  'w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] disabled:bg-[var(--color-app-bg)] disabled:text-[var(--color-muted-3)]'

                return (
                  <div key={campo.chave}>
                    <label htmlFor={idCampo} className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
                      {campo.rotulo}
                    </label>
                    {campo.tipo === 'texto' && (
                      <input
                        id={idCampo}
                        value={formData[campo.chave] || ''}
                        onChange={setCampo(campo.chave)}
                        disabled={desabilitado}
                        className={classeInput}
                      />
                    )}
                    {campo.tipo === 'senha' && (
                      <input
                        id={idCampo}
                        type={modoEdicao ? 'text' : 'password'}
                        value={formData[campo.chave] || ''}
                        onChange={setCampo(campo.chave)}
                        disabled={desabilitado}
                        className={classeInput}
                      />
                    )}
                    {(campo.tipo === 'float' || campo.tipo === 'inteiro') && (
                      <input
                        id={idCampo}
                        type="number"
                        step={campo.tipo === 'float' ? '0.01' : '1'}
                        value={formData[campo.chave] || ''}
                        onChange={setCampo(campo.chave)}
                        disabled={desabilitado}
                        className={classeInput}
                      />
                    )}
                    {campo.tipo === 'data' && (
                      <input
                        id={idCampo}
                        type="date"
                        value={formData[campo.chave] || ''}
                        onChange={setCampo(campo.chave)}
                        disabled={desabilitado}
                        className={classeInput}
                      />
                    )}
                    {campo.tipo === 'area' && (
                      <textarea
                        id={idCampo}
                        rows={3}
                        value={formData[campo.chave] || ''}
                        onChange={setCampo(campo.chave)}
                        disabled={desabilitado}
                        className={`${classeInput} resize-y`}
                      />
                    )}
                    {campo.tipo === 'select' && (
                      <select
                        id={idCampo}
                        value={formData[campo.chave] || ''}
                        onChange={setCampo(campo.chave)}
                        disabled={desabilitado}
                        className={`${classeInput} bg-white`}
                      >
                        <option value="">{semOpcoes ? 'Sem opções ainda' : 'Selecione…'}</option>
                        {campo.opcoes.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    )}
                    {campo.tipo === 'multiSelect' && (
                      <select
                        id={idCampo}
                        multiple
                        value={formData[campo.chave] || []}
                        onChange={setCampoMultiplo(campo.chave)}
                        disabled={desabilitado}
                        size={3}
                        className={`${classeInput} bg-white`}
                      >
                        {semOpcoes && <option disabled>Sem opções ainda</option>}
                        {campo.opcoes.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    )}
                    {campo.tipo === 'listaLimiares' && (
                      <div className="flex flex-col gap-2">
                        {(formData[campo.chave] || []).map((limiar, indice) => (
                          <div key={indice} className="flex items-center gap-2">
                            <input
                              value={limiar.nome}
                              onChange={setCampoLimiar(campo.chave, indice, 'nome')}
                              disabled={desabilitado}
                              placeholder="Nome do limiar"
                              aria-label="Nome do limiar personalizado"
                              className={classeInput}
                            />
                            <input
                              type="number"
                              value={limiar.valor}
                              onChange={setCampoLimiar(campo.chave, indice, 'valor')}
                              disabled={desabilitado}
                              placeholder="Valor"
                              aria-label="Valor do limiar personalizado"
                              className={`${classeInput} w-28`}
                            />
                            <button
                              type="button"
                              onClick={removerLimiar(campo.chave, indice)}
                              disabled={desabilitado}
                              aria-label="Remover limiar personalizado"
                              className="shrink-0 text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)] disabled:opacity-40"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={adicionarLimiar(campo.chave)}
                          disabled={desabilitado}
                          className="self-start rounded-md border border-dashed border-[var(--color-border)] px-3 py-1.5 text-sm text-[var(--color-accent)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
                        >
                          + Adicionar limiar personalizado
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={closeForm}
                className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)]"
              >
                Cancelar
              </button>
              <button
                onClick={salvar}
                className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-sm font-medium text-white"
        >
          {toastMsg}
        </div>
      )}
    </UiContext.Provider>
  )
}

export function useUi() {
  return useContext(UiContext)
}
