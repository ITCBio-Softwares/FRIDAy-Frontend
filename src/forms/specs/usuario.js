// A instituição executora do projeto é um enum fixo (ITCBIO, UFPE): não há cadastro nem formulário para ela.
export const usuario = {
  titulo: 'Novo Usuário',
  recurso: 'usuarios',
  lista: '/usuarios',
  ajuda: 'Conta de acesso ao sistema. Contas não são apagadas (para preservar a trilha de auditoria): use "Inativar" na lista.',
  excluir: false,
  campos: [
    { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 150 },
    { chave: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true },
    {
      chave: 'senha',
      rotulo: 'Senha',
      tipo: 'senha',
      obrigatorio: 'criacao',
      minLen: 8,
      maxLen: 100,
      mostrarSe: (_d, emEdicao) => !emEdicao,
    },
  ],
}
