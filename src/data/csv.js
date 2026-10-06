// Geração e download de CSV no cliente, usado pelas telas que exportam a lista filtrada (Usuários,
// Financiadores, Projetos, Consulta de Deduções). Sem dependência de backend: `;` como separador e BOM
// no início para o Excel abrir acentos corretamente.
const aspasCsv = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`

export function gerarCsv(linhas) {
  return new Blob(['﻿' + linhas.map((l) => l.map(aspasCsv).join(';')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
}

export function salvarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}
