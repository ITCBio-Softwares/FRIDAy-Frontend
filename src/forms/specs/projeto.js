import { statusProjetoOpcoes, instituicaoOpcoes } from '../../data/enums'
import { ordemDeDatas, validarEtapasFinanceiro, linhasDasEtapas, COORDENADOR_LEGADO } from '../auxiliares'

export const projeto = {
  titulo: 'Novo Projeto',
  recurso: 'projetos',
  lista: '/projetos',
  ajuda:
    'Dados contratuais do convênio. Rubricas, metas e limiares de alerta são cadastrados na tela do projeto. Um projeto com execução financeira não pode ser inativado.',
  voltarPara: (d, id) => (id ? `/projetos/${id}` : '/projetos'),
  // O formulário é longo: três seções, com um índice fixo no topo que mostra quantos erros cada uma tem (ver
  // IndiceDeSecoes em pages/PaginaFormulario.jsx). Cada campo diz a sua em `secao`.
  secoes: [
    { id: 'dados', titulo: 'Dados do projeto' },
    { id: 'etapas', titulo: 'Etapas financeiras' },
    { id: 'alertas', titulo: 'Limiares de alerta' },
  ],
  escopoLimiar: 'PROJETO', // pra onde "+ Adicionar limiar" manda os limiares novos (ver criarLimiaresNovos)
  campos: [
    { chave: 'nome', secao: 'dados', rotulo: 'Nome oficial', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
    { chave: 'apelido', secao: 'dados', rotulo: 'Apelido (identificador curto)', tipo: 'texto', maxLen: 50 },
    // Coordenador escolhido no cadastro de responsáveis (`coordenador_id`); o backend copia o nome para `coordenador`.
    { chave: 'coordenadorId', secao: 'dados', rotulo: 'Coordenador', tipo: 'responsavel', opcoes: 'responsaveis' },
    { chave: 'financiadorId', secao: 'dados', rotulo: 'Financiador', tipo: 'select', opcoes: 'financiadores' },
    { chave: 'contaId', secao: 'dados', rotulo: 'Conta', tipo: 'select', opcoes: 'contas' },
    // Instituição executora (ITCBIO ou UFPE): também são as abas do Dashboard.
    {
      chave: 'instituicao',
      secao: 'dados',
      rotulo: 'Instituição',
      tipo: 'select',
      opcoes: instituicaoOpcoes,
      obrigatorio: true,
      padrao: 'ITCBIO',
    },
    { chave: 'dataInicio', secao: 'dados', rotulo: 'Início da vigência', tipo: 'data' },
    { chave: 'dataFim', secao: 'dados', rotulo: 'Término da vigência', tipo: 'data' },
    { chave: 'valorOrcado', secao: 'dados', rotulo: 'Valor aprovado (R$)', tipo: 'float', min: 0 },
    { chave: 'status', secao: 'dados', rotulo: 'Status', tipo: 'multiSelect', opcoes: statusProjetoOpcoes, padrao: ['EM_PROCESSO'] },
    { chave: 'linkPasta', secao: 'dados', rotulo: 'Link da pasta compartilhada', tipo: 'url' },
    { chave: 'descricao', secao: 'dados', rotulo: 'Descrição', tipo: 'area' },
    { chave: 'ativo', secao: 'dados', rotulo: 'Projeto ativo', tipo: 'booleano', padrao: true },
    {
      chave: 'etapasFinanceiro',
      secao: 'etapas',
      rotulo: 'Etapas financeiras (parcelas do financiador)',
      tipo: 'etapasFinanceiroProjeto',
      virtual: true,
      requerListas: ['etapasFinanceiro'],
    },
    { chave: 'novosLimiares', secao: 'alertas', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true, escopo: 'PROJETO' },
  ],
  validar: (d) => ({
    ...ordemDeDatas(d, 'dataInicio', 'dataFim', 'O término não pode ser antes do início'),
    ...validarEtapasFinanceiro(d),
  }),
  // Ao editar, as etapas financeiras que o projeto já tem voltam para o campo (uma só "Etapa Única" automática,
  // que acompanha o valor aprovado do projeto, fica de fora: o campo vazio significa "só a Etapa Única").
  paraFormulario: (registro, listas) => ({
    ...registro,
    coordenadorId: registro.coordenadorId ?? (registro.coordenador ? COORDENADOR_LEGADO : ''),
    etapasFinanceiro: linhasDasEtapas(registro, listas.etapasFinanceiro),
  }),
  // Mexer nos valores das etapas redistribui as rubricas de todo o projeto; com etapa já encerrada (saldo
  // repassado), isso pede confirmação explícita — o aviso entra no diálogo de salvar.
  avisoAoSalvar: ({ dados, inicial, emEdicao, listas }) => {
    if (!emEdicao) return null
    const resumo = (linhas) =>
      JSON.stringify(
        (linhas ?? []).filter((l) => l.numero || l.valorDistribuido).map((l) => [Number(l.numero), Number(l.valorDistribuido) || 0])
      )
    if (resumo(dados.etapasFinanceiro) === resumo(inicial.etapasFinanceiro)) return null
    const encerradas = (listas.etapasFinanceiro ?? []).filter((e) => e.projetoId === inicial.id && e.status === 'encerrada')
    return encerradas.length > 0
      ? `Atenção: ${encerradas.map((e) => `Etapa ${e.numero}`).join(', ')} já ${encerradas.length > 1 ? 'foram encerradas' : 'foi encerrada'}. Alterar as etapas redistribui as rubricas de todo o projeto, inclusive nas etapas encerradas. Confirme só se tiver certeza.`
      : 'Alterar as etapas redistribui as rubricas de todo o projeto: as fatias por etapa são sempre calculadas pelo sistema.'
  },
}
