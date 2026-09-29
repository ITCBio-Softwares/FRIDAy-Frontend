import { FORM_SPECS } from './formSpecs'

// Cada formulário tem duas telas com URL própria (funcionam com F5 e link direto):
//   /{recurso}/novo?campo=valor   cria; os parâmetros pré-preenchem campos (ex.: /rubricas/novo?projetoId=p1)
//   /{recurso}/{id}/editar        edita o registro carregado da API
export const caminhoNovo = (chave, prefill = {}) => {
  const params = new URLSearchParams()
  for (const [campo, valor] of Object.entries(prefill)) {
    if (['string', 'number', 'boolean'].includes(typeof valor)) params.set(campo, String(valor))
  }
  const consulta = params.toString()
  return `/${FORM_SPECS[chave].recurso}/novo${consulta ? `?${consulta}` : ''}`
}

export const caminhoEdicao = (chave, id) => `/${FORM_SPECS[chave].recurso}/${id}/editar`

// Lê os campos de uma URL de criação, aceitando só os que existem no formulário.
// Números e booleanos chegam como texto na URL e voltam ao tipo do campo.
export function prefillDaUrl(spec, params) {
  const valores = {}
  for (const campo of spec.campos) {
    if (!params.has(campo.chave)) continue
    const bruto = params.get(campo.chave)
    valores[campo.chave] = campo.tipo === 'booleano' ? bruto === 'true' : bruto
  }
  return valores
}
