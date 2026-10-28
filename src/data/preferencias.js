// Preferências da pessoa que usa o sistema: tema e validade do token. Quem manda é o Backend (`/usuarios/me/preferencias`
// e `/configuracoes/sistema`, ver context/PreferenciasContext.jsx); o tema também fica copiado no localStorage só para
// o primeiro desenho de quem já está logado (F5) sair no tema certo. A tela de login (e as de quem ainda não entrou) é sempre clara. Os controles ficam no menu do usuário
// (components/PreferenciasDoMenu.jsx).

export const CHAVE_TEMA = 'sigpro:tema'

export const TEMAS = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
]
export const TEMA_PADRAO = 'claro'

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
