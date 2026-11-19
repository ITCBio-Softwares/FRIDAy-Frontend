import { ApiError } from '../client'
import { achar, tabelas } from './crud'

// Alertas da pessoa logada, como o AlertasUsuarioService do backend. Canais: e-mail (padrão desligado) e sistema (sino e janela de
// alertas; padrão ligado), cada um liga e desliga sozinho. Projetos (valem para os dois canais): todos (padrão) ou só os marcados.
// O estado fica no próprio usuário do mock: receberAlertasEmail, receberAlertasSistema, todosOsProjetos e projetosAlertas.
export const canais = (u) => ({
  receberAlertasEmail: u.receberAlertasEmail === true,
  receberAlertasSistema: u.receberAlertasSistema !== false,
  todosOsProjetos: u.todosOsProjetos !== false,
})
const ligado = (u) => canais(u).receberAlertasEmail || canais(u).receberAlertasSistema

// Projetos cujas notificações aparecem no sistema para a pessoa: null = todos; [] = nenhum.
export function projetosDoSistema(u) {
  const c = canais(u)
  if (!c.receberAlertasSistema) return []
  return c.todosOsProjetos ? null : (u.projetosAlertas ?? [])
}

// `GET /notificacoes` respeita o canal sistema e os projetos da pessoa logada.
export function filtrarNotificacoes(lista, u) {
  const permitidos = projetosDoSistema(u)
  if (permitidos === null) return lista
  const projetoDe = (n) => tabelas.limiares.find((l) => l.id === n.limiarId)?.projetoId
  return lista.filter((n) => permitidos.includes(projetoDe(n)))
}

export function definirPreferenciasDeAlertas(u, corpo) {
  for (const chave of ['receberAlertasEmail', 'receberAlertasSistema', 'todosOsProjetos']) {
    if (corpo?.[chave] != null && typeof corpo[chave] !== 'boolean')
      throw new ApiError(422, 'Alguns campos estão inválidos.', { [chave]: 'Input should be a valid boolean' })
  }
  if (corpo?.receberAlertasEmail != null) u.receberAlertasEmail = corpo.receberAlertasEmail
  if (corpo?.receberAlertasSistema != null) u.receberAlertasSistema = corpo.receberAlertasSistema
  if (corpo?.todosOsProjetos != null) u.todosOsProjetos = corpo.todosOsProjetos
}

// `GET`/`PUT /projetos/{id}/alertas/me`. Ligar sem nenhum canal liga o sistema e passa a receber só deste projeto; ligar com todos
// os projetos já recebe; desligar quando recebia de todos passa a escolher e deixa marcados os outros projetos ativos; desligar
// escolhendo só tira a marca.
export function alertasDoProjeto(u, projetoId, metodo, corpo) {
  const projeto = achar('projetos', projetoId)
  if (!projeto || projeto.ativo === false) throw new ApiError(404, 'Projeto não encontrado.')
  u.projetosAlertas ??= []
  const estado = () => ({
    notificar: ligado(u) && (canais(u).todosOsProjetos || u.projetosAlertas.includes(projetoId)),
    ...canais(u),
  })
  if (metodo === 'GET') return estado()
  if (typeof corpo?.notificar !== 'boolean') throw new ApiError(422, 'Alguns campos estão inválidos.', { notificar: 'Field required' })
  if (corpo.notificar && !ligado(u)) {
    u.receberAlertasSistema = true
    u.todosOsProjetos = false
    if (!u.projetosAlertas.includes(projetoId)) u.projetosAlertas.push(projetoId)
  } else if (ligado(u)) {
    if (corpo.notificar) {
      if (!canais(u).todosOsProjetos && !u.projetosAlertas.includes(projetoId)) u.projetosAlertas.push(projetoId)
    } else if (canais(u).todosOsProjetos) {
      u.todosOsProjetos = false
      const outros = tabelas.projetos.filter((p) => p.ativo !== false && p.id !== projetoId).map((p) => p.id)
      u.projetosAlertas = [...new Set([...u.projetosAlertas, ...outros])].filter((p) => p !== projetoId)
    } else {
      u.projetosAlertas = u.projetosAlertas.filter((p) => p !== projetoId)
    }
  }
  return estado()
}
