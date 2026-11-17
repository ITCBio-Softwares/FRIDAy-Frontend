import { statusMetaOuEtapaOpcoes } from '../../data/enums'
import { ordemDeDatas } from '../auxiliares'

export const etapa = {
  titulo: 'Nova Etapa',
  recurso: 'etapas',
  lista: '/projetos',
  ajuda: 'Etapa operacional de uma meta, com prazos planejados e reais. Produtos ligados a ela ficam sem etapa se ela for inativada.',
  escopoLimiar: 'ETAPA', // pra onde "+ Adicionar limiar" manda os limiares novos (ver sincronizarLimiares)
  campos: [
    // Só do front: serve para a lista de metas mostrar as do projeto escolhido (a etapa pertence a uma meta, não ao projeto
    // direto). Não vai para o Backend (ver `paraPayload`); ao editar, vem da meta da etapa.
    {
      chave: 'projetoId',
      rotulo: 'Projeto (para escolher a meta)',
      tipo: 'select',
      opcoes: 'projetos',
      virtual: true,
      editavelEmEdicao: false,
    },
    {
      chave: 'metaId',
      rotulo: 'Meta',
      tipo: 'select',
      opcoes: 'metas',
      filtrarPor: 'projetoId',
      obrigatorio: true,
      editavelEmEdicao: false,
    },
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
    { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true, escopo: 'ETAPA' },
  ],
  // Ao editar, os responsáveis que a etapa já tem (objetos completos) voltam para o campo.
  paraFormulario: (registro, listas) => ({
    ...registro,
    projetoId: (listas.metas ?? []).find((m) => m.id === registro.metaId)?.projetoId,
    responsaveisIds: (registro.responsaveis ?? []).map(({ id, nome, email }) => ({ id, nome, email: email ?? '' })),
  }),
  // `projetoId` é só filtro do formulário: o Backend recebe a meta (`metaId`).
  paraPayload: ({ projetoId: _projetoId, ...resto }) => resto,
  validar: (d) => ({
    ...ordemDeDatas(d, 'dataInicioPrevista', 'dataFimPrevista', 'O término previsto não pode ser antes do início'),
    ...ordemDeDatas(d, 'dataInicioReal', 'dataFimReal', 'O término real não pode ser antes do início'),
  }),
}
