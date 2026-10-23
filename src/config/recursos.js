// Telas prontas no código mas escondidas do usuário por enquanto. Cada uma é ligada por uma variável
// VITE_RECURSO_* (ver .env); mudar o valor exige gerar o build de novo. Detalhes em docs/ESTRUTURA.md.

// Uma chave está ligada com 'true' ou '1', em qualquer caixa e com espaços em volta ('True', ' 1 '). Qualquer
// outra coisa, ou a variável ausente, deixa desligada.
export const ligado = (valor) =>
  ['true', '1'].includes(
    String(valor ?? '')
      .trim()
      .toLowerCase()
  )

export const RECURSOS = Object.freeze({
  // Página "Cronograma Gantt" (/cronograma): some do menu e a URL redireciona para /dashboard. A aba
  // "Cronograma" do projeto (árvore de metas e etapas) é outra tela e continua ativa.
  gantt: ligado(import.meta.env.VITE_RECURSO_GANTT),
  // Atalho "Novo limiar de alerta" no hub /novo. O "+" do Painel de Risco do projeto não depende desta chave.
  limiares: ligado(import.meta.env.VITE_RECURSO_LIMIARES),
  // Página "Histórico de atividades" (/historico) e o relógio na barra superior. Por ora só existe no backend
  // falso (src/api/mock): ligada em .env.mock, desligada no .env.
  historico: ligado(import.meta.env.VITE_RECURSO_HISTORICO),
})
