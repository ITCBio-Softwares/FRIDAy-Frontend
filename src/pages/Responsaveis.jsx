import { useState } from 'react'
import { useExcluirRegistro, useResponsaveis, useResponsaveisInativos, useSalvarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { LIMITE_EMAIL, LIMITE_NOME, validarResponsavel } from '../data/responsaveis'
import { CLASSE_INPUT } from '../components/formulario/campos/estilos'
import { DialogoAviso, DialogoConfirmacao } from '../components/Dialogos'
import { Carregando, ErroCarga } from '../components/Estados'
import Icon from '../components/Icon'

const CARTAO = 'mb-5 rounded-xl border border-border bg-white p-5'
const BOTAO_PRIMARIO = 'rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50'
const BOTAO_SECUNDARIO = 'rounded-md border border-border px-3 py-2 text-sm hover:bg-app-bg disabled:opacity-50'

// O Backend responde 422 por campo (`erro.campos`) e 400 com a mensagem no `detail` (e-mail ou nome repetido).
function errosDoBackend(erro) {
  if (erro.campos && Object.keys(erro.campos).length > 0) return erro.campos
  return { geral: erro.message || 'Não foi possível salvar.' }
}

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

function NovoResponsavel({ todos }) {
  const salvar = useSalvarRegistro()
  const ui = useUi()
  const [valor, setValor] = useState({ nome: '', email: '' })
  const [erros, setErros] = useState({})

  const adicionar = async () => {
    const encontrados = validarResponsavel(valor, todos)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) return
    try {
      await salvar.mutateAsync({ recurso: 'responsaveis', dados: { nome: valor.nome.trim(), email: valor.email.trim() || null } })
      setValor({ nome: '', email: '' })
      ui.showToast('Responsável adicionado')
    } catch (e) {
      setErros(errosDoBackend(e))
    }
  }

  return (
    <div role="group" aria-label="Novo responsável" className="mb-4">
      <div className="flex flex-wrap items-start gap-2">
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
        <button type="button" onClick={adicionar} disabled={salvar.isPending} className={BOTAO_PRIMARIO}>
          Adicionar
        </button>
      </div>
      {erros.geral && (
        <p role="alert" className="mt-1 text-xs text-critical">
          {erros.geral}
        </p>
      )}
    </div>
  )
}

