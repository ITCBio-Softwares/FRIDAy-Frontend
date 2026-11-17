import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { CHAVES, invalidarRecurso } from '../api/chaves'
import {
  CAMPO_LIMIARES,
  limiaresExistentes,
  projetoIdParaLimiares,
  sincronizarEtapasFinanceiro,
  sincronizarLimiares,
} from '../api/sincronizacao'
import { useExcluirRegistro, useLimiaresDoProjeto, useReativarRegistro, useRegistro, useSalvarRegistro } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { FORM_SPECS, listasNecessarias, montarOpcoesDoCampo, valorPadrao } from '../forms/formSpecs'
import { prefillDaUrl } from '../forms/rotas'
import { campoEditavel, campoVisivel, montarPayload, validarFormulario } from '../forms/validacao'
import CampoFormulario from '../components/formulario/CampoFormulario'
import { DivisaoPorEtapa, SaldoDaRubrica } from '../components/formulario/PreviasDoFormulario'
import { DialogoAviso, DialogoConfirmacao } from '../components/Dialogos'
import { Carregando, ErroCarga } from '../components/Estados'
import { BotaoPrimario, BotaoSecundario } from '../components/Botoes'
import { montarFatias } from '../data/financeiro'

// Nomes iguais às strings usadas em `opcoes`/`requerListas` de formSpecs.js. A chave de cache de cada lista vem
// de CHAVES (api/chaves.js), a mesma de src/hooks/useDados.js, para telas e formulário dividirem o mesmo dado.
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
  responsaveis: servicos.responsaveis.listar,
}

const NOME_DA_LISTA = {
  '/financiadores': 'Financiadores',
  '/contas': 'Contas',
  '/projetos': 'Projetos',
  '/usuarios': 'Usuários',
  '/cronograma': 'Cronograma',
  '/dashboard': 'Dashboard',
}

const nomeDoRegistro = (spec, prefixo = '') => spec.titulo.replace(/^(Novo|Nova) /, prefixo)

const DialogoDescartar = ({ aoConfirmar, aoCancelar }) => (
  <DialogoConfirmacao
    titulo="Descartar alterações?"
    mensagem="O que você preencheu neste formulário será perdido."
    rotuloConfirmar="Descartar"
    rotuloCancelar="Continuar editando"
    perigo
    aoConfirmar={aoConfirmar}
    aoCancelar={aoCancelar}
  />
)

// Campos de lista (várias linhas): não são validados ao sair do foco, só ao salvar (ver `validarAoSair`).
const TIPOS_DE_LISTA = ['etapasFinanceiroProjeto', 'limiares', 'itensDeducao']

