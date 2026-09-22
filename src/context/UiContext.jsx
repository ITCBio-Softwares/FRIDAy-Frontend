import { createContext, useContext, useState } from 'react'
import { financiadores, projetos, rubricas, cronogramaProjeto } from '../data/dados'

const metas = cronogramaProjeto.filter((n) => n.tipo === 'meta').map((n) => n.rotulo)
const etapas = cronogramaProjeto.filter((n) => n.tipo === 'etapa').map((n) => n.rotulo)

const FORM_SPECS = {
  financiador: {
    titulo: 'Novo Financiador',
    campos: [
      { rotulo: 'Nome do financiador', tipo: 'texto' },
      { rotulo: 'Sigla', tipo: 'texto' },
      { rotulo: 'Site', tipo: 'texto' },
      { rotulo: 'Descrição', tipo: 'area' },
    ],
  },
  projeto: {
    titulo: 'Novo Projeto',
    campos: [
      { rotulo: 'Nome do projeto', tipo: 'texto' },
      { rotulo: 'Financiador', tipo: 'select', opcoes: financiadores.map((f) => f.nome) },
      { rotulo: 'Escopo', tipo: 'select', opcoes: ['UFPE', 'INTERNO ITCBIO'] },
      { rotulo: 'Responsável', tipo: 'texto' },
      { rotulo: 'Data de início', tipo: 'data' },
      { rotulo: 'Data de entrega', tipo: 'data' },
      { rotulo: 'Valor orçado', tipo: 'texto' },
      { rotulo: 'Descrição', tipo: 'area' },
    ],
  },
  rubrica: {
    titulo: 'Nova Rubrica',
    campos: [
      { rotulo: 'Projeto associado', tipo: 'select', opcoes: projetos.map((p) => p.id) },
      { rotulo: 'Nome da rubrica', tipo: 'texto' },
      { rotulo: 'Valor previsto', tipo: 'texto' },
      { rotulo: 'Observação', tipo: 'area' },
    ],
  },
  deducao: {
    titulo: 'Nova Dedução',
    campos: [
      { rotulo: 'Rubrica associada', tipo: 'select', opcoes: rubricas.map((r) => r.nome) },
      { rotulo: 'Competência (AAAA-MM)', tipo: 'texto' },
      { rotulo: 'Valor', tipo: 'texto' },
      { rotulo: 'Observação', tipo: 'area' },
    ],
  },
  meta: {
    titulo: 'Nova Meta',
    campos: [
      { rotulo: 'Projeto associado', tipo: 'select', opcoes: projetos.map((p) => p.id) },
      { rotulo: 'Nome da meta', tipo: 'texto' },
      { rotulo: 'Objetivo', tipo: 'area' },
    ],
  },
  etapa: {
    titulo: 'Nova Etapa',
    campos: [
      { rotulo: 'Meta associada', tipo: 'select', opcoes: metas },
      { rotulo: 'Nome da etapa', tipo: 'texto' },
      { rotulo: 'Responsável', tipo: 'texto' },
      { rotulo: 'Data de início prevista', tipo: 'data' },
      { rotulo: 'Data de entrega prevista', tipo: 'data' },
    ],
  },
  produto: {
    titulo: 'Novo Produto',
    campos: [
      { rotulo: 'Meta associada', tipo: 'select', opcoes: metas },
      { rotulo: 'Etapa associada (opcional)', tipo: 'select', opcoes: etapas },
      { rotulo: 'Nome do produto', tipo: 'texto' },
      { rotulo: 'Data de entrega prevista', tipo: 'data' },
    ],
  },
  usuario: {
    titulo: 'Novo Usuário',
    campos: [
      { rotulo: 'Nome do usuário', tipo: 'texto' },
      { rotulo: 'E-mail', tipo: 'texto' },
      { rotulo: 'Senha', tipo: 'texto' },
    ],
  },
}

const UiContext = createContext(null)

export function UiProvider({ children }) {
  const [formKey, setFormKey] = useState(null)
  const [toastMsg, setToastMsg] = useState(null)

  const openForm = (key) => setFormKey(key)
  const closeForm = () => setFormKey(null)

  const showToast = (msg) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 2200)
  }

  const salvar = () => {
    const titulo = formKey ? FORM_SPECS[formKey]?.titulo : ''
    closeForm()
    showToast(`${titulo} — registro salvo`)
  }

  const spec = formKey ? FORM_SPECS[formKey] : null

  return (
    <UiContext.Provider value={{ openForm, showToast }}>
      {children}

      {spec && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{spec.titulo}</h2>
              <button onClick={closeForm} className="text-lg text-[var(--color-muted-3)] hover:text-[var(--color-ink)]">
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {spec.campos.map((campo) => (
                <div key={campo.rotulo}>
                  <label className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
                    {campo.rotulo}
                  </label>
                  {campo.tipo === 'texto' && (
                    <input className="w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]" />
                  )}
                  {campo.tipo === 'data' && (
                    <input
                      type="date"
                      className="rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                    />
                  )}
                  {campo.tipo === 'area' && (
                    <textarea
                      rows={3}
                      className="w-full resize-y rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                    />
                  )}
                  {campo.tipo === 'select' && (
                    <select className="w-full rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]">
                      <option value="">Selecione…</option>
                      {campo.opcoes.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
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
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-sm font-medium text-white">
          {toastMsg}
        </div>
      )}
    </UiContext.Provider>
  )
}

export function useUi() {
  return useContext(UiContext)
}
