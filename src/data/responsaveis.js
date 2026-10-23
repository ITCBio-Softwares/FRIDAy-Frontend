// Cadastro de responsáveis (pessoas com nome e e-mail) que alimenta a escolha do responsável de uma etapa e do
// coordenador de um projeto. O backend ainda não tem esse cadastro global (a tabela `responsaveis` dele é por
// etapa), então a lista fica no navegador, em localStorage; o que vai para a API continua sendo só o nome
// (`coordenador`) ou a lista `{ nome, email }` da etapa, como antes.

export const CHAVE_RESPONSAVEIS = 'sigpro:responsaveis'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const LIMITE_NOME = 150
export const LIMITE_EMAIL = 255

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

// Duas pessoas são a mesma quando têm o mesmo e-mail; sem e-mail, quando têm o mesmo nome (sem acento nem caixa).
export function chaveDoResponsavel({ nome, email }) {
  const mail = (email ?? '').trim().toLowerCase()
  return mail ? `email:${mail}` : `nome:${semAcento((nome ?? '').trim().toLowerCase())}`
}

export const ordenarResponsaveis = (lista) => [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

export function novoId() {
  return globalThis.crypto?.randomUUID?.() ?? `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function lerResponsaveis() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE_RESPONSAVEIS) ?? '[]')
    if (!Array.isArray(bruto)) return []
    return bruto
      .filter((r) => r && typeof r.nome === 'string' && r.nome.trim())
      .map((r) => ({
        id: r.id ?? novoId(),
        nome: r.nome.trim(),
        email: typeof r.email === 'string' && r.email.trim() ? r.email.trim() : '',
      }))
  } catch {
    return []
  }
}

export function gravarResponsaveis(lista) {
  try {
    localStorage.setItem(CHAVE_RESPONSAVEIS, JSON.stringify(lista))
  } catch {
    // Armazenamento bloqueado ou cheio: a lista continua valendo nesta sessão, só não sobrevive ao F5.
  }
}

// Erros por campo (`{ nome, email }`) de um responsável que vai entrar na `lista`. `idIgnorado` é o da própria
// pessoa, ao editar. Objeto vazio = válido.
export function validarResponsavel({ nome, email }, lista, idIgnorado = null) {
  const erros = {}
  const nomeLimpo = (nome ?? '').trim()
  const emailLimpo = (email ?? '').trim()

  if (!nomeLimpo) erros.nome = 'Informe o nome'
  else if (nomeLimpo.length < 2) erros.nome = 'Use pelo menos 2 caracteres'
  else if (nomeLimpo.length > LIMITE_NOME) erros.nome = `Use no máximo ${LIMITE_NOME} caracteres`

  if (emailLimpo && !REGEX_EMAIL.test(emailLimpo)) erros.email = 'Informe um e-mail válido'
  else if (emailLimpo.length > LIMITE_EMAIL) erros.email = `Use no máximo ${LIMITE_EMAIL} caracteres`

  if (Object.keys(erros).length === 0) {
    const chave = chaveDoResponsavel({ nome: nomeLimpo, email: emailLimpo })
    const repetido = lista.some((r) => r.id !== idIgnorado && chaveDoResponsavel(r) === chave)
    if (repetido)
      erros[emailLimpo ? 'email' : 'nome'] = emailLimpo ? 'Este e-mail já está cadastrado' : 'Já existe um responsável com este nome'
  }
  return erros
}
