import { categoriaRubricaOpcoes, naturezaDespesaOpcoes } from '../../data/enums'
import { dividirPorEtapas } from '../../data/financeiro'
import { calcularDivisao, divisaoDaRubrica, erroDaDivisao } from '../../data/divisaoRubrica'
import { formatarMoeda } from '../../data/formatadores'
import { ordemDeDatas } from '../auxiliares'

export const rubrica = {
  titulo: 'Nova Rubrica',
  recurso: 'rubricas',
  lista: '/projetos',
  ajuda: 'Linha do orçamento do projeto. Uma rubrica que já tem lançamentos (pagamentos) feitos não pode ser inativada.',
  voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=financeiro` : '/projetos'),
  escopoLimiar: 'RUBRICA', // pra onde "+ Adicionar limiar" manda os limiares novos (ver sincronizarLimiares)
  // Nomes que `montarPayload` sintetiza a partir do campo virtual `divisaoEtapas`.
  produzCampos: ['fatias', 'redistribuicaoAutomatica'],
  campos: [
    { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
    { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, minLen: 2, maxLen: 200 },
    { chave: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: categoriaRubricaOpcoes },
    { chave: 'naturezaDespesa', rotulo: 'Natureza da despesa', tipo: 'select', opcoes: naturezaDespesaOpcoes, filtrarPor: 'categoria' },
    // Obrigatória no formulário; vem preenchida com a conta do projeto (`padraoDoProjeto`), mas dá pra trocar por
    // outra conta existente. No backend a conta da rubrica pode ser nula (= herda a do projeto).
    { chave: 'contaId', rotulo: 'Conta', tipo: 'select', opcoes: 'contas', padraoDoProjeto: true },
    { chave: 'dataInicio', rotulo: 'Início da vigência', tipo: 'data' },
    { chave: 'dataConclusao', rotulo: 'Fim da vigência', tipo: 'data' },
    {
      chave: 'valorOrcado',
      rotulo: 'Valor total da rubrica (R$)',
      tipo: 'float',
      min: 0,
      requerListas: ['etapasFinanceiro', 'rubricasEtapa'],
    },
    // Divisão do valor entre as etapas financeiras: automática (proporcional) ou manual, em % ou R$, somando 100% (campo só do front:
    // vira `fatias` ou `redistribuicaoAutomatica` em montarPayload; ver components/formulario/campos/DivisaoDasEtapas.jsx).
    {
      chave: 'divisaoEtapas',
      rotulo: 'Divisão entre as etapas financeiras',
      tipo: 'divisaoEtapas',
      virtual: true,
      requerListas: ['etapasFinanceiro', 'rubricasEtapa'],
    },
    { chave: 'gastoAnterior', rotulo: 'Gasto anterior ao sistema (R$)', tipo: 'float', min: 0 },
    { chave: 'observacao', rotulo: 'Observações', tipo: 'area' },
    { chave: 'ativo', rotulo: 'Rubrica ativa', tipo: 'booleano', padrao: true },
    { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true, escopo: 'RUBRICA' },
  ],
  // Rubrica que já tem divisão manual abre com ela ligada (percentuais a partir das fatias gravadas).
  paraFormulario: (registro, listas) => {
    const etapas = (listas.etapasFinanceiro ?? []).filter((e) => e.projetoId === registro.projetoId)
    const fatias = (listas.rubricasEtapa ?? []).filter((f) => f.rubricaId === registro.id)
    return { ...registro, divisaoEtapas: divisaoDaRubrica(registro, etapas, fatias) }
  },
  validar: (d, listas = {}) => {
    const erros = ordemDeDatas(d, 'dataInicio', 'dataConclusao', 'A conclusão não pode ser antes do início')
    if (d.divisaoEtapas?.manual) {
      const etapas = (listas.etapasFinanceiro ?? []).filter((e) => e.projetoId === d.projetoId)
      const fatias = (listas.rubricasEtapa ?? []).filter((f) => d.id && f.rubricaId === d.id)
      const erro = erroDaDivisao(calcularDivisao(d.valorOrcado, etapas, fatias, d.divisaoEtapas), formatarMoeda)
      if (erro) erros.divisaoEtapas = erro
    }
    return erros
  },
  // Mudar o valor total ou a divisão recalcula as partes por etapa: se alguma etapa ficar abaixo do que já foi gasto nela, o
  // saldo vira negativo — avisa antes de gravar, sem bloquear.
  avisoAoSalvar: ({ dados, inicial, emEdicao, listas }) => {
    if (!emEdicao) return null
    const manual = Boolean(dados.divisaoEtapas?.manual)
    const fatiasDaRubrica = (listas.rubricasEtapa ?? []).filter((re) => re.rubricaId === inicial.id)
    const eraManual = fatiasDaRubrica.some((f) => f.ajustadoManualmente)
    const mudouValor = (Number(dados.valorOrcado) || 0) !== (Number(inicial.valorOrcado) || 0)
    if (!manual && !eraManual && !mudouValor) return null
    const etapas = (listas.etapasFinanceiro ?? []).filter((e) => e.projetoId === dados.projetoId)
    const novoBase = manual
      ? new Map(calcularDivisao(dados.valorOrcado, etapas, fatiasDaRubrica, dados.divisaoEtapas).linhas.map((l) => [l.etapa.id, l.valor]))
      : new Map(dividirPorEtapas(Number(dados.valorOrcado) || 0, etapas).map((f) => [f.etapaFinanceiroId, f.valorBase]))
    const dinheiro = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    const negativas = fatiasDaRubrica
      .filter((re) => novoBase.has(re.etapaFinanceiroId))
      .map((re) => ({ re, saldo: novoBase.get(re.etapaFinanceiroId) + Number(re.sobraRecebida ?? 0) - Number(re.deduzido ?? 0) }))
      .filter(({ re, saldo }) => saldo < 0 && saldo < Number(re.saldo ?? 0))
      .map(
        ({ re, saldo }) =>
          `${etapas.length > 1 ? `Etapa ${etapas.find((e) => e.id === re.etapaFinanceiroId)?.numero}` : 'a rubrica'} (${dinheiro(saldo)})`
      )
    return negativas.length > 0
      ? `Com a nova divisão, ficam com saldo negativo: ${negativas.join(', ')}. Você pode salvar mesmo assim.`
      : null
  },
}
