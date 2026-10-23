// Separador de milhar (pt-BR: ponto) e decimal (vírgula) ao digitar — o valor que chega em `aoMudar`
// continua sendo o número "cru" de sempre (ponto decimal, sem separador de milhar), pra não mudar nada no
// resto do formulário (validacao.js, paraPayload). `<input type="number">` não aceita esses caracteres de
// formatação, por isso o controle é um `type="text"` com `inputMode` numérico.
const SEPARADOR_MILHAR = /\B(?=(\d{3})+(?!\d))/g

function formatarParaExibir(bruto) {
  if (bruto === '' || bruto == null) return ''
  const negativo = String(bruto).startsWith('-')
  const [inteira, decimal] = String(bruto)
    .slice(negativo ? 1 : 0)
    .split('.')
  const inteiraComPontos = inteira.replace(SEPARADOR_MILHAR, '.')
  const semSinal = decimal !== undefined ? `${inteiraComPontos},${decimal}` : inteiraComPontos
  return negativo ? `-${semSinal}` : semSinal
}

// Dígitos e, se o campo aceita decimal, uma vírgula (que vira ponto no valor cru); um "-" bem no início,
// se o campo aceita negativo (ex.: repasse de saldo negativo ao encerrar etapa).
function paraValorCru(exibido, aceitaDecimal, permiteNegativo) {
  const negativo = permiteNegativo && exibido.trim().startsWith('-')
  const limpo = exibido.replace(aceitaDecimal ? /[^\d,]/g : /\D/g, '')
  const [inteira, ...resto] = limpo.split(',')
  const semSinal = aceitaDecimal && resto.length ? `${inteira}.${resto.join('')}` : inteira
  return negativo ? `-${semSinal}` : semSinal
}

const CARACTERE_RELEVANTE = /[\d,-]/

// Pra manter o cursor no lugar certo depois de reformatar a cada tecla: conta quantos dígitos (vírgula ou
// sinal de negativo) tinha antes do cursor no texto digitado, e devolve a posição depois do mesmo tanto no
// texto já formatado.
const contarRelevantes = (texto, ateIndice) => (texto.slice(0, ateIndice).match(/[\d,-]/g) ?? []).length
function posicaoApos(texto, n) {
  if (n <= 0) return 0
  let contados = 0
  for (let i = 0; i < texto.length; i++) {
    if (CARACTERE_RELEVANTE.test(texto[i])) {
      contados++
      if (contados === n) return i + 1
    }
  }
  return texto.length
}

// Input numérico com separador de milhar ao digitar. `aceitaDecimal: false` trava em dígitos inteiros (ex.:
// número da etapa); `permiteNegativo` libera um "-" no início (ex.: repasse de saldo negativo). Exportado
// pra quem monta um campo numérico avulso fora do fluxo normal (modais de limiares e de encerrar etapa, o
// filtro de faixa da Consulta Financeira).
export function InputNumerico({ aceitaDecimal = true, permiteNegativo = false, valor, aoMudar, className, ...props }) {
  const aoDigitar = (e) => {
    const campo = e.target
    const cursor = campo.selectionStart ?? campo.value.length
    const relevantesAntes = contarRelevantes(campo.value, cursor)
    const cru = paraValorCru(campo.value, aceitaDecimal, permiteNegativo)
    aoMudar(cru)
    const exibidoDepois = formatarParaExibir(cru)
    requestAnimationFrame(() => {
      if (document.activeElement !== campo) return
      const pos = posicaoApos(exibidoDepois, relevantesAntes)
      campo.setSelectionRange(pos, pos)
    })
  }

  return (
    <input
      {...props}
      type="text"
      inputMode={aceitaDecimal ? 'decimal' : 'numeric'}
      value={formatarParaExibir(valor)}
      onChange={aoDigitar}
      className={className}
    />
  )
}
