// Constantes e helpers de apresentação. Nenhum registro do sistema mora aqui:
// os dados vêm da API (src/api/servicos.js) através dos hooks de src/hooks/useDados.js.

export const corPorcentagem = (n) =>
  n >= 90 ? 'var(--color-critical)' : n >= 75 ? 'var(--color-warn)' : 'var(--color-ok)'

const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const MOEDA_COMPACTA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })

// A API devolve valores Decimal como texto ("1500000.00"); Number() cobre número e texto.
export const formatarMoeda = (valor) => MOEDA.format(Number(valor))

// Eixos de gráfico: 1200000 -> "R$ 1,2 mi" (o número inteiro estoura o espaço do eixo).
export const formatarMoedaCompacta = (valor) => MOEDA_COMPACTA.format(Number(valor))

// '2026-03-01' -> '01/03/2026' (sem passar por Date, para não deslocar o dia por fuso horário).
// O src/api/client.js já converte as datas da API (DD/MM/AAAA) para AAAA-MM-DD.
export const formatarData = (iso) => {
  if (!iso) return '—'
  const [ano, mes, dia] = String(iso).slice(0, 10).split('-')
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : String(iso)
}

// Data de hoje em AAAA-MM-DD no fuso horário local — NÃO usar new Date().toISOString(), que é em UTC e
// troca de dia 3h antes do horário de Recife: depois das 21h já mostra o dia seguinte, errando a etapa
// atual, o status da etapa (statusDaEtapa/situacaoDaEtapa/etapaAtual em data/financeiro.js) e a data
// padrão dos formulários.
export const hojeLocal = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Enums do backend (src/models/enums.py) como { valor, rotulo }. O `valor` é EXATAMENTE o que
// o backend espera e devolve; o `rotulo` é o que a pessoa lê. `npm run validar-backend`
// confere estas listas contra o enums.py do repositório do backend (só olha `valor`; `extra` é
// só para o front, ex.: a categoria de uma natureza de despesa, usada no select em cascata).
const op = (valor, rotulo, extra) => ({ valor, rotulo, ...extra })

export const rotuloDe = (lista, valor) => lista.find((o) => o.valor === valor)?.rotulo ?? valor ?? '—'

export const statusProjetoOpcoes = [
  op('EM_PROCESSO', 'Em Processo'),
  op('EM_EXECUCAO', 'Em Execução'),
  op('APOSTILAMENTO', 'Apostilamento'),
  op('FINALIZADO', 'Finalizado'),
  op('PRESTACAO_CONTAS_PARCIAL', 'Prestação de Contas Parcial'),
  op('PRESTACAO_CONTAS_FINAL', 'Prestação de Contas Final'),
  op('PENDENTE', 'Pendente'),
  op('EM_TERMO_ADITIVO', 'Em Termo Aditivo'),
]

// A antiga `statusFinanceiro` (um campo só) virou três dimensões ortogonais da dedução: situação de
// pagamento, de envio/recebimento e da nota fiscal — cada uma com seu próprio enum no backend.
export const situacaoFinanceiraOpcoes = [
  op('A_PAGAR', 'A Pagar'),
  op('PAGO', 'Pago'),
]

export const situacaoEnvioOpcoes = [
  op('A_RECEBER', 'A Receber'),
  op('RECEBIDO', 'Recebido'),
]

export const situacaoNotaFiscalOpcoes = [
  op('AGUARDANDO_NOTA_FISCAL', 'Aguardando Nota Fiscal'),
  op('NOTA_FISCAL_OK', 'Nota Fiscal OK'),
  op('AGUARDANDO_CC', 'Aguardando Carta de Correção'),
  op('CARTA_CORRECAO_OK', 'Carta de Correção OK'),
]

// Tipo de cada item de uma dedução (produto comprado ou pessoa beneficiada por uma bolsa/pagamento):
// o valor da dedução é sempre a soma dos itens — ver o campo `itensDeducao` em CampoFormulario.jsx.
export const tipoItemDeducaoOpcoes = [op('produto', 'Produto'), op('beneficiario', 'Beneficiário')]

// Status da etapa financeira (não é um enum do backend ainda — proposta em docs/PROPOSTA_ROTAS_FINANCEIRO.md):
// só muda pelas ações Encerrar/Reabrir, nunca é deduzido só pela data (a vigência vencida apenas destaca
// visualmente que a etapa está pronta pra encerrar, sem forçar).
export const statusEtapaFinanceiroOpcoes = [op('aberta', 'Aberta'), op('encerrada', 'Encerrada')]

export const categoriaRubricaOpcoes = [
  op('MATERIAL_PERMANENTE', 'Material Permanente'),
  op('MATERIAL_CONSUMO', 'Material de Consumo'),
  op('SERVICO_TERCEIRO', 'Serviço de Terceiro'),
  op('RECURSOS_HUMANOS', 'Recursos Humanos'),
  op('OUTROS', 'Outros'),
]

