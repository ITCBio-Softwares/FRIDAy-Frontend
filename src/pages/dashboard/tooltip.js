// Props comuns dos Tooltip dos gráficos. Sem animação nem pointer-events, e preso à área do gráfico:
// um tooltip alto (barras empilhadas) que vazava para fora fazia a rolagem da página aparecer e sumir,
// o gráfico mudava de largura e o tooltip piscava.
export const propsTooltip = {
  isAnimationActive: false,
  allowEscapeViewBox: { x: false, y: false },
  wrapperStyle: { pointerEvents: 'none', zIndex: 20 },
  contentStyle: { fontSize: 12, padding: '6px 10px' },
  itemStyle: { padding: 0 },
}
