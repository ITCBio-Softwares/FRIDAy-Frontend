export const conta = {
  titulo: 'Nova Conta',
  recurso: 'contas',
  lista: '/contas',
  ajuda:
    'Conta bancária de quem o dinheiro é — de um financiador, ou da própria ITCBio quando ela executa diretamente. O projeto tem uma conta padrão; a rubrica pode usar outra.',
  campos: [
    { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 200 },
    { chave: 'financiadorId', rotulo: 'Financiador', tipo: 'select', opcoes: 'financiadores', obrigatorio: true },
    { chave: 'banco', rotulo: 'Banco', tipo: 'texto', maxLen: 100 },
    { chave: 'conta', rotulo: 'Conta', tipo: 'texto', maxLen: 30 },
    { chave: 'agencia', rotulo: 'Agência', tipo: 'texto', maxLen: 20 },
    { chave: 'observacao', rotulo: 'Observação', tipo: 'area', maxLen: 255 },
    { chave: 'ativo', rotulo: 'Conta ativa', tipo: 'booleano', padrao: true },
  ],
}
