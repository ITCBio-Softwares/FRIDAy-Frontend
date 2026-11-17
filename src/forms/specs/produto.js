import { statusProdutoOpcoes } from '../../data/enums'
import { ordemDeDatas } from '../auxiliares'

export const produto = {
  titulo: 'Novo Produto',
  recurso: 'produtos',
  lista: '/projetos',
  ajuda: 'Entrega formal e auditável, ligada a um projeto e, se quiser, a uma meta e a uma etapa dele.',
  voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=plano` : '/projetos'),
  escopoLimiar: 'PRODUTO', // pra onde "+ Adicionar limiar" manda os limiares novos (ver sincronizarLimiares)
  campos: [
    { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true },
    { chave: 'metaId', rotulo: 'Meta (opcional)', tipo: 'select', opcoes: 'metas', filtrarPor: 'projetoId' },
    { chave: 'etapaId', rotulo: 'Etapa (opcional)', tipo: 'select', opcoes: 'etapas', filtrarPor: 'metaId' },
    { chave: 'titulo', rotulo: 'Título da entrega', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
    { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusProdutoOpcoes, padrao: 'PLANEJADO' },
    { chave: 'dataInicioPrevista', rotulo: 'Início previsto', tipo: 'data' },
    { chave: 'dataEntregaPrevista', rotulo: 'Entrega prevista', tipo: 'data' },
    { chave: 'dataInicioReal', rotulo: 'Início real', tipo: 'data' },
    { chave: 'dataEntregaReal', rotulo: 'Entrega real', tipo: 'data' },
    { chave: 'linkPasta', rotulo: 'Link da pasta com o produto', tipo: 'url' },
    { chave: 'ativo', rotulo: 'Produto ativo', tipo: 'booleano', padrao: true },
    { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true, escopo: 'PRODUTO' },
  ],
  validar: (d) => ({
    ...ordemDeDatas(d, 'dataInicioPrevista', 'dataEntregaPrevista', 'A entrega prevista não pode ser antes do início'),
    ...ordemDeDatas(d, 'dataInicioReal', 'dataEntregaReal', 'A entrega real não pode ser antes do início'),
  }),
}
