import writeExcelFile from 'write-excel-file/browser'

// Geração e download de XLSX no cliente, usado pelas telas que exportam a lista filtrada (Usuários,
// Financiadores, Projetos, Consulta de Lançamentos). Sem dependência de backend.
export function gerarPlanilha(linhas) {
  return writeExcelFile(linhas).toBlob()
}

// Um arquivo com várias planilhas (abas), cada uma com suas próprias linhas (mesmo formato de `gerarPlanilha`).
export function gerarPlanilhaComAbas(abas) {
  return writeExcelFile(abas.map(({ nome, linhas }) => ({ data: linhas, sheet: nome }))).toBlob()
}

export function salvarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}
