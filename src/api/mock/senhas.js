// Hash de senha do backend falso: SHA-256 (Web Crypto, já disponível no browser e no jsdom dos testes) com uma
// "pimenta" fixa. NÃO é segurança de verdade (o backend real usa bcrypt com salt por usuário, ver
// src/core/security.py no repositório irmão): só evita guardar a senha em texto puro na memória do mock.
// As senhas em texto claro dos usuários do mock estão em docs/SENHAS_MOCK.md, nunca no código.
const PIMENTA_MOCK = 'sigpro-mock-pimenta-v1'

export async function hashSenha(senha) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${senha}:${PIMENTA_MOCK}`))
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export const verificarSenha = async (senha, hash) => hash != null && (await hashSenha(senha)) === hash
