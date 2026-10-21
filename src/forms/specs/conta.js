export const conta = {
  titulo: 'Nova Conta',
  recurso: 'contas',
  lista: '/contas',
  ajuda: 'Conta bancária de quem o dinheiro é — de um financiador, ou da própria ITCBio quando ela executa diretamente. O projeto tem uma conta padrão; a rubrica pode usar outra.',
  campos: [
    { chave: 'financiadorId', rotulo: 'Financiador', tipo: 'select', opcoes: 'financiadores', obrigatorio: true },
    { chave: 'nome', rotulo: 'Nome da conta', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 200 },
    { chave: 'identificador', rotulo: 'Identificador (banco, agência, número, característica...)', tipo: 'texto', maxLen: 200 },
    { chave: 'descricao', rotulo: 'Descrição', tipo: 'area', maxLen: 255 },
    { chave: 'ativo', rotulo: 'Conta ativa', tipo: 'booleano', padrao: true },
  ],
}
