import { hashSenha, verificarSenha } from './senhas'
import { tokenAtual } from '../sessao'
import { ApiError } from '../client'
import { achar, agora, comoBackend, crud, fatiar, ler, naoEncontrado, reativarRegistro, reiniciarTabelas, tabelas } from './crud'
import {
  encerrarEtapaFinanceiro,
  reabrirEtapaFinanceiro,
  resumoEtapaFinanceiro,
  sincronizarEtapasFinanceiro,
  sincronizarLimiaresDoProjeto,
} from './financeiro'

// Backend falso em memória, com as mesmas regras visíveis nos schemas do backend
// (src/schemas/*.py): só os campos conhecidos são aceitos (o Pydantic descarta o resto em
// silêncio), datas saem como DD/MM/AAAA, Decimal como texto, as listas são arrays paginados por
// skip/limit, editar é PUT e excluir inativa (ativo=false) projetos, financiadores, rubricas, deduções e
// produtos (como os services do backend). Duplicados dão 400; travas de exclusão dão 409. Como no backend,
// ainda NÃO existe /dashboard. O estado vale até recarregar a página.

// Latência simulada (ms). Os testes usam VITE_MOCK_LATENCIA_MS=0.
const LATENCIA_MS = Number(import.meta.env.VITE_MOCK_LATENCIA_MS ?? 300)

// Volta o backend falso ao estado das fixtures (usado entre os testes automatizados).
export function reiniciarMock() {
  reiniciarTabelas()
}

const espera = () => new Promise((r) => setTimeout(r, LATENCIA_MS))

// Rotas com mais de uma palavra usam kebab-case na URL (como o resto da API), mas a tabela interna é
// camelCase (como todo o resto do código). Só precisa listar as que divergem.
const TABELA_DA_ROTA = { 'etapas-financeiro': 'etapasFinanceiro', 'rubricas-etapa': 'rubricasEtapa' }

