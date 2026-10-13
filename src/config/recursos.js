// Chaves de recursos: telas prontas no código mas escondidas do usuário por enquanto.
// Para reativar uma delas sem mexer no código, defina a variável no .env e gere o build de novo.
export const RECURSOS = {
  // Página "Cronograma Gantt" (/cronograma). Escondida: some da barra lateral,
  // e abrir a URL redireciona para /dashboard. Reativar: VITE_RECURSO_GANTT=true.
  // A aba "Cronograma" do projeto (árvore de metas e etapas, ex-"Planejamento Físico") NÃO faz parte
  // dela e continua ativa — nomes parecidos, telas diferentes.
  gantt: import.meta.env.VITE_RECURSO_GANTT === 'true',
  // Atalho "Novo limiar de alerta" no hub de cadastro (/novo, NovoElemento.jsx). O router de limiares já
  // existe no backend (commits c4a949b/3db24f8) e o formulário já fala o schema novo (nome, valor, carater,
  // escopo, escopoId, cor) — o "+" do Painel de Risco do projeto cria um limiar independente desta chave;
  // ela só esconde o atalho redundante no hub geral. Reativar: VITE_RECURSO_LIMIARES=true.
  limiares: import.meta.env.VITE_RECURSO_LIMIARES === 'true',
}
