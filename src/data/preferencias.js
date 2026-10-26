// Preferências da pessoa que usa o sistema, guardadas no navegador (localStorage): tema e validade do token.
// O backend ainda não tem onde guardar isso (ver docs/CONFIGURACOES.md); quando tiver, a validade deixa de ser
// só local. Os controles ficam no menu do usuário (components/PreferenciasDoMenu.jsx).

export const CHAVE_TEMA = 'sigpro:tema'
export const CHAVE_HORAS_TOKEN = 'sigpro:horas-token'

export const TEMAS = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
]
export const TEMA_PADRAO = 'claro'

// O padrão (9 h) é o ACCESS_TOKEN_EXPIRE_MINUTES = 540 do backend.
export const HORAS_TOKEN_PADRAO = 9
export const HORAS_TOKEN_MIN = 1
export const HORAS_TOKEN_MAX = 168 // uma semana

function ler(chave) {
  try {
    return localStorage.getItem(chave)
  } catch {
    return null
  }
}

function gravar(chave, valor) {
  try {
    localStorage.setItem(chave, String(valor))
  } catch {
    // Armazenamento bloqueado ou cheio: vale nesta sessão, só não sobrevive ao F5.
  }
}

export const temaValido = (tema) => TEMAS.some((t) => t.valor === tema)

export function lerTema() {
  const salvo = ler(CHAVE_TEMA)
  return temaValido(salvo) ? salvo : TEMA_PADRAO
}

export const gravarTema = (tema) => gravar(CHAVE_TEMA, tema)

// Mensagem de erro ou null. Aceita só horas inteiras entre o mínimo e o máximo.
export function validarHorasToken(valor) {
  const texto = String(valor ?? '').trim()
  if (texto === '') return 'Informe a quantidade de horas'
  const n = Number(texto)
  if (!Number.isInteger(n)) return 'Informe um número inteiro de horas'
  if (n < HORAS_TOKEN_MIN) return `O mínimo é ${HORAS_TOKEN_MIN} hora`
  if (n > HORAS_TOKEN_MAX) return `O máximo é ${HORAS_TOKEN_MAX} horas (7 dias)`
  return null
}

export function lerHorasToken() {
  const salvo = ler(CHAVE_HORAS_TOKEN)
  return salvo !== null && validarHorasToken(salvo) === null ? Number(salvo) : HORAS_TOKEN_PADRAO
}

export const gravarHorasToken = (horas) => gravar(CHAVE_HORAS_TOKEN, horas)
