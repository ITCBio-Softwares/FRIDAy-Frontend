import { caracterLimiarOpcoes, corLimiarOpcoes } from '../../data/enums'
import { marcarElemento, desmarcarElemento } from '../auxiliares'

export const limiar = {
  titulo: 'Novo Limiar de Alerta',
  recurso: 'limiares',
  lista: '/projetos',
  ajuda:
    'Regra que monitora o orçamento ou o cronograma — do projeto inteiro, ou de uma rubrica, meta, etapa ou produto específico dele — e dispara um alerta ao passar do valor definido.',
  voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}` : '/projetos'),
  campos: [
    { chave: 'carater', rotulo: 'Caráter', tipo: 'select', opcoes: caracterLimiarOpcoes, obrigatorio: true },
    { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
    // Cronograma: elemento monitorado em até 3 níveis (meta → etapa → produto), cada um opcional — parar
    // de escolher em qualquer nível monitora "o de cima" (ex.: só a meta, sem descer a uma etapa dela).
    // Produtos sem meta/etapa aparecem já no 1º nível; produtos de uma meta sem etapa, no 2º.
    {
      chave: 'metaRelacionada',
      rotulo: 'Meta relacionada (opcional; vazio monitora o cronograma do projeto inteiro)',
      tipo: 'elementoRelacionado',
      virtual: true, // monta escopo/escopoId em paraPayload; não existe por esse nome no schema
      requerListas: ['metas', 'produtos'],
      fontes: (d, listas) => [
        { rotulo: 'Metas', tipo: 'META', itens: (listas.metas ?? []).filter((m) => m.projetoId === d.projetoId) },
        {
          rotulo: 'Produtos sem meta nem etapa',
          tipo: 'PRODUTO',
          itens: (listas.produtos ?? []).filter((p) => p.projetoId === d.projetoId && !p.metaId && !p.etapaId),
        },
      ],
      mostrarSe: (d) => d.carater === 'CRONOGRAMA',
    },
    {
      chave: 'etapaRelacionada',
      rotulo: 'Etapa relacionada (opcional; vazio monitora a meta inteira)',
      tipo: 'elementoRelacionado',
      virtual: true,
      requerListas: ['etapas', 'produtos'],
      fontes: (d, listas) => {
        const meta = desmarcarElemento(d.metaRelacionada)
        if (meta?.tipo !== 'META') return []
        return [
          { rotulo: 'Etapas', tipo: 'ETAPA', itens: (listas.etapas ?? []).filter((e) => e.metaId === meta.id) },
          {
            rotulo: 'Produtos desta meta sem etapa',
            tipo: 'PRODUTO',
            itens: (listas.produtos ?? []).filter((p) => p.metaId === meta.id && !p.etapaId),
          },
        ]
      },
      mostrarSe: (d) => d.carater === 'CRONOGRAMA' && desmarcarElemento(d.metaRelacionada)?.tipo === 'META',
    },
    {
      chave: 'produtoRelacionado',
      rotulo: 'Produto relacionado (opcional; vazio monitora a etapa inteira)',
      tipo: 'elementoRelacionado',
      virtual: true,
      requerListas: ['produtos'],
      fontes: (d, listas) => {
        const etapa = desmarcarElemento(d.etapaRelacionada)
        if (etapa?.tipo !== 'ETAPA') return []
        return [{ rotulo: 'Produtos', tipo: 'PRODUTO', itens: (listas.produtos ?? []).filter((p) => p.etapaId === etapa.id) }]
      },
      mostrarSe: (d) => d.carater === 'CRONOGRAMA' && desmarcarElemento(d.etapaRelacionada)?.tipo === 'ETAPA',
    },
    // Orçamento: a rubrica monitorada (opcional; vazia monitora o orçamento do projeto inteiro).
    {
      chave: 'rubricaSelecionada',
      rotulo: 'Rubrica selecionada (opcional; vazio monitora o orçamento do projeto inteiro)',
      tipo: 'select',
      opcoes: 'rubricas',
      filtrarPor: 'projetoId',
      virtual: true,
      mostrarSe: (d) => d.carater === 'FINANCEIRO' || d.carater === 'PAGAMENTO',
    },
    {
      chave: 'valorDias',
      rotulo: 'Valor (dias de antecedência)',
      tipo: 'inteiro',
      obrigatorio: true,
      min: 1,
      virtual: true,
      mostrarSe: (d) => d.carater === 'CRONOGRAMA' || d.carater === 'PAGAMENTO',
    },
    {
      chave: 'valorPercentual',
      rotulo: 'Valor (%)',
      tipo: 'float',
      obrigatorio: true,
      min: 0,
      max: 100,
      virtual: true,
      mostrarSe: (d) => d.carater === 'FINANCEIRO',
    },
    { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 200 },
    { chave: 'cor', rotulo: 'Cor', tipo: 'corLimiar', opcoes: corLimiarOpcoes },
    { chave: 'ativo', rotulo: 'Monitoramento ativo', tipo: 'booleano', padrao: true },
  ],
  // Nomes que paraPayload monta a partir dos campos `virtual` acima (pra npm run validar-backend não
  // acusar "valor" como campo faltando: ele existe, só que sintetizado, não declarado em `campos`).
  produzCampos: ['escopo', 'escopoId', 'valor'],
  // Os 3 níveis de cascata (meta/etapa/produto) e a rubrica são campos só do front: viram escopo/escopoId
  // (o par que o backend espera) aqui, não são enviados do jeito que o usuário os preencheu.
  paraPayload: (payload) => {
    const { metaRelacionada, etapaRelacionada, produtoRelacionado, rubricaSelecionada, valorDias, valorPercentual, ...resto } = payload
    const elemento = desmarcarElemento(produtoRelacionado) ?? desmarcarElemento(etapaRelacionada) ?? desmarcarElemento(metaRelacionada)
    return {
      ...resto,
      escopo: rubricaSelecionada ? 'RUBRICA' : elemento ? elemento.tipo : 'PROJETO',
      escopoId: rubricaSelecionada ?? elemento?.id ?? null,
      valor: valorDias ?? valorPercentual ?? null,
    }
  },
  // Caminho inverso, pra editar um limiar existente: reconstrói os 3 níveis de cascata a partir de
  // escopo/escopoId (precisa de metas/etapas/produtos já carregados — ver PaginaFormulario.jsx).
  paraFormulario: (registro, listas) => {
    const base = {
      ...registro,
      valorDias: registro.carater === 'CRONOGRAMA' || registro.carater === 'PAGAMENTO' ? registro.valor : undefined,
      valorPercentual: registro.carater === 'FINANCEIRO' ? registro.valor : undefined,
      rubricaSelecionada: registro.escopo === 'RUBRICA' ? registro.escopoId : undefined,
    }
    if (registro.escopo === 'PRODUTO') {
      const produto = (listas.produtos ?? []).find((p) => p.id === registro.escopoId)
      if (produto?.etapaId) {
        const etapa = (listas.etapas ?? []).find((e) => e.id === produto.etapaId)
        return {
          ...base,
          metaRelacionada: etapa ? marcarElemento('META', etapa.metaId) : marcarElemento('PRODUTO', produto.id),
          etapaRelacionada: etapa ? marcarElemento('ETAPA', produto.etapaId) : undefined,
          produtoRelacionado: etapa ? marcarElemento('PRODUTO', produto.id) : undefined,
        }
      }
      if (produto?.metaId) {
        return { ...base, metaRelacionada: marcarElemento('META', produto.metaId), etapaRelacionada: marcarElemento('PRODUTO', produto.id) }
      }
      return { ...base, metaRelacionada: marcarElemento('PRODUTO', registro.escopoId) }
    }
    if (registro.escopo === 'ETAPA') {
      const etapa = (listas.etapas ?? []).find((e) => e.id === registro.escopoId)
      return {
        ...base,
        metaRelacionada: etapa ? marcarElemento('META', etapa.metaId) : undefined,
        etapaRelacionada: marcarElemento('ETAPA', registro.escopoId),
      }
    }
    if (registro.escopo === 'META') return { ...base, metaRelacionada: marcarElemento('META', registro.escopoId) }
    return base
  },
}
