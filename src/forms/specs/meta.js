import { statusMetaOuEtapaOpcoes } from '../../data/enums'

export const meta = {
  titulo: 'Nova Meta',
  recurso: 'metas',
  lista: '/projetos',
  ajuda: 'Meta física do convênio. Inativar uma meta inativa também as suas etapas e os seus produtos.',
  voltarPara: (d) => (d.projetoId ? `/projetos/${d.projetoId}?aba=plano` : '/projetos'),
  escopoLimiar: 'META', // pra onde "+ Adicionar limiar" manda os limiares novos (ver sincronizarLimiares)
  campos: [
    { chave: 'projetoId', rotulo: 'Projeto', tipo: 'select', opcoes: 'projetos', obrigatorio: true, editavelEmEdicao: false },
    { chave: 'numero', rotulo: 'Número (sequencial)', tipo: 'inteiro', min: 1 },
    { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true, minLen: 3, maxLen: 200 },
    { chave: 'objetivo', rotulo: 'Objetivo', tipo: 'area' },
    { chave: 'status', rotulo: 'Status', tipo: 'select', opcoes: statusMetaOuEtapaOpcoes, padrao: 'A_INICIAR' },
    { chave: 'novosLimiares', rotulo: 'Limiares de alerta', tipo: 'limiares', virtual: true, escopo: 'META' },
  ],
}
