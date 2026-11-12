import { formatarData, hojeLocal } from '../data/formatadores'
import { arredondarCentavos } from '../data/financeiro'

export const hoje = hojeLocal

export function ordemDeDatas(d, inicio, fim, mensagem) {
  return d[inicio] && d[fim] && d[fim] < d[inicio] ? { [fim]: mensagem } : {}
}

// Mesmas regras de datas que o backend aplica ao sincronizar as etapas (EtapaFinanceiroSincronizador): cada etapa
// fica dentro da vigência do projeto e começa depois do término da anterior (ordenadas pelo número). Devolve a
// mensagem do primeiro problema ou `null`.
function validarVigenciaDasEtapas(projeto, linhas) {
  const ordenadas = [...linhas].sort((a, b) => Number(a.numero) - Number(b.numero))
  for (const [i, etapa] of ordenadas.entries()) {
    const n = etapa.numero
    if (etapa.dataInicio && projeto.dataInicio && etapa.dataInicio < projeto.dataInicio) {
      return `O início da etapa ${n} (${formatarData(etapa.dataInicio)}) não pode ser anterior ao início da vigência do projeto (${formatarData(projeto.dataInicio)}).`
    }
    if (etapa.dataFim && projeto.dataFim && etapa.dataFim > projeto.dataFim) {
      return `O término da etapa ${n} (${formatarData(etapa.dataFim)}) não pode ser posterior ao término da vigência do projeto (${formatarData(projeto.dataFim)}).`
    }
    const anterior = ordenadas[i - 1]
    if (anterior?.dataFim && etapa.dataInicio && etapa.dataInicio < anterior.dataFim) {
      return `O início da etapa ${n} (${formatarData(etapa.dataInicio)}) não pode ser anterior ao término da etapa anterior ${anterior.numero} (${formatarData(anterior.dataFim)}).`
    }
  }
  return null
}

// Restrição de integridade do modelo de etapas financeiras: a soma do que cada etapa recebe do financiador
// tem que fechar com o valor aprovado do projeto —
// diferente do "Saldo a alocar" das rubricas, que é só um aviso, não bloqueia. Sem nenhuma etapa
// preenchida, não valida nada aqui: o projeto nasce com a Etapa Única automática.
export function validarEtapasFinanceiro(d) {
  const linhas = (d.etapasFinanceiro ?? []).filter((l) => l.numero || l.dataInicio || l.dataFim || l.valorDistribuido)
  if (linhas.length === 0) return {}
  const numeros = linhas.map((l) => Number(l.numero))
  if (numeros.some((n) => !Number.isInteger(n) || n < 1) || new Set(numeros).size !== numeros.length) {
    return { etapasFinanceiro: 'Cada etapa precisa de um número (ordem) inteiro e diferente das outras.' }
  }
  if (linhas.some((l) => l.dataInicio && l.dataFim && l.dataFim < l.dataInicio)) {
    return { etapasFinanceiro: 'O término de uma etapa não pode ser antes do início.' }
  }
  const erroDeVigencia = validarVigenciaDasEtapas(d, linhas)
  if (erroDeVigencia) return { etapasFinanceiro: erroDeVigencia }
  const soma = linhas.reduce((s, l) => s + (Number(l.valorDistribuido) || 0), 0)
  const diferenca = arredondarCentavos((Number(d.valorOrcado) || 0) - soma)
  return diferenca !== 0
    ? {
        etapasFinanceiro: `A soma das etapas (${soma.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) precisa ser igual ao valor aprovado do projeto.`,
      }
    : {}
}

// Linhas do campo de etapas ao editar um projeto: as etapas que ele já tem. Uma única etapa que ainda acompanha o
// valor aprovado (a "Etapa Única" automática, não encerrada) não vira linha — o campo vazio já a representa.
export function linhasDasEtapas(projeto, etapasFinanceiro) {
  const doProjeto = (etapasFinanceiro ?? []).filter((e) => e.projetoId === projeto.id).sort((a, b) => a.numero - b.numero)
  if (doProjeto.length === 0) return []
  if (
    doProjeto.length === 1 &&
    doProjeto[0].status !== 'encerrada' &&
    Number(doProjeto[0].valorDistribuido) === Number(projeto.valorOrcado)
  )
    return []
  return doProjeto.map((e) => ({
    id: e.id,
    numero: e.numero,
    dataInicio: e.dataInicio ?? '',
    dataFim: e.dataFim ?? '',
    valorDistribuido: String(e.valorDistribuido ?? ''),
    status: e.status,
  }))
}

// Marca um valor de select em cascata com o tipo de elemento que ele representa (ex.: "META:abc123"),
// usado pelos campos `elementoRelacionado` do limiar — meta, etapa e produto são UUIDs no mesmo formato,
// então o valor sozinho não diz de qual tabela veio. Ver FORM_SPECS.limiar.
export const marcarElemento = (tipo, id) => `${tipo}:${id}`
export function desmarcarElemento(v) {
  if (!v) return null
  const i = v.indexOf(':')
  return { tipo: v.slice(0, i), id: v.slice(i + 1) }
}

// Projeto antigo que só tem o `coordenador` em texto (sem `coordenadorId`): o campo mostra esse nome como opção e, se
// ficar assim, a edição não manda `coordenadorId` (o backend limparia o texto ao receber `null`).
export const COORDENADOR_LEGADO = '__coordenador_texto__'
