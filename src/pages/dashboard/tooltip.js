// Props comuns dos Tooltip dos gráficos. Sem animação nem pointer-events, e preso à área do gráfico:
// um tooltip alto (barras empilhadas) que vazava para fora fazia a rolagem da página aparecer e sumir,
// o gráfico mudava de largura e o tooltip piscava.
export const propsTooltip = {
  isAnimationActive: false,
  allowEscapeViewBox: { x: false, y: false },
  wrapperStyle: { pointerEvents: 'none', zIndex: 20 },
  // Cores pelas variáveis do tema: no escuro a caixa não fica branca. O realce da barra sob o mouse é o `cursor`,
  // ajustado no tema escuro em index.css (.recharts-tooltip-cursor).
  contentStyle: {
    fontSize: 12,
    padding: '6px 10px',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-ink)',
  },
  labelStyle: { color: 'var(--color-muted-3)' },
  itemStyle: { padding: 0 },
}
