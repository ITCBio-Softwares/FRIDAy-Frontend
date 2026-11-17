import { categoriaRubricaOpcoes, naturezaDespesaOpcoes } from '../../data/enums'
import { dividirPorEtapas } from '../../data/financeiro'
import { ordemDeDatas } from '../auxiliares'

export const rubrica = {
  titulo: 'Nova Rubrica',
  recurso: 'rubricas',
  lista: '/projetos',
  ajuda: 'Linha do orçamento do projeto. Uma rubrica que já tem lançamentos (pagamentos) feitos não pode ser inativada.',
  voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=financeiro` : '/projetos'),
  escopoLimiar: 'RUBRICA', // pra onde "+ Adicionar limiar" manda os limiares novos (ver sincronizarLimiares)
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
    // `mostrarDivisaoEtapas`: PaginaFormulario.jsx desenha o preview de DivisaoPorEtapa (components/formulario/PreviasDoFormulario.jsx) ao lado deste campo.
    {
      chave: 'valorOrcado',
      rotulo: 'Valor total da rubrica (R$)',
      tipo: 'float',
      min: 0,
      mostrarDivisaoEtapas: true,
      requerListas: ['etapasFinanceiro', 'rubricasEtapa'],
    },
    { chave: 'gastoAnterior', rotulo: 'Gasto anterior ao sistema (R$)', tipo: 'float', min: 0 },
    { chave: 'observacao', rotulo: 'Observações', tipo: 'area' },
    { chave: 'ativo', rotulo: 'Rubrica ativa', tipo: 'booleano', padrao: true },
    { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true, escopo: 'RUBRICA' },
  ],
  validar: (d) => ordemDeDatas(d, 'dataInicio', 'dataConclusao', 'A conclusão não pode ser antes do início'),
  // Mudar o valor total recalcula a divisão por etapa: se alguma etapa ficar abaixo do que já foi gasto nela, o
  // saldo vira negativo — avisa antes de gravar, sem bloquear.
  avisoAoSalvar: ({ dados, inicial, emEdicao, listas }) => {
    if (!emEdicao || (Number(dados.valorOrcado) || 0) === (Number(inicial.valorOrcado) || 0)) return null
    const etapas = (listas.etapasFinanceiro ?? []).filter((e) => e.projetoId === dados.projetoId)
    const novoBase = new Map(dividirPorEtapas(Number(dados.valorOrcado) || 0, etapas).map((f) => [f.etapaFinanceiroId, f.valorBase]))
    const dinheiro = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    const negativas = (listas.rubricasEtapa ?? [])
      .filter((re) => re.rubricaId === inicial.id && novoBase.has(re.etapaFinanceiroId))
      .map((re) => ({ re, saldo: novoBase.get(re.etapaFinanceiroId) + Number(re.sobraRecebida ?? 0) - Number(re.deduzido ?? 0) }))
      .filter(({ re, saldo }) => saldo < 0 && saldo < Number(re.saldo ?? 0))
      .map(
        ({ re, saldo }) =>
          `${etapas.length > 1 ? `Etapa ${etapas.find((e) => e.id === re.etapaFinanceiroId)?.numero}` : 'a rubrica'} (${dinheiro(saldo)})`
      )
    return negativas.length > 0
      ? `Com o novo valor total, ficam com saldo negativo: ${negativas.join(', ')}. Você pode salvar mesmo assim.`
      : null
  },
}