// Cada natureza tem a `categoria` (de categoriaRubricaOpcoes) a que pertence: o select em cascata do
// formulário de rubrica (naturezaDespesa filtrada pela categoria escolhida) usa esse campo.
export const naturezaDespesaOpcoes = [
  op('EQUIPAMENTO', 'Equipamento', { categoria: 'MATERIAL_PERMANENTE' }),
  op('INSUMOS_LABORATORIAIS', 'Insumos Laboratoriais', { categoria: 'MATERIAL_CONSUMO' }),
  op('CONSUMIVEIS_EXPEDIENTE', 'Consumíveis de Expediente', { categoria: 'MATERIAL_CONSUMO' }),
  op('CONSUMIVEIS_EPI', 'Consumíveis de EPI', { categoria: 'MATERIAL_CONSUMO' }),
  op('CONSUMIVEIS_ALIMENTICIOS', 'Consumíveis Alimentícios', { categoria: 'MATERIAL_CONSUMO' }),
  op('CONSUMIVEIS_LIMPEZA', 'Consumíveis de Limpeza', { categoria: 'MATERIAL_CONSUMO' }),
  op('REDISTRIBUICAO_CONSUMIVEIS', 'Redistribuição de Consumíveis', { categoria: 'MATERIAL_CONSUMO' }),
  op('LOCACAO_VEICULAR', 'Locação Veicular', { categoria: 'SERVICO_TERCEIRO' }),
  op('DESIGNER', 'Designer', { categoria: 'SERVICO_TERCEIRO' }),
  op('COMUNICACAO', 'Comunicação', { categoria: 'SERVICO_TERCEIRO' }),
  op('DIARIAS', 'Diárias', { categoria: 'SERVICO_TERCEIRO' }),
  op('PASSAGENS_AEREAS', 'Passagens Aéreas', { categoria: 'SERVICO_TERCEIRO' }),
  op('COMBUSTIVEIS', 'Combustíveis', { categoria: 'SERVICO_TERCEIRO' }),
  op('ANALISES', 'Análises', { categoria: 'SERVICO_TERCEIRO' }),
  op('JURIDICO', 'Jurídico', { categoria: 'SERVICO_TERCEIRO' }),
  op('MANUTENCAO', 'Manutenção', { categoria: 'SERVICO_TERCEIRO' }),
  op('MATERIAIS_GRAFICOS', 'Materiais Gráficos', { categoria: 'SERVICO_TERCEIRO' }),
  op('ALIMENTACAO_CAPACITACAO', 'Alimentação para Capacitação', { categoria: 'SERVICO_TERCEIRO' }),
  op('OUTROS', 'Outros', { categoria: 'OUTROS' }),
  op('PAGAMENTO_BOLSAS', 'Pagamento de Bolsas', { categoria: 'RECURSOS_HUMANOS' }),
  op('REDISTRIBUICAO_BOLSAS', 'Redistribuição de Bolsas', { categoria: 'RECURSOS_HUMANOS' }),
]

// StatusMeta e StatusEtapa têm exatamente os mesmos três valores no backend.
export const statusMetaOuEtapaOpcoes = [
  op('A_INICIAR', 'A Iniciar'),
  op('EM_ANDAMENTO', 'Em Andamento'),
  op('CONCLUIDA', 'Concluída'),
  op('PENDENTE', 'Pendente'),
]

export const statusProdutoOpcoes = [
  op('PLANEJADO', 'Planejado'),
  op('EM_ANDAMENTO', 'Em Andamento'),
  op('CONCLUIDO', 'Concluído'),
  op('ENTREGUE', 'Entregue'),
  op('CANCELADO', 'Cancelado'),
]

// Instituição executora do projeto (enum InstituicaoExecutora do backend). Também são as abas do Dashboard.
export const instituicaoOpcoes = [op('ITCBIO', 'ITCBIO'), op('UFPE', 'UFPE')]

// Cor por instituição, para dar uma pista visual rápida nos cartões de projeto.
export const corInstituicao = { ITCBIO: 'var(--color-accent-blue)', UFPE: 'var(--color-accent-violet)' }
export const corInstituicaoSoft = { ITCBIO: 'var(--color-accent-blue-soft)', UFPE: 'var(--color-accent-violet-soft)' }