// Índice das seções de um formulário longo: um botão por seção que rola até ela, com o número de erros que ela tem.
function IndiceDeSecoes({ secoes, campos, erros }) {
  const erradosDe = (secao) => campos.filter((c) => c.secao === secao.id && erros[c.chave]).length
  return (
    <nav
      aria-label="Seções do formulário"
      className="sticky top-0 z-10 -mx-6 mb-5 flex flex-wrap gap-2 border-b border-border bg-white px-6 py-2.5"
    >
      {secoes.map((secao) => {
        const n = erradosDe(secao)
        return (
          <button
            key={secao.id}
            type="button"
            onClick={() => document.getElementById(`secao-${secao.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            aria-label={n > 0 ? `${secao.titulo}: ${n} ${n === 1 ? 'erro' : 'erros'}` : secao.titulo}
            className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm hover:bg-app-bg"
          >
            {secao.titulo}
            {n > 0 && (
              <span
                aria-hidden="true"
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-critical px-1 text-xs font-bold text-white"
              >
                {n}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}

function Formulario({ spec, id, inicial, listas, falhaAoCarregar }) {
  const emEdicao = id != null
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const ui = useUi()
  // Só um invalidar, no fim (depois das sincronizações): ver confirmarSalvar.
  const salvar = useSalvarRegistro({ invalidar: false })
  const excluir = useExcluirRegistro()
  const reativarRegistro = useReativarRegistro()

  const [dados, setDados] = useState(inicial)
  // O que conta como "sem alterações": começa igual a `inicial`, mas acompanha preenchimentos automáticos
  // (conta padrão da rubrica) pra eles não deixarem o formulário "sujo" sem a pessoa ter mexido em nada.
  const [baseline, setBaseline] = useState(inicial)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [dialogo, setDialogo] = useState(null) // 'excluir' | 'descartar' | 'salvar' | 'recusada'
  const saindo = useRef(false)

  const titulo = emEdicao ? nomeDoRegistro(spec, 'Editar ') : spec.titulo
  const sujo = JSON.stringify(dados) !== JSON.stringify(baseline)
  const enviando = salvar.isPending || reativarRegistro.isPending
  // Excluir, no backend, quase sempre só INATIVA o registro (ativo=false): para a pessoa, o botão é "Inativar" e um
  // registro já inativo se "Reativa". Formulários com `excluir: false` (usuário) não têm nenhum dos dois.
  const inativo = emEdicao && inicial.ativo === false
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
  const destinoAoSalvar = (resposta) => location.state?.voltar ?? spec.voltarPara?.(dados, emEdicao ? id : resposta?.id) ?? spec.lista

  const cancelar = () => {
    if (enviando) return
    if (sujo) setDialogo('descartar')
    else ir(location.state?.voltar ?? spec.voltarPara?.(dados, id) ?? spec.lista)
  }

  // Campo com `padraoDoProjeto` (conta da rubrica): vale a conta do projeto escolhido, até a pessoa trocar.
  const campoPadraoDoProjeto = spec.campos.find((c) => c.padraoDoProjeto)
  const contaDoProjeto = (projetoId) => (listas.projetos ?? []).find((p) => p.id === projetoId)?.contaId ?? ''
  if (campoPadraoDoProjeto && !dados[campoPadraoDoProjeto.chave] && contaDoProjeto(dados.projetoId)) {
    const preenchido = { [campoPadraoDoProjeto.chave]: contaDoProjeto(dados.projetoId) }
    setDados((d) => ({ ...d, ...preenchido }))
    setBaseline((b) => ({ ...b, ...preenchido }))
  }

  const alterar = (chave) => (valor) => {
    setDados((d) => {
      const proximo = { ...d, [chave]: valor }
      // Trocou o projeto: a conta acompanha o novo projeto, a menos que a pessoa já tenha escolhido outra.
      if (campoPadraoDoProjeto && chave === 'projetoId') {
        const contaAnterior = contaDoProjeto(d.projetoId)
        const seguia = !d[campoPadraoDoProjeto.chave] || d[campoPadraoDoProjeto.chave] === contaAnterior
        if (seguia) proximo[campoPadraoDoProjeto.chave] = contaDoProjeto(valor)
      }
      return proximo
    })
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

  // Avisos (não bloqueiam) mostrados na confirmação de salvar: ex.: dedução que deixa a rubrica no negativo.
  const avisoDoSalvar = dialogo === 'salvar' ? spec.avisoAoSalvar?.({ dados, inicial, emEdicao, listas }) : null

  const confirmarSalvar = () => {
    salvar.mutate(
      { recurso: spec.recurso, id, dados: montarPayload(spec, dados, emEdicao, listas) },
      {
        onSuccess: async (resposta) => {
          setDialogo(null)
          const elementoId = emEdicao ? id : resposta?.id
          try {
            await sincronizarLimiares(spec, dados, elementoId, listas)
            // As fatias das rubricas o backend gera e recalcula sozinho (ao salvar a rubrica e ao sincronizar as etapas).
            await sincronizarEtapasFinanceiro(spec, dados, elementoId)
            ui.showToast(`${nomeDoRegistro(spec)} — registro ${emEdicao ? 'atualizado' : 'salvo'}`)
          } catch (erro) {
            // O registro principal já salvou; só um efeito colateral (limiar, etapa financeira ou fatia
            // de rubrica) falhou — não vale travar a navegação por isso.
            ui.showToast(`${nomeDoRegistro(spec)} salvo, mas algo não pôde ser sincronizado: ${erro.message}`)
          }
          // Uma invalidação só, com as sincronizações já feitas (limiares, etapas financeiras, fatias): AFETA do
          // recurso já inclui o que elas tocam. Roda mesmo se a sincronização falhou, pois pode ter gravado em parte.
          invalidarRecurso(queryClient, spec.recurso)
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

  // Financiador, projeto e conta têm a rota própria `POST /recurso/{id}/reativar` (com as regras da lixeira); os demais
  // recursos voltam com `PUT { ativo: true }`. Hoje só a conta abre aqui inativa (o backend dá 404 para financiador e projeto
  // inativos: eles se reativam no cartão da lista).
  const reativar = () => {
    const aoConcluir = {
      onSuccess: () => {
        invalidarRecurso(queryClient, spec.recurso)
        ui.showToast(`${nomeDoRegistro(spec)} reativado`)
        ir(location.state?.voltar ?? spec.voltarPara?.(dados, id) ?? spec.lista)
      },
      onError: (erro) => setErroGeral(erro.message),
    }
    if (servicos[spec.recurso].reativar) reativarRegistro.mutate({ recurso: spec.recurso, id }, aoConcluir)
    else salvar.mutate({ recurso: spec.recurso, id, dados: { ativo: true } }, aoConcluir)
  }

  const confirmarExclusao = () => {
    excluir.mutate(
      { recurso: spec.recurso, id },
      {
        onSuccess: () => {
          ui.showToast(`${nomeDoRegistro(spec)} inativado`)
          // A tela de origem pode ser a do próprio registro apagado: volta para o "pai" ou para a lista.
          ir(spec.voltarPara?.(dados) ?? spec.lista)
        },
        // O servidor recusou (ex.: financiador com projetos): o motivo aparece num alerta, não no diálogo de confirmação.
        onError: () => setDialogo('recusada'),
      }
    )
  }

  // Validação ao sair do campo (e não só ao salvar): o erro aparece logo abaixo dele, sem esperar o envio. Só olha este
  // campo (os outros continuam como estavam) e ignora os campos de lista (etapas, limiares, itens), que ainda podem
  // estar sendo preenchidos linha a linha.
  const validarAoSair = (campo, e) => {
    if (TIPOS_DE_LISTA.includes(campo.tipo) || e.currentTarget.contains(e.relatedTarget)) return
    const invalidos = validarFormulario(spec, dados, emEdicao, listas)
    setErros((atual) => (atual[campo.chave] === invalidos[campo.chave] ? atual : { ...atual, [campo.chave]: invalidos[campo.chave] }))
  }
  const envolver = (campo, controle) => (
    <div key={campo.chave} className="min-w-0" onBlur={(e) => validarAoSair(campo, e)}>
      {controle}
    </div>
  )

  const camposVisiveis = spec.campos.filter((campo) => campoVisivel(campo, dados, emEdicao, listas))
  const renderizarCampo = (campo) => {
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
      const fatia = (listas.fatias ?? []).find((f) => f.id === dados[campo.chave])
      return (
        <div key={campo.chave} className="flex flex-col gap-4 sm:flex-row sm:items-start" onBlur={(e) => validarAoSair(campo, e)}>
          <div className="min-w-0 flex-1">{controle}</div>
          <SaldoDaRubrica fatia={fatia} />
        </div>
      )
    }
    // `mostrarDivisaoEtapas`: preview de como o valor total da rubrica se divide pelas etapas
    // financeiras do projeto escolhido (DivisaoPorEtapa) — logo abaixo do campo de valor.
    if (campo.mostrarDivisaoEtapas) {
      const etapasDoProjeto = (listas.etapasFinanceiro ?? []).filter((ef) => ef.projetoId === dados.projetoId)
      return (
        <div key={campo.chave} className="min-w-0" onBlur={(e) => validarAoSair(campo, e)}>
          {controle}
          <DivisaoPorEtapa valorOrcado={Number(dados[campo.chave]) || 0} etapasFinanceiro={etapasDoProjeto} />
        </div>
      )
    }
    return envolver(campo, controle)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <nav aria-label="Você está em" className="mb-3 text-sm text-muted-3">
        <Link to={spec.lista} className="text-accent hover:underline">
          {NOME_DA_LISTA[spec.lista] ?? 'Voltar'}
        </Link>
        <span aria-hidden="true"> › </span>
        <span>{titulo}</span>
      </nav>
      <h2 id="titulo-formulario" className="font-serif text-2xl font-semibold">
        {titulo}
      </h2>
      {spec.ajuda && <p className="mb-5 mt-1 text-sm text-muted-2">{spec.ajuda}</p>}
      {inativo && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-app-bg px-4 py-3 text-sm"
        >
          <span>
            <strong>Este registro está inativo.</strong> Ele não aparece nas listas nem nas escolhas dos formulários. O histórico foi
            mantido.
          </span>
          <BotaoPrimario onClick={reativar} disabled={enviando}>
            Reativar
          </BotaoPrimario>
        </div>
      )}

      <form noValidate onSubmit={enviar} aria-labelledby="titulo-formulario" className="rounded-xl border border-border bg-white p-6">
        {(erroGeral || falhaAoCarregar) && (
          <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-critical">
            {erroGeral || 'Não foi possível carregar algumas listas de opções. Recarregue a página.'}
          </p>
        )}

        {spec.secoes ? (
          <>
            <IndiceDeSecoes secoes={spec.secoes} campos={spec.campos} erros={erros} />
            <div className="flex flex-col gap-8">
              {spec.secoes.map((secao) => (
                <section key={secao.id} id={`secao-${secao.id}`} aria-labelledby={`titulo-secao-${secao.id}`} className="scroll-mt-20">
                  <h3 id={`titulo-secao-${secao.id}`} className="mb-3 border-b border-border pb-1.5 font-serif text-lg font-semibold">
                    {secao.titulo}
                  </h3>
                  <div className="flex flex-col gap-4">{camposVisiveis.filter((c) => c.secao === secao.id).map(renderizarCampo)}</div>
                </section>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-4">{camposVisiveis.map(renderizarCampo)}</div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            {podeExcluir && !inativo && (
              <button
                type="button"
                onClick={() => setDialogo('excluir')}
                disabled={enviando}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium text-muted-1 hover:bg-app-bg disabled:opacity-50"
              >
                Inativar
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <BotaoSecundario onClick={cancelar} disabled={enviando}>
              Cancelar
            </BotaoSecundario>
            <BotaoPrimario type="submit" disabled={enviando}>
              {enviando ? 'Salvando…' : 'Salvar'}
            </BotaoPrimario>
          </div>
        </div>
      </form>

      {dialogo === 'descartar' && (
        <DialogoDescartar
          aoConfirmar={() => ir(location.state?.voltar ?? spec.voltarPara?.(dados, id) ?? spec.lista)}
          aoCancelar={() => setDialogo(null)}
        />
      )}
      {/* Mesmo aviso de "descartar", mas disparado por sair pela barra lateral, pelo voltar do navegador etc. */}
      {dialogo === null && blocker.state === 'blocked' && (
        <DialogoDescartar aoConfirmar={() => blocker.proceed()} aoCancelar={() => blocker.reset()} />
      )}
      {dialogo === 'salvar' && (
        <DialogoConfirmacao
          titulo={`Salvar ${nomeDoRegistro(spec).toLowerCase()}?`}
          mensagem={[emEdicao ? 'As alterações serão gravadas no sistema.' : 'O registro será criado no sistema.', avisoDoSalvar]
            .filter(Boolean)
            .join(' ')}
          rotuloConfirmar="Salvar"
          rotuloCancelar="Continuar editando"
          ocupado={enviando}
          aoConfirmar={confirmarSalvar}
          aoCancelar={() => setDialogo(null)}
        />
      )}
      {dialogo === 'excluir' && (
        <DialogoConfirmacao
          titulo={`Inativar ${nomeDoRegistro(spec).toLowerCase()}?`}
          mensagem={
            'O registro deixa de aparecer nas listas e nas escolhas dos formulários, mas não é apagado: o histórico é mantido e você pode reativá-lo depois (em "Mostrar inativos", na lista). Se houver registros dependentes, o sistema pode recusar.'
          }
          rotuloConfirmar="Inativar"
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
          titulo={`Não foi possível inativar ${nomeDoRegistro(spec).toLowerCase()}`}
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
  const location = useLocation()
  const registroQ = useRegistro(spec.recurso, id)

  // As listas dos selects (aqui, não dentro de Formulario) porque `paraFormulario` — a reconstrução de
  // campos como os níveis de cascata do limiar a partir do registro — também precisa delas.
  const nomesListas = listasNecessarias(spec)
  const consultas = useQueries({
    queries: nomesListas.map((nome) => ({ queryKey: [CHAVES[nome]], queryFn: LISTAS[nome] })),
  })
  const listas = Object.fromEntries(nomesListas.map((nome, i) => [nome, consultas[i].data]))
  // Lista derivada das três acima (uma opção por rubrica-etapa), só quando as três já carregaram.
  if (spec.campos.some((c) => c.opcoes === 'fatias') && listas.rubricas && listas.etapasFinanceiro && listas.rubricasEtapa) {
    const todasAsFatias = montarFatias(listas)
    // Lançamento novo: não oferece fatia de etapa já encerrada (não dá pra lançar dedução nela). Editando
    // um já existente: mantém todas — o campo é travado mesmo (editavelEmEdicao: false), e sumir a opção
    // selecionada faria o <select> mostrar em branco.
    listas.fatias = id ? todasAsFatias : todasAsFatias.filter((f) => !f.etapaEncerrada)
  }
  const falhaAoCarregar = consultas.some((c) => c.isError)

  // Limiares já existentes do elemento sendo editado (escopo/escopoId correspondentes), pra "Limiares de
  // alerta" (CampoFormulario.jsx) não nascer vazio na edição — busca via GET /limiares?projeto_id=, não pela
  // lista embutida em GET /projetos/{id} (que só existe pra projeto, não pra rubrica/meta/etapa/produto).
  const limiaresProjetoId = id && spec.escopoLimiar ? projetoIdParaLimiares(spec, id, registroQ.data, listas) : null
  const limiaresQ = useLimiaresDoProjeto(limiaresProjetoId)

  if (id) {
    if (registroQ.isPending) return <Carregando texto="Carregando registro…" forma="formulario" />
    if (registroQ.isError) {
      if (registroQ.error.status === 404) {
        return (
          <div className="mx-auto max-w-[600px] py-10 text-center">
            <h2 className="mb-2 font-serif text-2xl font-semibold">Registro não encontrado</h2>
            <p className="mb-4 text-muted-2">
              Ele pode ter sido removido, estar inativo (financiadores e projetos inativos não abrem aqui: reative-os na lista, em
              &quot;Mostrar inativos&quot;) ou o endereço está incorreto.
            </p>
            <Link to={spec.lista} className="font-medium text-accent hover:underline">
              Voltar
            </Link>
          </div>
        )
      }
      return <ErroCarga erro={registroQ.error} aoTentarNovamente={registroQ.refetch} />
    }
    // `paraFormulario` (ex.: limiar) reconstrói campos a partir das listas: espera elas carregarem antes de
    // montar o formulário, senão a reconstrução rodaria com listas vazias.
    if (spec.paraFormulario && consultas.some((c) => c.isPending)) return <Carregando texto="Carregando registro…" forma="formulario" />
    // Mesma lógica pros limiares já existentes: sem isso, "novosLimiares" nasceria vazio e, ao salvar,
    // sincronizarLimiares não teria como saber que já existiam (criaria duplicados em vez de atualizar).
    if (spec.escopoLimiar && !falhaAoCarregar && limiaresQ.isPending) return <Carregando texto="Carregando registro…" forma="formulario" />
  }

  // Criar: valores padrão + o que veio na URL (ex.: ?projetoId=p1). Editar: o registro da API (ou, com
  // `paraFormulario`, o registro traduzido para os campos que o formulário usa) mais os limiares já existentes.
  const inicial = id
    ? {
        ...(spec.paraFormulario ? spec.paraFormulario(registroQ.data, listas) : registroQ.data),
        ...(location.state?.preencher ?? {}), // atalhos que abrem a edição já com algum campo trocado (ex.: lembrete de pagamento)
        ...(spec.escopoLimiar ? { [CAMPO_LIMIARES]: limiaresExistentes(spec, id, limiaresQ.data) } : {}),
      }
    : {
        ...Object.fromEntries(spec.campos.filter((c) => c.padrao !== undefined).map((c) => [c.chave, valorPadrao(c)])),
        ...prefillDaUrl(spec, params),
      }

  return (
    <Formulario
      key={`${formKey}:${id ?? 'novo'}`}
      spec={spec}
      id={id}
      inicial={inicial}
      listas={listas}
      falhaAoCarregar={falhaAoCarregar}
    />
  )
}
