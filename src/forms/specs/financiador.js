export const financiador = {
  titulo: 'Novo Financiador',
  recurso: 'financiadores',
  lista: '/financiadores',
  ajuda: 'Órgão de fomento ou empresa parceira. Um financiador com projetos vinculados não pode ser inativado.',
  campos: [
    { chave: 'nome', rotulo: 'Nome do financiador', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 150 },
    { chave: 'sigla', rotulo: 'Sigla', tipo: 'texto', maxLen: 50 },
    { chave: 'site', rotulo: 'Site', tipo: 'url', maxLen: 255 },
    { chave: 'logoUrl', rotulo: 'Logo (URL da imagem)', tipo: 'url', maxLen: 500 },
    { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
    { chave: 'ativo', rotulo: 'Financiador ativo', tipo: 'booleano', padrao: true },
  ],
}
