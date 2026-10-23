import { useState } from 'react'
import { usePreferencias } from '../context/usePreferencias'
import { useUi } from '../context/useUi'
import { LIMITE_EMAIL, LIMITE_NOME, validarResponsavel } from '../data/responsaveis'
import { CLASSE_INPUT } from '../components/formulario/campos/estilos'
import { DialogoConfirmacao } from '../components/Dialogos'
import Icon from '../components/Icon'

const CARTAO = 'mb-5 rounded-xl border border-border bg-white p-5'
const BOTAO_PRIMARIO = 'rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50'
const BOTAO_SECUNDARIO = 'rounded-md border border-border px-3 py-2 text-sm hover:bg-app-bg'

// Campos de nome e e-mail de uma linha (nova ou em edição), com os erros sob cada um.
function CamposDaPessoa({ rotuloNome, rotuloEmail, valor, erros, aoMudar, aoEnviar }) {
  const tecla = (e) => e.key === 'Enter' && aoEnviar()
  return (
    <>
      <div className="min-w-0 flex-1">
        <input
          type="text"
          value={valor.nome}
          maxLength={LIMITE_NOME}
          placeholder="Nome"
          aria-label={rotuloNome}
          aria-invalid={!!erros.nome}
          onChange={(e) => aoMudar({ ...valor, nome: e.target.value })}
          onKeyDown={tecla}
          className={CLASSE_INPUT}
        />
        {erros.nome && (
          <p role="alert" className="mt-1 text-xs text-critical">
            {erros.nome}
          </p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <input
          type="email"
          value={valor.email}
          maxLength={LIMITE_EMAIL}
          placeholder="E-mail (opcional)"
          aria-label={rotuloEmail}
          aria-invalid={!!erros.email}
          autoComplete="off"
          onChange={(e) => aoMudar({ ...valor, email: e.target.value })}
          onKeyDown={tecla}
          className={CLASSE_INPUT}
        />
        {erros.email && (
          <p role="alert" className="mt-1 text-xs text-critical">
            {erros.email}
          </p>
        )}
      </div>
    </>
  )
}

function NovoResponsavel() {
  const { responsaveis, adicionarResponsavel } = usePreferencias()
  const ui = useUi()
  const [valor, setValor] = useState({ nome: '', email: '' })
  const [erros, setErros] = useState({})

  const adicionar = () => {
    const encontrados = validarResponsavel(valor, responsaveis)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) return
    adicionarResponsavel(valor)
    setValor({ nome: '', email: '' })
    ui.showToast('Responsável adicionado')
  }

  return (
    <div role="group" aria-label="Novo responsável" className="mb-4 flex flex-wrap items-start gap-2">
      <CamposDaPessoa
        rotuloNome="Nome do novo responsável"
        rotuloEmail="E-mail do novo responsável"
        valor={valor}
        erros={erros}
        aoMudar={(v) => {
          setValor(v)
          setErros({})
        }}
        aoEnviar={adicionar}
      />
      <button type="button" onClick={adicionar} className={BOTAO_PRIMARIO}>
        Adicionar
      </button>
    </div>
  )
}

function LinhaResponsavel({ pessoa, aoRemover }) {
  const { responsaveis, atualizarResponsavel } = usePreferencias()
  const ui = useUi()
  const [rascunho, setRascunho] = useState(null) // null = só lendo
  const [erros, setErros] = useState({})

  const salvar = () => {
    const encontrados = validarResponsavel(rascunho, responsaveis, pessoa.id)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) return
    atualizarResponsavel(pessoa.id, rascunho)
    setRascunho(null)
    ui.showToast('Responsável atualizado')
  }

  if (rascunho) {
    return (
      <tr className="border-b border-border-faint">
        <td colSpan={2} className="px-3.5 py-2.5">
          <div className="flex flex-wrap items-start gap-2">
            <CamposDaPessoa
              rotuloNome={`Nome de ${pessoa.nome}`}
              rotuloEmail={`E-mail de ${pessoa.nome}`}
              valor={rascunho}
              erros={erros}
              aoMudar={(v) => {
                setRascunho(v)
                setErros({})
              }}
              aoEnviar={salvar}
            />
          </div>
        </td>
        <td className="px-3.5 py-2.5">
          <div className="flex justify-end gap-2">
            <button type="button" onClick={salvar} aria-label={`Salvar ${pessoa.nome}`} className={BOTAO_PRIMARIO}>
              Salvar
            </button>
            <button
              type="button"
              onClick={() => setRascunho(null)}
              aria-label={`Cancelar edição de ${pessoa.nome}`}
              className={BOTAO_SECUNDARIO}
            >
              Cancelar
            </button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-b border-border-faint">
      <th scope="row" className="truncate px-3.5 py-2.5 font-normal">
        {pessoa.nome}
      </th>
      <td className="truncate px-3.5 py-2.5 text-muted-2">{pessoa.email || '—'}</td>
      <td className="px-3.5 py-2.5">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setRascunho({ nome: pessoa.nome, email: pessoa.email })}
            title="Editar"
            aria-label={`Editar ${pessoa.nome}`}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-accent hover:bg-accent-soft"
          >
            <Icon name="editar" size={16} />
          </button>
          <button
            type="button"
            onClick={() => aoRemover(pessoa)}
            title="Remover"
            aria-label={`Remover ${pessoa.nome}`}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-critical hover:bg-red-50"
          >
            ✕
          </button>
        </div>
      </td>
    </tr>
  )
}

function TabelaResponsaveis() {
  const { responsaveis, removerResponsavel } = usePreferencias()
  const ui = useUi()
  const [aRemover, setARemover] = useState(null)

  const confirmarRemocao = () => {
    removerResponsavel(aRemover.id)
    setARemover(null)
    ui.showToast('Responsável removido')
  }

  return (
    <section aria-labelledby="titulo-responsaveis" className={CARTAO}>
      <h3 id="titulo-responsaveis" className="mb-1 text-lg font-semibold">
        Pessoas cadastradas
      </h3>
      <p className="mb-4 text-sm text-muted-3">
        Pessoas que podem ser escolhidas como coordenador de um projeto ou responsável por uma etapa. Mudar ou remover uma pessoa aqui não
        altera projetos e etapas em que ela já foi escolhida.
      </p>

      <NovoResponsavel />

      {responsaveis.length === 0 ? (
        <p className="text-sm text-muted-4">Nenhum responsável cadastrado ainda.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Responsáveis cadastrados</caption>
            <colgroup>
              <col className="w-[35%]" />
              <col />
              <col className="w-40" />
            </colgroup>
            <thead>
              <tr className="border-b border-border bg-app-bg font-semibold">
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  Nome
                </th>
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  E-mail
                </th>
                <th scope="col" className="px-3.5 py-3">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {responsaveis.map((p) => (
                <LinhaResponsavel key={p.id} pessoa={p} aoRemover={setARemover} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aRemover && (
        <DialogoConfirmacao
          titulo="Remover responsável?"
          mensagem={`${aRemover.nome} deixa de aparecer nas listas de escolha. Projetos e etapas que já usam essa pessoa não mudam.`}
          rotuloConfirmar="Remover"
          perigo
          aoConfirmar={confirmarRemocao}
          aoCancelar={() => setARemover(null)}
        />
      )}
    </section>
  )
}

export default function Responsaveis() {
  return (
    <div className="mx-auto max-w-[1100px]">
      <h2 className="mb-4 font-serif text-[26px] font-semibold">Responsáveis</h2>
      <TabelaResponsaveis />
    </div>
  )
}
