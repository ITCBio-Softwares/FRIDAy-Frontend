// Paleta dos gráficos do Dashboard, em hexadecimal — mesmas cores de src/index.css: o recharts desenha em
// SVG puro e nem todo navegador resolve var(--...) num atributo fill de biblioteca externa.
export const PALETA = ['#488399', '#8366C9', '#E2735F', '#D9A441', '#4F7FBF', '#7ED957', '#C45B8A', '#9abac6']

// Uma cor por índice que nunca se repete nem fica parecida com outra, mesmo com mais itens do que cores na
// paleta: os primeiros usam a paleta de marca (a mesma dos outros gráficos do Dashboard); a partir daí, matizes
// HSL espaçados pelo ângulo áureo (~137,5°) — a técnica padrão pra gerar N cores categóricas sempre bem
// distantes entre si no círculo de cores, por maior que N seja (diferente de clarear a mesma base em "voltas":
// testado e um dos 8 tons de marca (cinza azulado) já É, por design, um tom claro do primeiro (petróleo), então
// clarear o primeiro de novo pra uma posição alta acabava batendo quase exatamente nele).
export function corPorIndice(indice, paleta = PALETA) {
  if (indice < paleta.length) return paleta[indice]
  const matiz = (indice * 137.508) % 360
  return `hsl(${matiz.toFixed(1)}, 60%, 55%)`
}
