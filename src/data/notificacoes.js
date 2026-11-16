import { caraterEmDias } from './limiares'
import { formatarMoeda, rotuloEtapa, rotuloMeta, rotuloProjeto } from './formatadores'

// Notificações de limiar (backend: /notificacoes). O backend guarda só a configuração de disparo
// (intervalo em dias, último envio, resolvida) e NÃO guarda quem já viu: a ciência de cada pessoa fica no
// navegador (`integrabio_notificacoes_vistas`: { [id da notificação]: ISO de quando deu OK }).
const CHAVE_VISTAS = 'integrabio_notificacoes_vistas'
const MS_DIA = 24 * 60 * 60 * 1000

export function lerVistas() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_VISTAS))
    return salvo && typeof salvo === 'object' && !Array.isArray(salvo) ? salvo : {}
  } catch {
    return {}
  }
}

// Guarda que a pessoa deu ciência agora; depois do intervalo a notificação volta a aparecer.
export function marcarVista(id, quando = new Date()) {
  try {
    localStorage.setItem(CHAVE_VISTAS, JSON.stringify({ ...lerVistas(), [id]: quando.toISOString() }))
  } catch {
    // sem armazenamento: vale só nesta sessão (o aviso reaparece no próximo acesso)
  }
}

// "Ler depois": o que a pessoa adiou fica à parte, como não lido (selo no sino e destaque na janela de alertas), até
// ela dar ciência. Também é por navegador (`integrabio_notificacoes_adiadas`: lista de ids de notificação). Quem
// escuta (o sino, a janela de alertas) se inscreve em `assinarAdiadas`.
const CHAVE_ADIADAS = 'integrabio_notificacoes_adiadas'
const NENHUMA = []
let adiadasEmMemoria = NENHUMA // só quando o navegador não deixa usar o localStorage
let brutoLido = null
let valorLido = NENHUMA
const ouvintesAdiadas = new Set()

// Devolve sempre a mesma lista enquanto nada muda (exigência do useSyncExternalStore).
export function lerAdiadas() {
  let bruto
  try {
    bruto = localStorage.getItem(CHAVE_ADIADAS)
  } catch {
    return adiadasEmMemoria
  }
  if (bruto === null) return NENHUMA
  if (bruto !== brutoLido) {
    brutoLido = bruto
    try {
      const lista = JSON.parse(bruto)
      valorLido = Array.isArray(lista) ? lista.filter((id) => typeof id === 'string') : NENHUMA
    } catch {
      valorLido = NENHUMA
    }
  }
  return valorLido
}

function gravarAdiadas(lista) {
  adiadasEmMemoria = lista.length > 0 ? lista : NENHUMA
  try {
    if (lista.length > 0) localStorage.setItem(CHAVE_ADIADAS, JSON.stringify(lista))
    else localStorage.removeItem(CHAVE_ADIADAS)
  } catch {
    // sem armazenamento: vale só nesta sessão
  }
  ouvintesAdiadas.forEach((f) => f())
}

export const adiar = (id) => {
  if (!lerAdiadas().includes(id)) gravarAdiadas([...lerAdiadas(), id])
}
export const retirarAdiada = (id) => {
  if (lerAdiadas().includes(id)) gravarAdiadas(lerAdiadas().filter((x) => x !== id))
}

// Avisa quando as adiadas mudam, aqui ou em outra aba do mesmo navegador.
export function assinarAdiadas(funcao) {
  ouvintesAdiadas.add(funcao)
  window.addEventListener('storage', funcao)
  return () => {
    ouvintesAdiadas.delete(funcao)
    window.removeEventListener('storage', funcao)
  }
}

// Ciência de uma notificação: guarda que foi vista agora e tira ela do "ler depois".
export function darCiencia(id, quando = new Date()) {
  marcarVista(id, quando)
  retirarAdiada(id)
}

const emMs = (data) => {
  const t = Date.parse(data)
  return Number.isNaN(t) ? null : t
}

// Uma notificação deve ser mostrada ao entrar quando não está resolvida, já foi disparada pelo sistema
// (`ultimoEnvio`) e: a pessoa nunca deu ciência, o sistema disparou de novo depois da ciência (ex.: no
// período entre o logout e o login), ou já passou o intervalo desde a ciência.
export function deveMostrar(notificacao, vistas, agora = Date.now()) {
  if (notificacao.resolvido) return false
  const envio = emMs(notificacao.ultimoEnvio)
  if (envio === null) return false // configurada, mas o limiar ainda não foi atingido
  const vista = emMs(vistas[notificacao.id])
  if (vista === null) return true
  if (envio > vista) return true
  return agora - vista >= Number(notificacao.intervaloNotificacao) * MS_DIA
}

// Tipo do elemento e o artigo dele ("O projeto", "A rubrica"...).
const TIPO_DO_ESCOPO = {
  PROJETO: ['O', 'projeto'],
  RUBRICA: ['A', 'rubrica'],
  META: ['A', 'meta'],
  ETAPA: ['A', 'etapa'],
  PRODUTO: ['O', 'produto'],
  DEDUCAO: ['O', 'lançamento'],
}

