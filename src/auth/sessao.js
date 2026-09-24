const CHAVE = 'integrabio_sessao'

export function sessaoAtiva() {
  return localStorage.getItem(CHAVE) === '1'
}

export function iniciarSessao() {
  localStorage.setItem(CHAVE, '1')
}

export function encerrarSessao() {
  localStorage.removeItem(CHAVE)
}
