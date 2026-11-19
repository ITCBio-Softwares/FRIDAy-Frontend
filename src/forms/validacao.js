import { COORDENADOR_LEGADO } from './auxiliares'
import { fatiasParaPayload } from '../data/divisaoRubrica'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REGEX_MES = /^\d{4}-(0[1-9]|1[0-2])$/

const vazio = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

function urlValida(texto) {
  try {
    const u = new URL(texto)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

// `listas` = listas da API carregadas para os selects (alguns campos só aparecem se elas tiverem itens).
export function campoVisivel(campo, dados, emEdicao, listas = {}) {
  return !campo.mostrarSe || campo.mostrarSe(dados, emEdicao, listas)
}

// Um campo travado na edição (editavelEmEdicao: false) não é validado nem enviado.
export function campoEditavel(campo, emEdicao) {
  return !(emEdicao && campo.editavelEmEdicao === false)
}

function validarCampo(campo, valor, emEdicao) {
  const exigido = campo.obrigatorio === true || (campo.obrigatorio === 'criacao' && !emEdicao)

  if (campo.tipo === 'booleano') return null
  if (campo.tipo === 'divisaoEtapas') return null // a soma é conferida em `validar` do formulário (precisa das etapas)
  if (campo.tipo === 'listaResponsaveis') return null // só se escolhe quem já está no cadastro: não há texto a validar
  if (campo.tipo === 'limiares') {
    // Linha "começada" (algum campo preenchido) exige os 4; uma linha totalmente vazia é descartada em
    // silêncio (igual à listaResponsaveis) — é só o rascunho de quem clicou em "+" e desistiu.
    const linhas = (valor ?? []).filter((l) => l.nome?.trim() || l.valor !== '' || l.carater || l.cor)
    if (linhas.some((l) => !l.carater)) return 'Escolha o caráter de todos os limiares adicionados'
    if (linhas.some((l) => l.valor === '' || l.valor == null || Number.isNaN(Number(l.valor))))
      return 'Informe o valor de todos os limiares adicionados'
    if (linhas.some((l) => !l.nome?.trim())) return 'Informe o nome de todos os limiares adicionados'
    if (linhas.some((l) => !l.cor)) return 'Escolha a cor de todos os limiares adicionados'
    const foraDoIntervalo = linhas.find((l) => {
      const n = Number(l.valor)
      return l.carater === 'FINANCEIRO' ? n < 0 || n > 100 : n < 1
    })
    if (foraDoIntervalo) return foraDoIntervalo.carater === 'FINANCEIRO' ? 'O valor deve estar entre 0 e 100' : 'O valor mínimo é 1'
    return null
  }
  if (campo.tipo === 'itensDeducao') {
    const linhas = (valor ?? []).filter((l) => l.tipo || l.descricao?.trim() || l.valor !== '')
    if (linhas.length === 0) return exigido ? 'Adicione pelo menos um item' : null
    if (linhas.some((l) => !l.tipo)) return 'Escolha o tipo de todos os itens adicionados'
    if (linhas.some((l) => !l.descricao?.trim())) return 'Informe a descrição de todos os itens adicionados'
    if (linhas.some((l) => l.valor === '' || l.valor == null || Number(l.valor) <= 0))
      return 'Informe um valor maior que zero em todos os itens'
    return null
  }
  if (campo.tipo === 'etapasFinanceiroProjeto') {
    // Sem nenhuma linha preenchida, tudo bem: o projeto nasce com a Etapa Única automática. Linha
    // "começada" (algum campo preenchido) exige os 4 — mesma regra de "rascunho descartado" de `limiares`.
    const linhas = (valor ?? []).filter((l) => l.numero || l.dataInicio || l.dataFim || l.valorDistribuido)
    if (linhas.some((l) => !l.numero)) return 'Informe o número de todas as etapas adicionadas'
    if (linhas.some((l) => !l.dataInicio || !l.dataFim)) return 'Informe o início e o término de todas as etapas adicionadas'
    if (linhas.some((l) => l.dataFim < l.dataInicio)) return 'O término de uma etapa não pode ser antes do início dela'
    if (linhas.some((l) => l.valorDistribuido === '' || l.valorDistribuido == null || Number(l.valorDistribuido) <= 0))
      return 'Informe um valor distribuído maior que zero em todas as etapas'
    return null
  }
  if (vazio(typeof valor === 'string' ? valor.trim() : valor)) return exigido ? 'Campo obrigatório' : null

  if (typeof valor === 'string') {
    const texto = valor.trim()
    // O tamanho mínimo da senha entra na mensagem única da regra do backend, mais abaixo (diz tudo o que falta de uma vez).
    if (campo.minLen && campo.tipo !== 'senha' && texto.length < campo.minLen) return `Use pelo menos ${campo.minLen} caracteres`
    if (campo.maxLen && texto.length > campo.maxLen) return `Use no máximo ${campo.maxLen} caracteres`
  }

  if (campo.tipo === 'senha') {
    // Regra do backend (validar_formato_senha): 8+ caracteres, 1 maiúscula, 1 minúscula e 1 número.
    const faltas = []
    if (valor.length < (campo.minLen ?? 8)) faltas.push(`${campo.minLen ?? 8}+ caracteres`)
    if (!/[A-Z]/.test(valor)) faltas.push('1 letra maiúscula')
    if (!/[a-z]/.test(valor)) faltas.push('1 letra minúscula')
    if (!/\d/.test(valor)) faltas.push('1 número')
    if (faltas.length > 0) return `A senha precisa ter ${faltas.join(', ')}`
  }
  if (campo.tipo === 'email' && !REGEX_EMAIL.test(valor.trim())) return 'Informe um e-mail válido'
  if (campo.tipo === 'url' && !urlValida(valor.trim())) return 'Informe uma URL completa, começando com http:// ou https://'
  if (campo.tipo === 'mes' && !REGEX_MES.test(valor)) return 'Informe o mês no formato AAAA-MM'

  if (campo.tipo === 'float' || campo.tipo === 'inteiro') {
    const n = Number(valor)
    if (Number.isNaN(n)) return 'Informe um número'
    if (campo.tipo === 'inteiro' && !Number.isInteger(n)) return 'Informe um número inteiro'
    if (campo.positivo && n <= 0) return 'O valor deve ser maior que zero'
    if (campo.min !== undefined && n < campo.min) return campo.min === 0 ? 'O valor não pode ser negativo' : `O valor mínimo é ${campo.min}`
    if (campo.max !== undefined && n > campo.max) return `O valor máximo é ${campo.max}`
  }
  return null
}

// Devolve { chave: mensagem } — objeto vazio quando está tudo certo.
export function validarFormulario(spec, dados, emEdicao, listas = {}) {
  const erros = {}
  for (const campo of spec.campos) {
    if (!campoVisivel(campo, dados, emEdicao, listas) || !campoEditavel(campo, emEdicao)) continue
    const erro = validarCampo(campo, dados[campo.chave], emEdicao)
    if (erro) erros[campo.chave] = erro
  }
  const cruzados = spec.validar ? spec.validar(dados, listas) : {}
  for (const [chave, mensagem] of Object.entries(cruzados)) {
    if (!erros[chave]) erros[chave] = mensagem
  }
  return erros
}

// Converte o estado do formulário (tudo string) no objeto enviado à API:
// números viram Number, campos vazios viram null (ao editar) ou são omitidos (ao criar),
// campos ocultos/travados ficam de fora.
export function montarPayload(spec, dados, emEdicao, listas = {}) {
  const payload = {}
  for (const campo of spec.campos) {
    if (!campoVisivel(campo, dados, emEdicao, listas) || !campoEditavel(campo, emEdicao)) continue
    // Nunca são campos de verdade do recurso: `limiares` vira POST /limiares à parte, depois que o recurso
    // salvar (ver criarLimiaresNovos em PaginaFormulario.jsx); `etapasFinanceiroProjeto` vira POST
    // /etapas-financeiro à parte do mesmo jeito (ver criarEtapasFinanceiro).
    if (campo.tipo === 'limiares' || campo.tipo === 'etapasFinanceiroProjeto') continue
    // A divisão da rubrica entre as etapas vira `fatias` (manual) ou `redistribuicaoAutomatica` (voltar ao automático).
    if (campo.tipo === 'divisaoEtapas') {
      if (dados[campo.chave]?.manual) payload.fatias = fatiasParaPayload(dados[campo.chave])
      else if (emEdicao && (listas.rubricasEtapa ?? []).some((f) => f.rubricaId === dados.id && f.ajustadoManualmente))
        payload.redistribuicaoAutomatica = true
      continue
    }
    const bruto = dados[campo.chave]
    let valor

    if (campo.tipo === 'booleano') {
      valor = !!bruto
    } else if (campo.tipo === 'listaResponsaveis') {
      // Só os ids dos responsáveis escolhidos vão para o backend (`responsaveis_ids`).
      valor = (bruto ?? []).map((l) => l.id)
      if (!emEdicao && valor.length === 0) valor = undefined
    } else if (campo.tipo === 'responsavel' && bruto === COORDENADOR_LEGADO) {
      valor = undefined // coordenador antigo só em texto, sem mexer: não manda `coordenadorId`
    } else if (campo.tipo === 'itensDeducao') {
      // Só tipo/descrição/valor vão pro backend; linhas em branco (ninguém preencheu nada) são descartadas.
      valor = (bruto ?? [])
        .filter((l) => l.tipo || l.descricao?.trim() || l.valor !== '')
        .map((l) => ({ tipo: l.tipo, descricao: l.descricao?.trim() ?? '', valor: Number(l.valor) || 0 }))
    } else if (vazio(typeof bruto === 'string' ? bruto.trim() : bruto)) {
      valor = emEdicao ? null : undefined
    } else if (campo.tipo === 'float' || campo.tipo === 'inteiro') {
      valor = Number(bruto)
    } else if (typeof bruto === 'string') {
      valor = bruto.trim()
    } else {
      valor = bruto
    }
    if (valor !== undefined) payload[campo.chave] = valor
  }
  return spec.paraPayload ? spec.paraPayload(payload, emEdicao, listas) : payload
}
