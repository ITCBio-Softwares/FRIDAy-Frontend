// Enums do backend (src/models/enums.py) como { valor, rotulo }. O `valor` é EXATAMENTE o que
// o backend espera e devolve; o `rotulo` é o que a pessoa lê. `npm run validar-backend`
// confere estas listas contra o enums.py do repositório do backend (só olha `valor`; `extra` é
// só para o front, ex.: a categoria de uma natureza de despesa, usada no select em cascata).
const op = (valor, rotulo, extra) => ({ valor, rotulo, ...extra })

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

// Status da etapa financeira (não é um enum do backend ainda — proposta em docs/propostas/PROPOSTA_ROTAS_FINANCEIRO.md):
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
