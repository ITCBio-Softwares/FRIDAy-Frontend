// Paleta do gráfico "Natureza das Rubricas de cada Projeto" (11 cores escolhidas, 13/10/2026) — em
// hexadecimal: o recharts desenha em SVG puro e nem todo navegador resolve var(--...) num atributo fill de
// biblioteca externa.
export const PALETA = ['#AACC96', '#25533F', '#F4BEAE', '#52A5CE', '#FF7BAC', '#876029', '#6D1F42', '#D3B6D3', '#EFCE7B', '#B8CEE8', '#EF6F3C']

// Uma cor pra cada um dos `quantidade` itens (na ordem deles), repetindo as cores da paleta quando há mais
// itens do que cores (há 21 naturezas de despesa pra 11 cores — ver GraficoNaturezaRubricas.jsx): a cada
// item, escolhe a cor MENOS usada até ali (nunca a mesma da posição anterior, pra repetições nunca ficarem
// lado a lado). Monte o array uma vez, pela quantidade fixa de itens, e indexe pela posição fixa de cada um
// nela — assim a cor de um item não muda se outros desaparecerem de um recorte filtrado.
export function distribuirCores(quantidade, paleta = PALETA) {
  const usos = new Array(paleta.length).fill(0)
  const cores = []
  let anterior = -1
  for (let i = 0; i < quantidade; i++) {
    const porUso = paleta.map((_, indice) => indice).sort((a, b) => usos[a] - usos[b])
    const escolhida = porUso.find((indice) => indice !== anterior) ?? porUso[0]
    cores.push(paleta[escolhida])
    usos[escolhida]++
    anterior = escolhida
  }
  return cores
}
