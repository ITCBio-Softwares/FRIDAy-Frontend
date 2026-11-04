import { statusMetaOuEtapaOpcoes } from '../../data/enums'
import { RECURSOS } from '../../config/recursos'
import { ordemDeDatas } from '../auxiliares'

export const etapa = {
  titulo: 'Nova Etapa',
  recurso: 'etapas',
  lista: RECURSOS.gantt ? '/cronograma' : '/projetos', // o Gantt está escondido (src/config/recursos.js)
  ajuda: 'Etapa operacional de uma meta, com prazos planejados e reais. Produtos ligados a ela ficam sem etapa se ela for inativada.',
  campos: [
    { chave: 'metaId', rotulo: 'Meta', tipo: 'select', opcoes: 'metas', obrigatorio: true, editavelEmEdicao: false },
    { chave: 'numero', rotulo: 'Número (sequencial)', tipo: 'inteiro', min: 1 },
    { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
    { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, padrao: 'A_INICIAR' },
    { chave: 'dataInicioPrevista', rotulo: 'Início previsto', tipo: 'data' },
    { chave: 'dataFimPrevista', rotulo: 'Término previsto', tipo: 'data' },
    { chave: 'dataInicioReal', rotulo: 'Início real', tipo: 'data' },
    { chave: 'dataFimReal', rotulo: 'Término real', tipo: 'data' },
    { chave: 'descricao', rotulo: 'Descrição', tipo: 'area' },
    { chave: 'acoes', rotulo: 'Ações previstas', tipo: 'area' },
    { chave: 'justificativaAtraso', rotulo: 'Justificativa de atraso', tipo: 'area' },
    // Responsáveis da etapa, escolhidos no cadastro global (N–N): vai `responsaveisIds` (ids). O `PUT` substitui a
    // lista inteira (`[]` tira todos), por isso o campo manda sempre todos, não só os novos.
    { chave: 'responsaveisIds', rotulo: 'Responsáveis', tipo: 'listaResponsaveis', requerListas: ['responsaveis'] },
  ],
  // Ao editar, os responsáveis que a etapa já tem (objetos completos) voltam para o campo.
  paraFormulario: (registro) => ({
    ...registro,
    responsaveisIds: (registro.responsaveis ?? []).map(({ id, nome, email }) => ({ id, nome, email: email ?? '' })),
  }),
  validar: (d) => ({
    ...ordemDeDatas(d, 'dataInicioPrevista', 'dataFimPrevista', 'O término previsto não pode ser antes do início'),
    ...ordemDeDatas(d, 'dataInicioReal', 'dataFimReal', 'O término real não pode ser antes do início'),
  }),
}
