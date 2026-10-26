// Sessão de quem está logado: { token, usuario }, guardada no localStorage para sobreviver a um F5.
// Fica em api/ porque o client.js precisa do token em toda chamada e o AuthContext (React) é quem manda nela.
const CHAVE_SESSAO = 'sigpro_sessao'

// Sem localStorage (aba anônima bloqueada, ambiente sem navegador), a sessão vale só em memória, até o F5.
let emMemoria = null
const armazenamento = () => (typeof localStorage === 'undefined' ? null : localStorage)

export function lerSessao() {
  try {
    const guardado = armazenamento()
    if (!guardado) return emMemoria
    const bruto = guardado.getItem(CHAVE_SESSAO)
    const sessao = bruto ? JSON.parse(bruto) : null
    // Só vale uma sessão com token e usuário identificado; qualquer outra coisa guardada (lixo, versão antiga) conta como sem login.
    return typeof sessao?.token === 'string' && sessao.token && sessao.usuario?.id ? sessao : null
  } catch {
    return emMemoria
  }
}

export function gravarSessao(sessao) {
  emMemoria = sessao
  try {
    if (sessao) armazenamento()?.setItem(CHAVE_SESSAO, JSON.stringify(sessao))
    else armazenamento()?.removeItem(CHAVE_SESSAO)
  } catch {
    // localStorage pode estar bloqueado: a sessão só não sobrevive a um F5.
  }
}

export const tokenAtual = () => lerSessao()?.token ?? null

// O backend responde 401 quando o token expira (ou o usuário some): o client avisa por aqui e o AuthContext
// derruba a sessão, o que leva a pessoa de volta ao login.
const ouvintes = new Set()
export function aoExpirarSessao(funcao) {
  ouvintes.add(funcao)
  return () => ouvintes.delete(funcao)
}
export const avisarSessaoExpirada = () => ouvintes.forEach((f) => f())
