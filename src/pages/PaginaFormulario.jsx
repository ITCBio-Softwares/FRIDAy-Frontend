import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { useExcluirRegistro, useLimiaresDoProjeto, useRegistro, useSalvarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { FORM_SPECS, listasNecessarias, montarOpcoesDoCampo, valorPadrao } from '../forms/formSpecs'
import { prefillDaUrl } from '../forms/rotas'
import { campoEditavel, campoVisivel, montarPayload, validarFormulario } from '../forms/validacao'
import CampoFormulario from '../components/CampoFormulario'
import SaldoDaRubrica from '../components/SaldoDaRubrica'
import DivisaoPorEtapa from '../components/DivisaoPorEtapa'
import DialogoConfirmacao from '../components/DialogoConfirmacao'
import DialogoAviso from '../components/DialogoAviso'
import { Carregando, ErroCarga } from '../components/Estados'
import { dividirPorEtapas } from '../data/financeiro'

// Chaves iguais às strings usadas em `opcoes`/`requerListas` de formSpecs.js (não necessariamente as
// mesmas chaves de query de src/hooks/useDados.js — ex. aqui é `etapasFinanceiro`, lá é `etapas-financeiro`).
const LISTAS = {
  financiadores: servicos.financiadores.listar,
  contas: servicos.contas.listar,
  projetos: servicos.projetos.listar,
  rubricas: servicos.rubricas.listar,
  rubricasEtapa: servicos.rubricasEtapa.listar,
  etapasFinanceiro: servicos.etapasFinanceiro.listar,
  metas: servicos.metas.listar,
  etapas: servicos.etapas.listar,
  produtos: servicos.produtos.listar,
}

const NOME_DA_LISTA = {
  '/financiadores': 'Financiadores',
  '/contas': 'Contas',
  '/projetos': 'Projetos',
  '/usuarios': 'Usuários',
  '/cronograma': 'Cronograma',
  '/dashboard': 'Dashboard',
}

const nomeDoRegistro = (spec) => spec.titulo.replace(/^(Novo|Nova) /, '')

// Mesmo nome de campo em todo formulário com `escopoLimiar` (ver formSpecs.js): projeto, rubrica, meta,
// etapa e produto.
const CAMPO_LIMIARES = 'novosLimiares'

// `projetoId` é sempre obrigatório num limiar, mesmo quando o escopo é outra coisa. Com escopo PROJETO, o
// próprio elemento salvo É o projeto. A maioria dos outros formulários já tem o campo direto; etapa só tem
// `metaId`, então resolve pela meta escolhida (já carregada: toda etapa precisa de `metas` pro próprio select).
function resolverProjetoId(spec, dados, listas, elementoId) {
  if (spec.escopoLimiar === 'PROJETO') return elementoId
  if (dados.projetoId) return dados.projetoId
  if (spec.escopoLimiar === 'ETAPA' && dados.metaId) return (listas.metas ?? []).find((m) => m.id === dados.metaId)?.projetoId
  return null
}

// Mesma lógica, mas a partir do registro cru da API (antes de ter `dados` do formulário) — usada ao montar
// o valor inicial de `novosLimiares` na edição, pra saber que projeto consultar em GET /limiares.
function projetoIdParaLimiares(spec, id, registro, listas) {
  if (!spec.escopoLimiar) return null
  if (spec.escopoLimiar === 'PROJETO') return id // não depende do registro ter carregado: já é o próprio id da URL
  if (!registro) return null
  if (registro.projetoId) return registro.projetoId
  if (spec.escopoLimiar === 'ETAPA' && registro.metaId) return (listas.metas ?? []).find((m) => m.id === registro.metaId)?.projetoId
  return null
}

// Os limiares já existentes do elemento sendo editado (escopo + escopoId batendo com ele), no formato que
// ListaLimiares espera — cada um com `id`, pra CampoFormulario.jsx saber que é existente (editável só em
// nome/valor/cor, sem botão de remover) e sincronizarLimiares saber que é PUT, não POST.
function limiaresExistentes(spec, id, limiares) {
  if (!spec.escopoLimiar) return []
  const escopoIdAlvo = spec.escopoLimiar === 'PROJETO' ? null : id
  return (limiares ?? [])
    .filter((l) => l.ativo !== false && l.escopo === spec.escopoLimiar && (l.escopoId ?? null) === escopoIdAlvo)
    .map((l) => ({ id: l.id, carater: l.carater, valor: String(l.valor), nome: l.nome, cor: l.cor }))
}

// O campo `novosLimiares` (ver CampoFormulario.jsx) mistura limiares existentes (têm `id`: viram PUT, só
// nome/valor/cor podem ter mudado) com linhas novas do "+ Adicionar limiar" (sem `id`: viram POST, com
// escopo/escopoId resolvidos aqui — PROJETO usa escopoId null, mesma convenção dos 4 limiares padrão).
// Linhas novas em branco (ninguém preencheu nada) são ignoradas.
async function sincronizarLimiares(spec, dados, elementoId, listas) {
  if (!spec.escopoLimiar || !elementoId) return
  const linhas = dados[CAMPO_LIMIARES] ?? []
  if (linhas.length === 0) return
  const projetoId = resolverProjetoId(spec, dados, listas, elementoId)
  const operacoes = []
  for (const l of linhas) {
    if (l.id) {
      operacoes.push(servicos.limiares.atualizar(l.id, { nome: l.nome.trim(), valor: Number(l.valor), cor: l.cor }))
    } else if (l.nome?.trim() && l.valor !== '' && l.carater && l.cor && projetoId) {
      operacoes.push(
        servicos.limiares.criar({
          projetoId,
          escopo: spec.escopoLimiar,
          escopoId: spec.escopoLimiar === 'PROJETO' ? null : elementoId,
          carater: l.carater,
          valor: Number(l.valor),
          nome: l.nome.trim(),
          cor: l.cor,
        })
      )
    }
  }
  if (operacoes.length > 0) await Promise.all(operacoes)
}

// O campo `etapasFinanceiro` do projeto (ver EtapasFinanceiroProjeto em CampoFormulario.jsx) só serve pra
// configuração inicial: cria as linhas que o usuário adicionou (já validadas — a soma bate com o valor
// orçado, ver validarEtapasFinanceiro em formSpecs.js), sem tocar em etapas já existentes (reabrir o
// formulário de um projeto que já tem etapas não as traz de volta pro campo — editar etapa é feito na aba
// Orçamento do projeto, não aqui). Sem nenhuma linha preenchida e sem etapa nenhuma ainda pra esse projeto
// (projeto novo, ou um antigo que nunca ganhou uma), cria a "Etapa Única" automática (100%, vigência do
// projeto) — mesma regra usada na migração das fixtures existentes (src/api/mock/fixtures.js).
async function sincronizarEtapasFinanceiro(spec, dados, projetoId) {
  if (spec.recurso !== 'projetos' || !projetoId) return
  const linhas = (dados.etapasFinanceiro ?? []).filter((l) => l.numero || l.dataInicio || l.dataFim || l.valorDistribuido)
  if (linhas.length > 0) {
    await Promise.all(
      linhas.map((l) =>
        servicos.etapasFinanceiro.criar({
          projetoId,
          numero: Number(l.numero),
          dataInicio: l.dataInicio || null,
          dataFim: l.dataFim || null,
          valorDistribuido: Number(l.valorDistribuido),
          status: 'aberta',
        })
      )
    )
    return
  }
  const existentes = await servicos.etapasFinanceiro.porProjeto(projetoId)
  if (existentes.length > 0) return
  await servicos.etapasFinanceiro.criar({
    projetoId,
    numero: 1,
    dataInicio: dados.dataInicio || null,
    dataFim: dados.dataFim || null,
    valorDistribuido: Number(dados.valorOrcado) || 0,
    status: 'aberta',
  })
}

// Toda rubrica geral precisa de uma RubricaEtapa (fatia) em cada etapa financeira do projeto dela —
// dividida proporcionalmente (dividirPorEtapas, mesma conta do preview DivisaoPorEtapa.jsx). Roda tanto na
// criação quanto na edição (valor total pode ter mudado): fatias que já existem são atualizadas por PUT
// (exceto as marcadas `ajustadoManualmente` — ver "Ajuste manual por etapa" no documento de design), as
// que faltam são criadas por POST.
async function sincronizarRubricasEtapa(spec, dados, rubricaId) {
  if (spec.recurso !== 'rubricas' || !rubricaId || !dados.projetoId) return
  const [etapasDoProjeto, todasAsFatias] = await Promise.all([
    servicos.etapasFinanceiro.porProjeto(dados.projetoId),
    servicos.rubricasEtapa.listar(),
  ])
  const fatias = dividirPorEtapas(Number(dados.valorOrcado) || 0, etapasDoProjeto)
  if (fatias.length === 0) return
  const existentesPorEtapa = new Map(
    todasAsFatias.filter((re) => re.rubricaId === rubricaId).map((re) => [re.etapaFinanceiroId, re])
  )
  await Promise.all(
    fatias.map((f) => {
      const existente = existentesPorEtapa.get(f.etapaFinanceiroId)
      if (existente) {
        return existente.ajustadoManualmente ? null : servicos.rubricasEtapa.atualizar(existente.id, { valorBase: f.valorBase })
      }
      return servicos.rubricasEtapa.criar({ rubricaId, etapaFinanceiroId: f.etapaFinanceiroId, valorBase: f.valorBase, sobraRecebida: 0 })
    })
  )
}

function Formulario({ spec, id, inicial, listas, falhaAoCarregar }) {
  const emEdicao = id != null
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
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
        onSuccess: async (resposta) => {
          setDialogo(null)
          const elementoId = emEdicao ? id : resposta?.id
          try {
            await Promise.all([
              sincronizarLimiares(spec, dados, elementoId, listas),
              sincronizarEtapasFinanceiro(spec, dados, elementoId),
              sincronizarRubricasEtapa(spec, dados, elementoId),
            ])
            ui.showToast(`${nomeDoRegistro(spec)} — registro ${emEdicao ? 'atualizado' : 'salvo'}`)
          } catch (erro) {
            // O registro principal já salvou; só um efeito colateral (limiar, etapa financeira ou fatia
            // de rubrica) falhou — não vale travar a navegação por isso.
            ui.showToast(`${nomeDoRegistro(spec)} salvo, mas algo não pôde ser sincronizado: ${erro.message}`)
          }
          // useSalvarRegistro já invalidou o cache, mas antes dos limiares novos existirem: invalida de
          // novo pra quem os criou (ex. o Painel de Risco) não ficar com a lista desatualizada.
          queryClient.invalidateQueries()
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
              const { opcoes, semOpcoes } = montarOpcoesDoCampo(campo, dados, listas)
              const controle = (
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
              // `mostrarSaldo`: o saldo restante da rubrica escolhida aparece ao lado do select (dedução).
              if (campo.mostrarSaldo) {
                const rubrica = (listas.rubricas ?? []).find((r) => r.id === dados[campo.chave])
                return (
                  <div key={campo.chave} className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">{controle}</div>
                    <SaldoDaRubrica rubrica={rubrica} />
                  </div>
                )
              }
              // `mostrarDivisaoEtapas`: preview de como o valor total da rubrica se divide pelas etapas
              // financeiras do projeto escolhido (DivisaoPorEtapa.jsx) — ao lado do campo de valor.
              if (campo.mostrarDivisaoEtapas) {
                const etapasDoProjeto = (listas.etapasFinanceiro ?? []).filter((ef) => ef.projetoId === dados.projetoId)
                return (
                  <div key={campo.chave} className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">{controle}</div>
                    <DivisaoPorEtapa valorOrcado={Number(dados[campo.chave]) || 0} etapasFinanceiro={etapasDoProjeto} />
                  </div>
                )
              }
              return controle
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

  // Limiares já existentes do elemento sendo editado (escopo/escopoId correspondentes), pra "Limiares de
  // alerta" (CampoFormulario.jsx) não nascer vazio na edição — busca via GET /limiares?projeto_id=, não pela
  // lista embutida em GET /projetos/{id} (que só existe pra projeto, não pra rubrica/meta/etapa/produto).
  const limiaresProjetoId = id && spec.escopoLimiar ? projetoIdParaLimiares(spec, id, registroQ.data, listas) : null
  const limiaresQ = useLimiaresDoProjeto(limiaresProjetoId)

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
    // Mesma lógica pros limiares já existentes: sem isso, "novosLimiares" nasceria vazio e, ao salvar,
    // sincronizarLimiares não teria como saber que já existiam (criaria duplicados em vez de atualizar).
    if (spec.escopoLimiar && !falhaAoCarregar && limiaresQ.isPending) return <Carregando texto="Carregando registro…" />
  }

  // Criar: valores padrão + o que veio na URL (ex.: ?projetoId=p1). Editar: o registro da API (ou, com
  // `paraFormulario`, o registro traduzido para os campos que o formulário usa) mais os limiares já existentes.
  const inicial = id
    ? {
        ...(spec.paraFormulario ? spec.paraFormulario(registroQ.data, listas) : registroQ.data),
        ...(spec.escopoLimiar ? { [CAMPO_LIMIARES]: limiaresExistentes(spec, id, limiaresQ.data) } : {}),
      }
    : {
        ...Object.fromEntries(spec.campos.filter((c) => c.padrao !== undefined).map((c) => [c.chave, valorPadrao(c)])),
        ...prefillDaUrl(spec, params),
      }

  return <Formulario key={`${formKey}:${id ?? 'novo'}`} spec={spec} id={id} inicial={inicial} listas={listas} falhaAoCarregar={falhaAoCarregar} />
}