// Cor por módulo do menu/tela inicial — mesmo "name" usado em components/Icon.jsx.
// 'cronograma' é SVG solto em public/ (sem máscara PNG): quem for colorir precisa tratar à parte.
export const coresModulo = {
  dashboard: { cor: 'var(--color-accent)', fundo: 'var(--color-accent-soft)' },
  usuarios: { cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
  financiadores: { cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  contas: { cor: 'var(--color-ok)', fundo: 'var(--color-ok-soft)' },
  projetos: { cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  produtos: { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
  filtro: { cor: 'var(--color-accent-rose)', fundo: 'var(--color-accent-rose-soft)' },
  cronograma: { cor: 'var(--color-highlight)', fundo: 'var(--color-highlight-soft)' },
}

// Rotação de cores "neutras" (sem significado fixo), para dar variedade a listas de cartões
// onde cada item não tem uma cor própria no domínio (ex.: financiadores).
export const rotacaoCores = [
  { cor: 'var(--color-accent)', fundo: 'var(--color-accent-soft)' },
  { cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
  { cor: 'var(--color-accent-coral)', fundo: 'var(--color-accent-coral-soft)' },
  { cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  { cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  { cor: 'var(--color-highlight)', fundo: 'var(--color-highlight-soft)' },
]

// Cor de um financiador: a da rotação pela posição dele na lista completa (sem busca nem página), pra ser a
// mesma na tela de Financiadores e nos cartões de Contas. `null` sem financiador.
export function corDoFinanciador(financiadores, financiadorId) {
  const posicao = (financiadores ?? []).findIndex((f) => f.id === financiadorId)
  return posicao < 0 ? null : rotacaoCores[posicao % rotacaoCores.length]
}

// Cor de um projeto: mesma ideia de corDoFinanciador — a posição dele na lista completa (sem busca nem
// página), pra a cor ser sempre a mesma em Projetos e em qualquer outro lugar que mostre algo ligado a um
// projeto (Consulta Financeira). `null` sem projeto.
export function corDoProjeto(projetos, projetoId) {
  const posicao = (projetos ?? []).findIndex((p) => p.id === projetoId)
  return posicao < 0 ? null : rotacaoCores[posicao % rotacaoCores.length]
}

export const statusUsuarioOpcoes = [op('ATIVO', 'Ativo'), op('INATIVO', 'Inativo')]

// Caráter do limiar (CaracterLimiar do backend): qual métrica ele monitora.
export const caracterLimiarOpcoes = [op('FINANCEIRO', 'Orçamento'), op('CRONOGRAMA', 'Cronograma'), op('PAGAMENTO', 'Pagamento')]

// Paleta fixa de cores do limiar (CorLimiar do backend): o `valor` já É o hex — é o que a API espera e devolve.
export const corLimiarOpcoes = [
  op('#488399', 'Petróleo'),
  op('#8366C9', 'Roxo'),
  op('#E2735F', 'Coral'),
  op('#D9A441', 'Dourado'),
  op('#4F7FBF', 'Azul'),
  op('#7ED957', 'Verde'),
  op('#C45B8A', 'Rosa'),
  op('#9ABAC6', 'Cinza Azulado'),
]

export const corStatusProduto = {
  PLANEJADO: 'var(--color-muted-2)',
  EM_ANDAMENTO: 'var(--color-warn)',
  CONCLUIDO: 'var(--color-ok)',
  ENTREGUE: 'var(--color-accent)',
  CANCELADO: 'var(--color-critical)',
}

// Status de meta e etapa (A_INICIAR, EM_ANDAMENTO, CONCLUIDA), mesmas cores do status de produto.
// Semáforo da rubrica (o backend ainda não o calcula: BACK-04).
export const corSemaforo = { OK: 'var(--color-ok)', 'ATENÇÃO': 'var(--color-warn)', 'CRÍTICO': 'var(--color-critical)' }

export const corStatusMetaOuEtapa = {
  A_INICIAR: 'var(--color-muted-2)',
  EM_ANDAMENTO: 'var(--color-warn)',
  CONCLUIDA: 'var(--color-ok)',
}

export const iconeStatusProduto = {
  PLANEJADO: '□',
  EM_ANDAMENTO: '⚡',
  CONCLUIDO: '✓',
  ENTREGUE: '✓',
  CANCELADO: '✕',
}

// Nome de exibição de um projeto: o apelido é o "código" curto (ex.: PROJ-01).
export const rotuloProjeto = (p) => p?.apelido || p?.nome || p?.id

// Meta e etapa são numeradas dentro do pai ("Meta 1 — Título").
export const rotuloMeta = (m) => (m?.numero != null ? `Meta ${m.numero} — ${m.titulo}` : m?.titulo)
export const rotuloEtapa = (e) => (e?.numero != null ? `Etapa ${e.numero} — ${e.titulo}` : e?.titulo)

// "Etapa 2" (etapa financeira — ver docs/PROPOSTA_ROTAS_FINANCEIRO.md), diferente da etapa de cronograma acima.
export const rotuloEtapaFinanceiro = (ef) => (ef?.numero != null ? `Etapa ${ef.numero}` : '—')
