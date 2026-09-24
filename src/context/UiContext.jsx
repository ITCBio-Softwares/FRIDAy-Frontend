import { createContext, useContext, useEffect, useState } from 'react'
import { financiadores, projetos, rubricas, cronogramaProjeto } from '../data/dados'
import AlertasPeek from '../components/AlertasPeek'
import { useModalAcessivel } from '../hooks/useModalAcessivel'

const metas = cronogramaProjeto.filter((n) => n.tipo === 'meta').map((n) => n.rotulo)
const etapas = cronogramaProjeto.filter((n) => n.tipo === 'etapa').map((n) => n.rotulo)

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
      { chave: 'nome', rotulo: 'Nome do projeto', tipo: 'texto' },
      { chave: 'financiador', rotulo: 'Financiador', tipo: 'select', opcoes: financiadores.map((f) => f.nome) },
      { chave: 'escopo', rotulo: 'Escopo', tipo: 'select', opcoes: ['UFPE', 'INTERNO ITCBIO'] },
      { chave: 'responsavel', rotulo: 'Responsável', tipo: 'texto' },
      { chave: 'dataInicio', rotulo: 'Data de início', tipo: 'data' },
      { chave: 'dataEntrega', rotulo: 'Data de entrega', tipo: 'data' },
      { chave: 'valorOrcado', rotulo: 'Valor orçado', tipo: 'texto' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
    ],
  },
  rubrica: {
    titulo: 'Nova Rubrica',
    campos: [
      { chave: 'projeto', rotulo: 'Projeto associado', tipo: 'select', opcoes: projetos.map((p) => p.id) },
      { chave: 'nome', rotulo: 'Nome da rubrica', tipo: 'texto' },
      { chave: 'valorPrevisto', rotulo: 'Valor previsto', tipo: 'texto' },
      { chave: 'observacao', rotulo: 'Observação', tipo: 'area' },
    ],
  },
  deducao: {
    titulo: 'Nova Dedução',
    campos: [
      { chave: 'rubrica', rotulo: 'Rubrica associada', tipo: 'select', opcoes: rubricas.map((r) => r.nome) },
      { chave: 'competencia', rotulo: 'Competência (AAAA-MM)', tipo: 'texto' },
      { chave: 'valor', rotulo: 'Valor', tipo: 'texto' },
      { chave: 'observacao', rotulo: 'Observação', tipo: 'area' },
    ],
  },
  meta: {
    titulo: 'Nova Meta',
    campos: [
      { chave: 'projeto', rotulo: 'Projeto associado', tipo: 'select', opcoes: projetos.map((p) => p.id) },
      { chave: 'nome', rotulo: 'Nome da meta', tipo: 'texto' },
      { chave: 'objetivo', rotulo: 'Objetivo', tipo: 'area' },
    ],
  },
  etapa: {
    titulo: 'Nova Etapa',
    campos: [
      { chave: 'meta', rotulo: 'Meta associada', tipo: 'select', opcoes: metas },
      { chave: 'nome', rotulo: 'Nome da etapa', tipo: 'texto' },
      { chave: 'responsavel', rotulo: 'Responsável', tipo: 'texto' },
      { chave: 'dataInicioPrevista', rotulo: 'Data de início prevista', tipo: 'data' },
      { chave: 'dataEntregaPrevista', rotulo: 'Data de entrega prevista', tipo: 'data' },
    ],
  },
  produto: {
    titulo: 'Novo Produto',
    campos: [
      { chave: 'meta', rotulo: 'Meta associada', tipo: 'select', opcoes: metas },
      { chave: 'etapa', rotulo: 'Etapa associada (opcional)', tipo: 'select', opcoes: etapas },
      { chave: 'nome', rotulo: 'Nome do produto', tipo: 'texto' },
      { chave: 'dataEntregaPrevista', rotulo: 'Data de entrega prevista', tipo: 'data' },
    ],
  },
  usuario: {
    titulo: 'Novo Usuário',
    campos: [
      { chave: 'nome', rotulo: 'Nome do usuário', tipo: 'texto' },
      { chave: 'email', rotulo: 'E-mail', tipo: 'texto' },
      { chave: 'senha', rotulo: 'Senha', tipo: 'texto' },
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

  const showToast = (msg) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 2200)
  }

  const spec = formKey ? FORM_SPECS[formKey] : null
  const tituloModal = spec ? (modoEdicao ? spec.titulo.replace(/^(Novo|Nova) /, 'Editar ') : spec.titulo) : ''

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
              {spec.campos.map((campo) => {
                const idCampo = `campo-${campo.chave}`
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
                      className="w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                    />
                  )}
                  {campo.tipo === 'data' && (
                    <input
                      id={idCampo}
                      type="date"
                      value={formData[campo.chave] || ''}
                      onChange={setCampo(campo.chave)}
                      className="rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                    />
                  )}
                  {campo.tipo === 'area' && (
                    <textarea
                      id={idCampo}
                      rows={3}
                      value={formData[campo.chave] || ''}
                      onChange={setCampo(campo.chave)}
                      className="w-full resize-y rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                    />
                  )}
                  {campo.tipo === 'select' && (
                    <select
                      id={idCampo}
                      value={formData[campo.chave] || ''}
                      onChange={setCampo(campo.chave)}
                      className="w-full rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                    >
                      <option value="">Selecione…</option>
                      {campo.opcoes.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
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
