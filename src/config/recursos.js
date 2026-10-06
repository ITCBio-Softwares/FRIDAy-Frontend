// Chaves de recursos: telas prontas no código mas escondidas do usuário por enquanto.
// Para reativar uma delas sem mexer no código, defina a variável no .env e gere o build de novo.
export const RECURSOS = {
  // Página "Cronograma Gantt" (/cronograma). Escondida: some da barra lateral e da tela inicial,
  // e abrir a URL redireciona para /inicio. Reativar: VITE_RECURSO_GANTT=true.
  // A aba "Cronograma" do projeto (árvore de metas e etapas, ex-"Planejamento Físico") NÃO faz parte
  // dela e continua ativa — nomes parecidos, telas diferentes.
  gantt: import.meta.env.VITE_RECURSO_GANTT === 'true',
  // Limiares de alerta (criar, editar e excluir). Escondidos porque o backend ainda não tem o router de limiares:
  // os 4 limiares padrão nascem junto com o projeto e a tela do projeto só os lista. Reativar: VITE_RECURSO_LIMIARES=true.
  limiares: import.meta.env.VITE_RECURSO_LIMIARES === 'true',
}