export async function tratar(metodo, caminho, corpo) {
  await espera()
  const [rota, consulta = ''] = caminho.split('?')
  const params = new URLSearchParams(consulta)
  const [recursoNaUrl, id, acao] = rota.split('/').filter(Boolean)
  const recurso = TABELA_DA_ROTA[recursoNaUrl] ?? recursoNaUrl

  if (recurso === 'health') return { status: 'ok', bancoDados: 'conectado', ambiente: 'mock' }

  // Autenticação, como o autenticacao_router.py do backend. O token do mock é `mock-token-<id do usuário>`.
  // POST /login: 401 para e-mail ou senha errados (mesma mensagem), 403 para usuário inativo; devolve o JWT em
  // `access_token` e repetido em `token`, mais o usuário.
  if (recurso === 'login' && metodo === 'POST') {
    const email = String(corpo?.email ?? '')
      .trim()
      .toLowerCase()
    const senha = String(corpo?.senha ?? '')
    const usuario = tabelas.usuarios.find((u) => u.email.toLowerCase() === email)
    const senhaOk = await verificarSenha(senha, usuario?.senhaHash)
    if (!usuario || !senhaOk) throw new ApiError(401, 'E-mail ou senha incorretos.')
    if (usuario.status !== 'ATIVO') throw new ApiError(403, 'Este usuário está inativo. Fale com um administrador.')
    const jwt = `mock-token-${usuario.id}`
    return comoBackend({ accessToken: jwt, token: jwt, tokenType: 'bearer', usuario: ler('usuarios', usuario) })
  }
  if (recurso === 'auth' && id === 'esqueci-senha' && metodo === 'POST') {
    return { mensagem: 'Se este e-mail estiver cadastrado no sistema, você receberá as instruções em instantes.' }
  }
  if (recurso === 'auth' && id === 'redefinir-senha' && metodo === 'POST') {
    const idDoToken = /^mock-redefinir-(.+)$/.exec(String(corpo?.token ?? ''))?.[1]
    const usuario = tabelas.usuarios.find((u) => u.id === idDoToken && u.status === 'ATIVO')
    if (!usuario) throw new ApiError(400, 'Link de redefinição de senha inválido ou expirado.')
    usuario.senhaHash = await hashSenha(String(corpo?.novaSenha ?? ''))
    usuario.ultimoLoginEm ??= '2026-09-01T10:00:00'
    return { mensagem: 'Senha alterada com sucesso! Você já pode entrar com a nova senha.' }
  }
  // Daqui em diante o backend exige o token: sem ele (ou com um que não existe) é 401.
  const logado = tabelas.usuarios.find((u) => `mock-token-${u.id}` === tokenAtual())
  if (!logado) throw new ApiError(401, 'Não autenticado.')
  if (logado.status !== 'ATIVO') throw new ApiError(403, 'Este usuário está inativo. Fale com um administrador.')
  if (recurso === 'auth' && id === 'primeiro-acesso' && metodo === 'POST') {
    logado.senhaHash = await hashSenha(String(corpo?.novaSenha ?? ''))
    logado.ultimoLoginEm = '2026-09-01T10:00:00'
    return { mensagem: 'Nova senha cadastrada com sucesso! Seu primeiro acesso foi concluído.' }
  }
  if (recurso === 'usuarios' && id === 'me' && !acao && metodo === 'GET') return comoBackend(ler('usuarios', logado))

  // Preferências do usuário logado (UsuarioPreferenciaService): `tema` claro (padrão) ou escuro e `receberAlertasEmail`
  // (liga/desliga o e-mail de login na lista de destinatários de alertas); `extra="forbid"`.
  if (recurso === 'usuarios' && id === 'me' && acao === 'preferencias') {
    const guardada = () => tabelas.preferencias.find((p) => p.usuarioId === logado.id)
    const resposta = () =>
      comoBackend({
        tema: guardada()?.tema ?? 'claro',
        receberAlertasEmail: logado.receberAlertasEmail === true,
        todosOsProjetos: logado.todosOsProjetos !== false,
        atualizadoEm: guardada()?.atualizadoEm ?? null,
      })
    if (metodo === 'GET') return resposta()
    if (metodo === 'PUT') {
      const extras = Object.keys(corpo ?? {}).filter((k) => !['tema', 'receberAlertasEmail', 'todosOsProjetos'].includes(k))
      if (extras.length > 0) throw new ApiError(422, 'Alguns campos estão inválidos.', { [extras[0]]: 'Extra inputs are not permitted' })
      if (corpo?.tema != null && !['claro', 'escuro'].includes(corpo.tema))
        throw new ApiError(422, 'Alguns campos estão inválidos.', { tema: "Input should be 'claro' or 'escuro'" })
      if (corpo?.receberAlertasEmail != null && typeof corpo.receberAlertasEmail !== 'boolean')
        throw new ApiError(422, 'Alguns campos estão inválidos.', { receberAlertasEmail: 'Input should be a valid boolean' })
      if (corpo?.todosOsProjetos != null && typeof corpo.todosOsProjetos !== 'boolean')
        throw new ApiError(422, 'Alguns campos estão inválidos.', { todosOsProjetos: 'Input should be a valid boolean' })
      if (corpo?.tema != null) {
        const atual = guardada()
        if (atual) Object.assign(atual, { tema: corpo.tema, atualizadoEm: agora() })
        else tabelas.preferencias.push({ usuarioId: logado.id, tema: corpo.tema, atualizadoEm: agora() })
      }
      if (corpo?.receberAlertasEmail != null) logado.receberAlertasEmail = corpo.receberAlertasEmail
      if (corpo?.todosOsProjetos != null) {
        if (corpo.todosOsProjetos && !logado.receberAlertasEmail) logado.receberAlertasEmail = true
        logado.todosOsProjetos = corpo.todosOsProjetos
      }
      return resposta()
    }
  }

  // Alertas por e-mail de um projeto, da pessoa logada (DestinatarioEmailService): `GET`/`PUT /projetos/{id}/alertas/me`.
  // Ligar sem ter os alertas ligados liga o e-mail e passa a receber só deste projeto; desligar quando recebia de todos
  // passa a escolher e deixa marcados os outros projetos ativos; desligar escolhendo só tira a marca.
  if (recurso === 'projetos' && id && acao === 'alertas' && rota.split('/').filter(Boolean)[3] === 'me') {
    const projeto = achar('projetos', id)
    if (!projeto || projeto.ativo === false) throw new ApiError(404, 'Projeto não encontrado.')
    logado.projetosAlertas ??= []
    const estado = () => ({
      notificar: logado.receberAlertasEmail === true && (logado.todosOsProjetos !== false || logado.projetosAlertas.includes(id)),
      receberAlertasEmail: logado.receberAlertasEmail === true,
      todosOsProjetos: logado.todosOsProjetos !== false,
    })
    if (metodo === 'GET') return comoBackend(estado())
    if (metodo === 'PUT') {
      if (typeof corpo?.notificar !== 'boolean') throw new ApiError(422, 'Alguns campos estão inválidos.', { notificar: 'Field required' })
      const ligado = logado.receberAlertasEmail === true
      if (corpo.notificar && !ligado) {
        logado.receberAlertasEmail = true
        logado.todosOsProjetos = false
        if (!logado.projetosAlertas.includes(id)) logado.projetosAlertas.push(id)
      } else if (corpo.notificar && ligado) {
        if (logado.todosOsProjetos === false && !logado.projetosAlertas.includes(id)) logado.projetosAlertas.push(id)
      } else if (!corpo.notificar && ligado) {
        if (logado.todosOsProjetos !== false) {
          logado.todosOsProjetos = false
          logado.projetosAlertas = [
            ...new Set([...logado.projetosAlertas, ...tabelas.projetos.filter((p) => p.ativo !== false && p.id !== id).map((p) => p.id)]),
          ]
        }
        logado.projetosAlertas = logado.projetosAlertas.filter((p) => p !== id)
      }
      return comoBackend(estado())
    }
  }

  // Configurações do sistema (ConfiguracaoSistemaService): validade do token JWT, inteiro de 1 a 168 horas.
  if (recurso === 'configuracoes' && id === 'sistema') {
    const config = tabelas.configuracaoSistema[0]
    if (metodo === 'GET') return comoBackend(config)
    if (metodo === 'PUT') {
      const horas = corpo?.tokenValidadeHoras
      if (horas == null) throw new ApiError(422, 'Alguns campos estão inválidos.', { tokenValidadeHoras: 'Field required' })
      if (!Number.isInteger(horas) || horas < 1 || horas > 168)
        throw new ApiError(422, 'Alguns campos estão inválidos.', {
          tokenValidadeHoras: horas < 1 ? 'Input should be greater than or equal to 1' : 'Input should be less than or equal to 168',
        })
      Object.assign(config, { tokenValidadeHoras: horas, atualizadoEm: agora() })
      return comoBackend(config)
    }
  }

  // Responsáveis da etapa (EtapaResponsavelService): GET lista; PUT sincroniza o lote inteiro (`[]` desassocia todos).
  if (recurso === 'etapas' && id && acao === 'responsaveis') {
    const etapa = achar('etapas', id)
    if (!etapa) throw naoEncontrado()
    if (metodo === 'GET') return comoBackend(ler('etapas', etapa).responsaveis)
    if (metodo === 'PUT') {
      if (!Array.isArray(corpo?.responsaveisIds))
        throw new ApiError(422, 'Alguns campos estão inválidos.', { responsaveisIds: 'Field required' })
      crud('PUT', 'etapas', id, { responsaveisIds: corpo.responsaveisIds }, new URLSearchParams())
      return comoBackend(ler('etapas', etapa).responsaveis)
    }
  }

  // As etapas financeiras só se gravam em lote: o backend não tem POST, PUT nem DELETE de uma etapa só.
  if (recurso === 'etapasFinanceiro' && id === 'sincronizar' && metodo === 'POST') return comoBackend(sincronizarEtapasFinanceiro(corpo))
  if (recurso === 'etapasFinanceiro' && id && acao === 'resumo' && metodo === 'GET') return comoBackend(resumoEtapaFinanceiro(id))
  if (recurso === 'etapasFinanceiro' && !acao && metodo !== 'GET') throw new ApiError(405, 'Method Not Allowed')
  if (recurso === 'etapasFinanceiro' && id && acao === 'encerrar' && metodo === 'POST')
    return comoBackend(encerrarEtapaFinanceiro(id, corpo))
  if (recurso === 'etapasFinanceiro' && id && acao === 'reabrir' && metodo === 'POST') return comoBackend(reabrirEtapaFinanceiro(id))

  // As fatias só se leem: o backend as gera e recalcula sozinho (não há POST, PUT nem DELETE de fatia).
  if (recurso === 'rubricasEtapa' && metodo !== 'GET') throw new ApiError(405, 'Method Not Allowed')

  // Os limiares só se gravam em lote, por projeto : não há POST, PUT nem DELETE de um limiar.
  if (recurso === 'limiares' && id === 'projeto' && rota.split('/').filter(Boolean)[3] === 'sincronizar' && metodo === 'PUT')
    return comoBackend(sincronizarLimiaresDoProjeto(acao, corpo))
  if (recurso === 'limiares' && metodo !== 'GET') throw new ApiError(405, 'Method Not Allowed')

  // GET /rubricas/{id}/dados-financeiros e /projetos/{id}/dados-financeiros (FinanceiroService do backend):
  // aprovado, total executado (só deduções ativas e PAGO), saldo e porcentagem executada (2 casas).
  if ((recurso === 'rubricas' || recurso === 'projetos') && id && acao === 'dados-financeiros' && metodo === 'GET') {
    const item = tabelas[recurso].find((x) => x.id === id && x.ativo !== false)
    if (!item) throw naoEncontrado()
    const lido = ler(recurso, item)
    const orcado = Number(item.valorOrcado ?? 0)
    const executado = Number(lido.valorExecutado)
    return comoBackend({
      valorOrcado: orcado,
      totalExecutado: executado,
      saldo: orcado - executado,
      porcentagemExecutada: orcado > 0 ? Math.round((executado / orcado) * 10000) / 100 : 0,
    })
  }

  // GET /logs (logs_router do backend): filtros usuario_id, entidade, entidade_id e acao; mais recentes primeiro.
  if (recurso === 'logs') {
    if (metodo !== 'GET' || id) throw new ApiError(405, 'Method Not Allowed')
    let lista = [...tabelas.logs]
    for (const [param, campo] of [
      ['usuario_id', 'usuarioId'],
      ['entidade', 'entidade'],
      ['entidade_id', 'entidadeId'],
      ['acao', 'acao'],
    ]) {
      if (params.get(param)) lista = lista.filter((l) => l[campo] === params.get(param))
    }
    lista.sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm))
    return fatiar(lista, params)
  }

  // Reativar um registro inativo direto do card (financiadores, projetos e contas).
  if (['financiadores', 'projetos', 'contas'].includes(recurso) && id && acao === 'reativar' && metodo === 'POST')
    return comoBackend(reativarRegistro(recurso, id))

  if (tabelas[recurso]) {
    const resultado = crud(metodo, recurso, id, corpo, params)
    // `senha` nunca fica guardada: vira `senhaHash` (ver ./senhas) ao criar ou editar um usuário, como o
    // UsuarioService real, que gera o hash Bcrypt.
    if (recurso === 'usuarios' && corpo?.senha && resultado?.id) {
      const usuario = tabelas.usuarios.find((u) => u.id === resultado.id)
      usuario.senhaHash = await hashSenha(corpo.senha)
      delete usuario.senha
    }
    return comoBackend(resultado)
  }

  throw new ApiError(404, `Rota inexistente no mock: ${metodo} ${caminho}`)
}
