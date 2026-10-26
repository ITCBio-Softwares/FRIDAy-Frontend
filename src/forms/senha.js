import { validarFormulario } from './validacao'

// Regra de senha do backend (validar_formato_senha), a mesma do formulário de usuário, para as telas de
// login que pedem uma senha nova (primeiro acesso e redefinição). Devolve a mensagem de erro ou ''.
const SPEC_SENHA = { campos: [{ chave: 'senha', rotulo: 'Senha', tipo: 'senha', obrigatorio: true }] }

export function erroDeNovaSenha(senha, confirmacao) {
  const erro = validarFormulario(SPEC_SENHA, { senha }, false).senha
  if (erro) return erro
  return senha === confirmacao ? '' : 'As senhas não são iguais.'
}
