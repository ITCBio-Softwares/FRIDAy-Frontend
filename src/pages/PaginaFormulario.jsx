import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { useExcluirRegistro, useRegistro, useSalvarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { FORM_SPECS, listasNecessarias, resolverOpcoes, valorPadrao } from '../forms/formSpecs'
import { prefillDaUrl } from '../forms/rotas'
import { campoEditavel, campoVisivel, montarPayload, validarFormulario } from '../forms/validacao'
import CampoFormulario from '../components/CampoFormulario'
import DialogoConfirmacao from '../components/DialogoConfirmacao'
import DialogoAviso from '../components/DialogoAviso'
import { Carregando, ErroCarga } from '../components/Estados'

// Mesmas chaves de src/hooks/useDados.js: os selects compartilham o cache das telas.
const LISTAS = {
  financiadores: servicos.financiadores.listar,
  projetos: servicos.projetos.listar,
  rubricas: servicos.rubricas.listar,
  metas: servicos.metas.listar,
  etapas: servicos.etapas.listar,
  produtos: servicos.produtos.listar,
}

const NOME_DA_LISTA = {
  '/financiadores': 'Financiadores',
  '/projetos': 'Projetos',
  '/usuarios': 'Usuários',
  '/cronograma': 'Cronograma',
  '/dashboard': 'Dashboard',
}

const nomeDoRegistro = (spec) => spec.titulo.replace(/^(Novo|Nova) /, '')

function Formulario({ spec, id, inicial, listas, falhaAoCarregar }) {
  const emEdicao = id != null
  const navigate = useNavigate()
  const location = useLocation()
  const ui = useUi()
  const salvar = useSalvarRegistro()
  const excluir = useExcluirRegistro()

  const [dados, setDados] = useState(inicial)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [dialogo, setDialogo] = useState(null) // 'excluir' | 'descartar' | 'salvar' | 'recusada'
  const saindo = useRef(false)

  const titulo = emEdicao ? spec.titulo.replace(/^(Novo|Nova) /, 'Editar ') : spec.titulo
  const sujo = JSON.stringify(dados) !== JSON.stringify(inicial)
  const enviando = salvar.isPending
  const podeExcluir = emEdicao && spec.excluir !== false

  // Avisa ao fechar/recarregar a aba com alterações não salvas.
  useEffect(() => {
    if (!sujo) return
    const aviso = (e) => {
      if (saindo.current) return
      e.preventDefault()
    }
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [sujo])

  // Mesmo aviso, mas pra navegação dentro do app (barra lateral, botão voltar do navegador...):
  // o Cancelar e o "salvar com sucesso" já marcam `saindo` antes de navegar, então não disparam aqui de novo.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => sujo && !saindo.current && currentLocation.pathname !== nextLocation.pathname
  )

  const ir = (caminho) => {
    saindo.current = true
    navigate(caminho, { replace: true })
  }
  // Volta para a tela que abriu o formulário; sem ela (link direto), para a tela da entidade.
  const destinoAoSalvar = (resposta) =>
    location.state?.voltar ?? spec.voltarPara?.(dados, emEdicao ? id : resposta?.id) ?? spec.lista

  const cancelar = () => {
    if (enviando) return
    if (sujo) setDialogo('descartar')
    else ir(location.state?.voltar ?? spec.voltarPara?.(dados, id) ?? spec.lista)
  }

  const alterar = (chave) => (valor) => {
    setDados((d) => ({ ...d, [chave]: valor }))
    setErros((e) => (e[chave] ? { ...e, [chave]: undefined } : e))
  }

  const focarPrimeiroErro = (comErro) => {
    const chave = spec.campos.find((c) => comErro[c.chave])?.chave
    if (chave) document.getElementById(`campo-${chave}`)?.focus()
  }

  // Valida e, se estiver tudo certo, pede confirmação antes de gravar de verdade (ver confirmarSalvar).
  const enviar = (e) => {
    e.preventDefault()
    if (enviando) return
    setErroGeral('')

    const invalidos = validarFormulario(spec, dados, emEdicao, listas)
    if (Object.keys(invalidos).length > 0) {
      setErros(invalidos)
      focarPrimeiroErro(invalidos)
      return
    }

    setDialogo('salvar')
  }

  const confirmarSalvar = () => {
    salvar.mutate(
      { recurso: spec.recurso, id, dados: montarPayload(spec, dados, emEdicao, listas) },
      {
        onSuccess: (resposta) => {
          setDialogo(null)
          ui.showToast(`${nomeDoRegistro(spec)} — registro ${emEdicao ? 'atualizado' : 'salvo'}`)
          ir(destinoAoSalvar(resposta))
        },
        onError: (erro) => {
          setDialogo(null)
          setErros(erro.campos ?? {})
          setErroGeral(erro.message)
          if (erro.campos) setTimeout(() => focarPrimeiroErro(erro.campos), 0)
        },
      }
    )
  }

  const confirmarExclusao = () => {
    excluir.mutate(
      { recurso: spec.recurso, id },
      {
        onSuccess: () => {
          ui.showToast(`${nomeDoRegistro(spec)} excluído`)
          // A tela de origem pode ser a do próprio registro apagado: volta para o "pai" ou para a lista.
          ir(spec.voltarPara?.(dados) ?? spec.lista)
        },
        // O servidor recusou (ex.: financiador com projetos): o motivo aparece num alerta, não no diálogo de confirmação.
        onError: () => setDialogo('recusada'),
      }
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <nav aria-label="Você está em" className="mb-3 text-sm text-[var(--color-muted-3)]">
        <Link to={spec.lista} className="text-[var(--color-accent)] hover:underline">
          {NOME_DA_LISTA[spec.lista] ?? 'Voltar'}
        </Link>
        <span aria-hidden="true"> › </span>
        <span>{titulo}</span>
      </nav>
      <h2 id="titulo-formulario" className="font-serif text-2xl font-semibold">{titulo}</h2>
      {spec.ajuda && <p className="mb-5 mt-1 text-sm text-[var(--color-muted-2)]">{spec.ajuda}</p>}

      <form
        noValidate
        onSubmit={enviar}
        aria-labelledby="titulo-formulario"
        className="rounded-xl border border-[var(--color-border)] bg-white p-6"
      >
        {(erroGeral || falhaAoCarregar) && (
          <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
            {erroGeral || 'Não foi possível carregar algumas listas de opções. Recarregue a página.'}
          </p>
        )}

        <div className="flex flex-col gap-4">
          {spec.campos
            .filter((campo) => campoVisivel(campo, dados, emEdicao, listas))
            .map((campo) => {
              let opcoes = { lista: [] }
              let semOpcoes = false
              if (campo.tipo === 'select' || campo.tipo === 'multiSelect' || campo.tipo === 'corLimiar') {
                const { opcoes: lista, carregando } = resolverOpcoes(campo, listas, dados)
                semOpcoes = lista.length === 0
                opcoes = {
                  lista,
                  mensagemVazia: carregando ? 'Carregando…' : semOpcoes ? 'Sem opções cadastradas' : undefined,
                }
              } else if (campo.tipo === 'elementoRelacionado') {
                // Combina mais de uma lista da API (ex.: metas + produtos sem meta/etapa) num só select,
                // agrupado por tipo — cada opção carrega o tipo no valor (ver marcarElemento em formSpecs.js).
                const grupos = campo
                  .fontes(dados, listas)
                  .map((g) => ({
                    rotulo: g.rotulo,
                    opcoes: g.itens.map((item) => ({ valor: `${g.tipo}:${item.id}`, rotulo: item.titulo ?? item.nome ?? item.rotulo ?? item.id })),
                  }))
                  .filter((g) => g.opcoes.length > 0)
                semOpcoes = grupos.length === 0
                opcoes = { grupos, mensagemVazia: semOpcoes ? 'Nenhuma opção disponível' : undefined }
              }
              return (
                <CampoFormulario
                  key={campo.chave}
                  campo={campo}
                  valor={dados[campo.chave]}
                  erro={erros[campo.chave]}
                  desabilitado={semOpcoes || !campoEditavel(campo, emEdicao)}
                  opcoes={opcoes}
                  aoMudar={alterar(campo.chave)}
                />
              )
            })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            {podeExcluir && (
              <button
                type="button"
                onClick={() => setDialogo('excluir')}
                disabled={enviando}
                className="rounded-md border border-[var(--color-critical)] px-4 py-2 text-sm font-medium text-[var(--color-critical)] hover:bg-red-50 disabled:opacity-50"
              >
                Excluir
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={cancelar}
              disabled={enviando}
              className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)] disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
            >
              {enviando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      </form>

      {dialogo === 'descartar' && (
        <DialogoConfirmacao
          titulo="Descartar alterações?"
          mensagem="O que você preencheu neste formulário será perdido."
          rotuloConfirmar="Descartar"
          rotuloCancelar="Continuar editando"
          perigo
          aoConfirmar={() => ir(location.state?.voltar ?? spec.voltarPara?.(dados, id) ?? spec.lista)}
          aoCancelar={() => setDialogo(null)}
        />
      )}
      {/* Mesmo aviso de "descartar", mas disparado por sair pela barra lateral, pelo voltar do navegador etc. */}
      {dialogo === null && blocker.state === 'blocked' && (
        <DialogoConfirmacao
          titulo="Descartar alterações?"
          mensagem="O que você preencheu neste formulário será perdido."
          rotuloConfirmar="Descartar"
          rotuloCancelar="Continuar editando"
          perigo
          aoConfirmar={() => blocker.proceed()}
          aoCancelar={() => blocker.reset()}
        />
      )}
      {dialogo === 'salvar' && (
        <DialogoConfirmacao
          titulo={`Salvar ${nomeDoRegistro(spec).toLowerCase()}?`}
          mensagem={emEdicao ? 'As alterações serão gravadas no sistema.' : 'O registro será criado no sistema.'}
          rotuloConfirmar="Salvar"
          rotuloCancelar="Continuar editando"
          ocupado={enviando}
          aoConfirmar={confirmarSalvar}
          aoCancelar={() => setDialogo(null)}
        />
      )}
      {dialogo === 'excluir' && (
        <DialogoConfirmacao
          titulo={`Excluir ${nomeDoRegistro(spec).toLowerCase()}?`}
          mensagem="Esta ação não pode ser desfeita. Se houver registros dependentes, o sistema pode recusar a exclusão."
          rotuloConfirmar="Excluir"
          perigo
          ocupado={excluir.isPending}
          aoConfirmar={confirmarExclusao}
          aoCancelar={() => {
            excluir.reset()
            setDialogo(null)
          }}
        />
      )}
      {dialogo === 'recusada' && excluir.isError && (
        <DialogoAviso
          titulo={`Não foi possível excluir ${nomeDoRegistro(spec).toLowerCase()}`}
          mensagem={excluir.error.message}
          aoFechar={() => {
            excluir.reset()
            setDialogo(null)
          }}
        />
      )}
    </div>
  )
}

// Tela de um formulário: `/{recurso}/novo` (cria) ou `/{recurso}/:id/editar` (edita o registro da API).
export default function PaginaFormulario({ formKey }) {
  const spec = FORM_SPECS[formKey]
  const { id } = useParams()
  const [params] = useSearchParams()
  const registroQ = useRegistro(spec.recurso, id)

  // As listas dos selects (aqui, não dentro de Formulario) porque `paraFormulario` — a reconstrução de
  // campos como os níveis de cascata do limiar a partir do registro — também precisa delas.
  const nomesListas = listasNecessarias(spec)
  const consultas = useQueries({
    queries: nomesListas.map((nome) => ({ queryKey: [nome], queryFn: LISTAS[nome] })),
  })
  const listas = Object.fromEntries(nomesListas.map((nome, i) => [nome, consultas[i].data]))
  const falhaAoCarregar = consultas.some((c) => c.isError)

  if (id) {
    if (registroQ.isPending) return <Carregando texto="Carregando registro…" />
    if (registroQ.isError) {
      if (registroQ.error.status === 404) {
        return (
          <div className="mx-auto max-w-[600px] py-10 text-center">
            <h2 className="mb-2 font-serif text-2xl font-semibold">Registro não encontrado</h2>
            <p className="mb-4 text-[var(--color-muted-2)]">Ele pode ter sido excluído ou o endereço está incorreto.</p>
            <Link to={spec.lista} className="font-medium text-[var(--color-accent)] hover:underline">
              Voltar
            </Link>
          </div>
        )
      }
      return <ErroCarga erro={registroQ.error} aoTentarNovamente={registroQ.refetch} />
    }
    // `paraFormulario` (ex.: limiar) reconstrói campos a partir das listas: espera elas carregarem antes de
    // montar o formulário, senão a reconstrução rodaria com listas vazias.
    if (spec.paraFormulario && consultas.some((c) => c.isPending)) return <Carregando texto="Carregando registro…" />
  }

  // Criar: valores padrão + o que veio na URL (ex.: ?projetoId=p1). Editar: o registro da API (ou, com
  // `paraFormulario`, o registro traduzido para os campos que o formulário usa).
  const inicial = id
    ? spec.paraFormulario
      ? spec.paraFormulario(registroQ.data, listas)
      : registroQ.data
    : {
        ...Object.fromEntries(spec.campos.filter((c) => c.padrao !== undefined).map((c) => [c.chave, valorPadrao(c)])),
        ...prefillDaUrl(spec, params),
      }

  return <Formulario key={`${formKey}:${id ?? 'novo'}`} spec={spec} id={id} inicial={inicial} listas={listas} falhaAoCarregar={falhaAoCarregar} />
}
