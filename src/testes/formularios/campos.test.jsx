import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { InputNumerico } from '../../components/formulario/campos/InputNumerico'

// `InputNumerico` é controlado (recebe `valor`/`aoMudar`): o wrapper guarda o estado, igual um formulário de
// verdade faria, pra testar o ciclo completo (digitar → aoMudar → nova formatação exibida).
function Harness(props) {
  const [valor, setValor] = useState(props.inicial ?? '')
  return <InputNumerico {...props} valor={valor} aoMudar={setValor} aria-label="valor" />
}

describe('InputNumerico', () => {
  it('mostra separador de milhar ao digitar um número inteiro grande', async () => {
    const usuario = userEvent.setup()
    render(<Harness />)
    await usuario.type(screen.getByRole('textbox', { name: 'valor' }), '4283491')
    expect(screen.getByRole('textbox', { name: 'valor' })).toHaveValue('4.283.491')
  })

  it('aceita vírgula decimal, formatando a parte inteira e mantendo a decimal como digitada', async () => {
    const usuario = userEvent.setup()
    render(<Harness />)
    await usuario.type(screen.getByRole('textbox', { name: 'valor' }), '1234567,8')
    expect(screen.getByRole('textbox', { name: 'valor' })).toHaveValue('1.234.567,8')
  })

  it('com aceitaDecimal=false, ignora a vírgula e trava em dígitos inteiros', async () => {
    const usuario = userEvent.setup()
    render(<Harness aceitaDecimal={false} />)
    await usuario.type(screen.getByRole('textbox', { name: 'valor' }), '12,5')
    expect(screen.getByRole('textbox', { name: 'valor' })).toHaveValue('125')
  })

  it('sem permiteNegativo, ignora o sinal de menos', async () => {
    const usuario = userEvent.setup()
    render(<Harness />)
    await usuario.type(screen.getByRole('textbox', { name: 'valor' }), '-50')
    expect(screen.getByRole('textbox', { name: 'valor' })).toHaveValue('50')
  })

  it('com permiteNegativo, mantém o sinal de menos no início', async () => {
    const usuario = userEvent.setup()
    render(<Harness permiteNegativo />)
    await usuario.type(screen.getByRole('textbox', { name: 'valor' }), '-1500')
    expect(screen.getByRole('textbox', { name: 'valor' })).toHaveValue('-1.500')
  })

  it('mostra um valor inicial com centavos já formatado (edição de um registro existente)', () => {
    render(<Harness inicial="950000.00" />)
    expect(screen.getByRole('textbox', { name: 'valor' })).toHaveValue('950.000,00')
  })

  it('apagar um dígito do meio reformata sem perder os outros', async () => {
    const usuario = userEvent.setup()
    render(<Harness inicial="1234567" />)
    const campo = screen.getByRole('textbox', { name: 'valor' })
    expect(campo).toHaveValue('1.234.567')
    campo.focus()
    campo.setSelectionRange(3, 4) // seleciona o "3" de "1.234.567"
    await usuario.keyboard('{Backspace}')
    expect(campo).toHaveValue('124.567')
  })
})