function LinhaResponsavel({ pessoa, todos, aoRemover }) {
  const salvar = useSalvarRegistro()
  const ui = useUi()
  const [rascunho, setRascunho] = useState(null) // null = só lendo
  const [erros, setErros] = useState({})
  const inativo = pessoa.ativo === false

  const gravar = async () => {
    const encontrados = validarResponsavel(rascunho, todos, pessoa.id)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) return
    try {
      await salvar.mutateAsync({
        recurso: 'responsaveis',
        id: pessoa.id,
        dados: { nome: rascunho.nome.trim(), email: rascunho.email.trim() || null },
      })
      setRascunho(null)
      ui.showToast('Responsável atualizado')
    } catch (e) {
      setErros(errosDoBackend(e))
    }
  }

  const alternarAtivo = async () => {
    try {
      await salvar.mutateAsync({ recurso: 'responsaveis', id: pessoa.id, dados: { ativo: inativo } })
      ui.showToast(inativo ? 'Responsável reativado' : 'Responsável inativado')
    } catch (e) {
      ui.showToast(errosDoBackend(e).geral ?? 'Não foi possível alterar a situação.')
    }
  }

  if (rascunho) {
    return (
      <tr className="border-b border-border-faint">
        <td colSpan={3} className="px-3.5 py-2.5">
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
              aoEnviar={gravar}
            />
            <button
              type="button"
              onClick={gravar}
              disabled={salvar.isPending}
              aria-label={`Salvar ${pessoa.nome}`}
              className={BOTAO_PRIMARIO}
            >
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
          {erros.geral && (
            <p role="alert" className="mt-1 text-xs text-critical">
              {erros.geral}
            </p>
          )}
        </td>
      </tr>
    )
  }

  return (
    <tr className={`border-b border-border-faint ${inativo ? 'opacity-70' : ''}`}>
      <th scope="row" className="truncate px-3.5 py-2.5 font-normal">
        {pessoa.nome}
        {inativo && <span className="ml-2 rounded-full bg-app-bg px-2 py-0.5 text-xs font-semibold">Inativo</span>}
      </th>
      <td className="truncate px-3.5 py-2.5 text-muted-2">{pessoa.email || '—'}</td>
      <td className="px-3.5 py-2.5">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setRascunho({ nome: pessoa.nome, email: pessoa.email ?? '' })}
            title="Editar"
            aria-label={`Editar ${pessoa.nome}`}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-accent hover:bg-accent-soft"
          >
            <Icon name="editar" size={16} />
          </button>
          <button
            type="button"
            onClick={alternarAtivo}
            disabled={salvar.isPending}
            className="rounded-md border border-border px-2 text-xs hover:bg-app-bg disabled:opacity-50"
            aria-label={`${inativo ? 'Reativar' : 'Inativar'} ${pessoa.nome}`}
          >
            {inativo ? 'Reativar' : 'Inativar'}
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
  const [mostrarInativos, setMostrarInativos] = useState(false)
  const ativos = useResponsaveis()
  const inativos = useResponsaveisInativos({ enabled: mostrarInativos })
  const excluir = useExcluirRegistro()
  const ui = useUi()
  const [aRemover, setARemover] = useState(null)
  const [recusa, setRecusa] = useState('')

  const lista = [...(ativos.data ?? []), ...(mostrarInativos ? (inativos.data ?? []) : [])].sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR')
  )

  const confirmarRemocao = async () => {
    const pessoa = aRemover
    setARemover(null)
    try {
      await excluir.mutateAsync({ recurso: 'responsaveis', id: pessoa.id })
      ui.showToast('Responsável removido')
    } catch (e) {
      setRecusa(e.message || 'O Backend recusou a remoção.')
    }
  }

  return (
    <section aria-labelledby="titulo-responsaveis" className={CARTAO}>
      <h3 id="titulo-responsaveis" className="mb-1 text-lg font-semibold">
        Pessoas cadastradas
      </h3>
      <p className="mb-4 text-sm text-muted-3">
        Pessoas que podem ser escolhidas como coordenador de um projeto ou responsável por uma etapa. Renomear alguém atualiza o nome de
        coordenador dos projetos dele; remover desfaz as ligações com projetos e etapas.
      </p>

      <NovoResponsavel todos={lista} />

      <label className="mb-3 flex items-center gap-2 text-sm text-muted-1">
        <input
          type="checkbox"
          checked={mostrarInativos}
          onChange={(e) => setMostrarInativos(e.target.checked)}
          className="h-4 w-4 accent-accent"
        />
        Mostrar inativos
      </label>

      {ativos.isPending ? (
        <Carregando texto="Carregando responsáveis…" forma="lista" />
      ) : ativos.isError ? (
        <ErroCarga erro={ativos.error} aoTentarNovamente={ativos.refetch} />
      ) : mostrarInativos && inativos.isError ? (
        <ErroCarga erro={inativos.error} aoTentarNovamente={inativos.refetch} />
      ) : lista.length === 0 ? (
        <p className="text-sm text-muted-4">Nenhum responsável cadastrado ainda.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Responsáveis cadastrados</caption>
            <colgroup>
              <col className="w-[35%]" />
              <col />
              <col className="w-64" />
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
              {lista.map((p) => (
                <LinhaResponsavel key={p.id} pessoa={p} todos={lista} aoRemover={setARemover} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aRemover && (
        <DialogoConfirmacao
          titulo="Remover responsável?"
          mensagem={`${aRemover.nome} sai do cadastro. As ligações com etapas e com projetos (coordenação) se desfazem. Para só tirar a pessoa das listas de escolha, use Inativar.`}
          rotuloConfirmar="Remover"
          perigo
          aoConfirmar={confirmarRemocao}
          aoCancelar={() => setARemover(null)}
        />
      )}
      {recusa && <DialogoAviso titulo="Não foi possível remover" mensagem={recusa} aoFechar={() => setRecusa('')} />}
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
