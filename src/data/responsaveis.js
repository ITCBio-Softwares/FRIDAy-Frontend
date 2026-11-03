// Regras do cadastro de responsáveis (`/responsaveis` do Backend), espelhadas aqui só para avisar antes de enviar:
// nome de 2 a 150 caracteres, e-mail válido de até 255 e único (ou, sem e-mail, nome único). Quem decide é o Backend.

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const LIMITE_NOME = 150
export const LIMITE_EMAIL = 255

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

// Duas pessoas são a mesma quando têm o mesmo e-mail; sem e-mail, quando têm o mesmo nome (sem acento nem caixa).
export function chaveDoResponsavel({ nome, email }) {
  const mail = (email ?? '').trim().toLowerCase()
  return mail ? `email:${mail}` : `nome:${semAcento((nome ?? '').trim().toLowerCase())}`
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
