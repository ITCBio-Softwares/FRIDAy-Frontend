const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REGEX_MES = /^\d{4}-(0[1-9]|1[0-2])$/

const vazio = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

function urlValida(texto) {
  try {
    const u = new URL(texto)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

// `listas` = listas da API carregadas para os selects (alguns campos só aparecem se elas tiverem itens).
export function campoVisivel(campo, dados, emEdicao, listas = {}) {
  return !campo.mostrarSe || campo.mostrarSe(dados, emEdicao, listas)
}

// Um campo travado na edição (editavelEmEdicao: false) não é validado nem enviado.
export function campoEditavel(campo, emEdicao) {
  return !(emEdicao && campo.editavelEmEdicao === false)
}

function validarCampo(campo, valor, emEdicao) {
  const exigido = campo.obrigatorio === true || (campo.obrigatorio === 'criacao' && !emEdicao)

  if (campo.tipo === 'booleano') return null
  if (campo.tipo === 'listaResponsaveis') {
    const linhas = (valor ?? []).filter((l) => l.nome?.trim() || l.email?.trim())
    if (linhas.some((l) => !l.nome?.trim())) return 'Informe o nome de todos os responsáveis adicionados'
    const comEmail = linhas.find((l) => l.email?.trim() && !REGEX_EMAIL.test(l.email.trim()))
    if (comEmail) return `E-mail inválido: ${comEmail.email}`
    return null
  }
  if (vazio(typeof valor === 'string' ? valor.trim() : valor)) return exigido ? 'Campo obrigatório' : null

  if (typeof valor === 'string') {
    const texto = valor.trim()
    if (campo.minLen && texto.length < campo.minLen) return `Use pelo menos ${campo.minLen} caracteres`
    if (campo.maxLen && texto.length > campo.maxLen) return `Use no máximo ${campo.maxLen} caracteres`
  }

  if (campo.tipo === 'senha') {
    // Regra do backend (validar_formato_senha): 8+ caracteres, 1 maiúscula, 1 minúscula e 1 número.
    const faltas = []
    if (!/[A-Z]/.test(valor)) faltas.push('1 letra maiúscula')
    if (!/[a-z]/.test(valor)) faltas.push('1 letra minúscula')
    if (!/\d/.test(valor)) faltas.push('1 número')
    if (faltas.length > 0) return `A senha precisa ter ${faltas.join(', ')}`
  }
  if (campo.tipo === 'email' && !REGEX_EMAIL.test(valor.trim())) return 'Informe um e-mail válido'
  if (campo.tipo === 'url' && !urlValida(valor.trim())) return 'Informe uma URL completa, começando com http:// ou https://'
  if (campo.tipo === 'mes' && !REGEX_MES.test(valor)) return 'Informe o mês no formato AAAA-MM'

  if (campo.tipo === 'float' || campo.tipo === 'inteiro') {
    const n = Number(valor)
    if (Number.isNaN(n)) return 'Informe um número'
    if (campo.tipo === 'inteiro' && !Number.isInteger(n)) return 'Informe um número inteiro'
    if (campo.positivo && n <= 0) return 'O valor deve ser maior que zero'
    if (campo.min !== undefined && n < campo.min) return campo.min === 0 ? 'O valor não pode ser negativo' : `O valor mínimo é ${campo.min}`
    if (campo.max !== undefined && n > campo.max) return `O valor máximo é ${campo.max}`
  }
  return null
}

// Devolve { chave: mensagem } — objeto vazio quando está tudo certo.
export function validarFormulario(spec, dados, emEdicao, listas = {}) {
  const erros = {}
  for (const campo of spec.campos) {
    if (!campoVisivel(campo, dados, emEdicao, listas) || !campoEditavel(campo, emEdicao)) continue
    const erro = validarCampo(campo, dados[campo.chave], emEdicao)
    if (erro) erros[campo.chave] = erro
  }
  const cruzados = spec.validar ? spec.validar(dados) : {}
  for (const [chave, mensagem] of Object.entries(cruzados)) {
    if (!erros[chave]) erros[chave] = mensagem
  }
  return erros
}

// Converte o estado do formulário (tudo string) no objeto enviado à API:
// números viram Number, campos vazios viram null (ao editar) ou são omitidos (ao criar),
// campos ocultos/travados ficam de fora.
export function montarPayload(spec, dados, emEdicao, listas = {}) {
  const payload = {}
  for (const campo of spec.campos) {
    if (!campoVisivel(campo, dados, emEdicao, listas) || !campoEditavel(campo, emEdicao)) continue
    const bruto = dados[campo.chave]
    let valor

    if (campo.tipo === 'booleano') {
      valor = !!bruto
    } else if (campo.tipo === 'listaResponsaveis') {
      // Só nome e e-mail vão pro backend (ResponsavelCreate) — id/etapaId/timestamps, se vierem do registro
      // carregado pra edição, ficam de fora. Linhas em branco (nenhum campo preenchido) são descartadas.
      const linhas = (bruto ?? [])
        .filter((l) => l.nome?.trim() || l.email?.trim())
        .map((l) => ({ nome: l.nome.trim(), email: l.email?.trim() || null }))
      valor = emEdicao || linhas.length > 0 ? linhas : undefined
    } else if (vazio(typeof bruto === 'string' ? bruto.trim() : bruto)) {
      valor = emEdicao ? null : undefined
    } else if (campo.tipo === 'float' || campo.tipo === 'inteiro') {
      valor = Number(bruto)
    } else if (typeof bruto === 'string') {
      valor = bruto.trim()
    } else {
      valor = bruto
    }
    if (valor !== undefined) payload[campo.chave] = valor
  }
  return spec.paraPayload ? spec.paraPayload(payload, emEdicao) : payload
}
