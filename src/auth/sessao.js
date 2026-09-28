const CHAVE_SESSAO = 'integrabio_sessao'
const CHAVE_TOKEN = 'integrabio_token'

export function sessaoAtiva() {
  return localStorage.getItem(CHAVE_SESSAO) === '1'
}

export function obterToken() {
  return localStorage.getItem(CHAVE_TOKEN)
}

// token é opcional: enquanto não existir POST /auth/login no backend, iniciarSessao()
// continua marcando a sessão sem token nenhum. Quando a rota existir, passar o token
// recebido aqui já faz o client.js anexar Authorization em toda chamada.
export function iniciarSessao(token = null) {
  localStorage.setItem(CHAVE_SESSAO, '1')
  if (token) {
    localStorage.setItem(CHAVE_TOKEN, token)
  }
}

export function encerrarSessao() {
  localStorage.removeItem(CHAVE_SESSAO)
  localStorage.removeItem(CHAVE_TOKEN)
}
