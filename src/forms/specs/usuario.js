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
    // Só na criação: o e-mail de login passa a receber os alertas do sistema. Depois de criado, só o próprio usuário muda
    // isso (menu do usuário, "Receber alertas por e-mail"), então o campo some na edição.
    {
      chave: 'receberAlertasEmail',
      rotulo: 'Receber alertas por e-mail (orçamento, prazo e pagamento, no e-mail de login)',
      tipo: 'booleano',
      padrao: false,
      mostrarSe: (_d, emEdicao) => !emEdicao,
    },
  ],
}