// Nome legível do elemento a que o limiar se aplica (escopo polimórfico). Sem `escopoId`, é o projeto do limiar.
function elementoDoLimiar(limiar, { projetos, rubricas, metas, etapas, produtos, deducoes }) {
  const achar = (lista, id) => lista.find((i) => i.id === id)
  const projeto = achar(projetos, limiar.projetoId)
  const [artigo, tipo] = TIPO_DO_ESCOPO[limiar.escopo] ?? ['O', 'elemento']
  if (limiar.escopo === 'PROJETO' || !limiar.escopoId) return { artigo: 'O', tipo: 'projeto', nome: rotuloProjeto(projeto) ?? 'projeto' }
  const id = limiar.escopoId
  const nome =
    limiar.escopo === 'RUBRICA'
      ? achar(rubricas, id)?.nome
      : limiar.escopo === 'META'
        ? rotuloMeta(achar(metas, id))
        : limiar.escopo === 'ETAPA'
          ? rotuloEtapa(achar(etapas, id))
          : limiar.escopo === 'PRODUTO'
            ? achar(produtos, id)?.titulo
            : limiar.escopo === 'DEDUCAO'
              ? deducoes.find((d) => d.id === id) &&
                `${formatarMoeda(achar(deducoes, id).valor)}${achar(deducoes, id).notaFiscal ? ` (${achar(deducoes, id).notaFiscal})` : ''}`
              : undefined
  return { artigo, tipo, nome: nome ?? 'elemento removido' }
}

// Para onde o "Ir para o item" leva: o projeto do limiar, já na aba e no elemento certos (rubrica e lançamento abrem a
// aba Orçamento com a rubrica destacada; meta, etapa e produto abrem o Cronograma). Elemento que não existe mais leva
// ao projeto; sem projeto, não há destino.
export function destinoDoAlerta(limiar, { projetos, rubricas, metas, etapas, produtos, deducoes }) {
  if (!limiar.projetoId || !projetos.some((p) => p.id === limiar.projetoId)) return null
  const projeto = `/projetos/${limiar.projetoId}`
  const id = limiar.escopoId
  const existe = (lista) => lista.some((i) => i.id === id)
  if (!id) return projeto
  switch (limiar.escopo) {
    case 'RUBRICA':
      return existe(rubricas) ? `${projeto}?aba=financeiro&rubrica=${id}` : projeto
    case 'DEDUCAO': {
      const lancamento = deducoes.find((d) => d.id === id)
      return lancamento?.rubricaId ? `${projeto}?aba=financeiro&rubrica=${lancamento.rubricaId}` : projeto
    }
    case 'META':
      return existe(metas) ? `${projeto}?aba=plano` : projeto
    case 'ETAPA':
      return existe(etapas) ? `${projeto}?aba=plano` : projeto
    case 'PRODUTO':
      return existe(produtos) ? `${projeto}?aba=plano` : projeto
    default:
      return projeto
  }
}

// Junta a notificação ao limiar e ao elemento: tudo o que o diálogo de alerta mostra.
// Sem limiar (ou com limiar inativo) não há o que dizer: devolve null e a notificação é ignorada.
export function montarAlerta(notificacao, limiares, dados) {
  const limiar = limiares.find((l) => l.id === notificacao.limiarId)
  if (!limiar || limiar.ativo === false) return null
  const { artigo, tipo, nome } = elementoDoLimiar(limiar, dados)
  return {
    id: notificacao.id,
    intervalo: Number(notificacao.intervaloNotificacao),
    limiar: limiar.nome,
    cor: limiar.cor || null,
    artigoElemento: artigo,
    tipoElemento: tipo,
    elemento: nome,
    destino: destinoDoAlerta(limiar, dados), // "Ir para o item"; null se não houver para onde ir
    // "de seu prazo (cronograma) / orçamento (financeiro) / pagamento"
    metrica: METRICA_DO_CARATER[limiar.carater] ?? 'orçamento',
    // Para o histórico do sino
    carater: limiar.carater,
    valor: Number(limiar.valor),
    ultimoEnvio: notificacao.ultimoEnvio,
    resolvido: Boolean(notificacao.resolvido),
  }
}

const METRICA_DO_CARATER = { CRONOGRAMA: 'prazo', FINANCEIRO: 'orçamento', PAGAMENTO: 'pagamento' }

// Valor do limiar como a pessoa lê: orçamento é porcentagem consumida; cronograma e pagamento são antecedência em dias.
export const rotuloValorLimiar = (carater, valor) =>
  caraterEmDias(carater)
    ? rotuloIntervalo(valor)
    : `${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

export const rotuloIntervalo = (dias) => `${dias} ${dias === 1 ? 'dia' : 'dias'}`

// Cor do texto legível sobre a cor do limiar (hex #rrggbb): escura nos tons claros (verde, dourado...).
export function textoSobre(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? '')
  if (!m) return '#ffffff'
  const [r, g, b] = m.slice(1).map((c) => parseInt(c, 16) / 255)
  const luminancia = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminancia > 0.55 ? '#2b2a2a' : '#ffffff'
}
