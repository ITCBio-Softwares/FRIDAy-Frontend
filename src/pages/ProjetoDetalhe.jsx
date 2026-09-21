import { useState } from 'react'
import { useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'

const tabs = ['Dados / Vigência', 'Orçamento / Rubricas', 'Deduções', 'Cronograma']

export default function ProjetoDetalhe() {
  const { id } = useParams()
  const [activeTab, setActiveTab] = useState(tabs[0])

  return (
    <div>
      <PageHeader
        title={`Projeto #${id}`}
        description="Visão 360° do projeto: dados gerais, orçamento, deduções e cronograma."
      />

      <div className="mb-4 flex gap-1 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-navy text-navy'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-400">
          Conteúdo da aba "{activeTab}" será carregado da API.
        </p>
      </div>
    </div>
  )
}
