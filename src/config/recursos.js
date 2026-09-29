// Chaves de recursos: telas prontas no código mas escondidas do usuário por enquanto.
// Para reativar uma delas sem mexer no código, defina a variável no .env e gere o build de novo.
export const RECURSOS = {
  // Página "Cronograma Gantt" (/cronograma). Escondida: some da barra lateral e da tela inicial,
  // e abrir a URL redireciona para /inicio. Reativar: VITE_RECURSO_GANTT=true.
  // A aba "Planejamento Físico" do projeto (árvore de metas e etapas) NÃO faz parte dela e continua ativa.
  gantt: import.meta.env.VITE_RECURSO_GANTT === 'true',
}
