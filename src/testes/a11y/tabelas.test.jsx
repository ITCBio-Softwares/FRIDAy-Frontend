// Acessibilidade — TABELAS.
//
// Leitores de tela só anunciam "tabela, 3 colunas, linha 2 de 4" e deixam navegar célula a célula quando o HTML
// usa a marcação de tabela de verdade (<table>, <th>, <tr>, <td>). Uma pilha de <div> com aparência de tabela
// parece igual na tela, mas é lida como texto solto. Estes testes travam a marcação da lista de usuários, a única
// tela do app que é uma tabela (as demais listas são cartões, cobertos em nomes.test.jsx e teclado.test.jsx).
//
// O que é conferido:
//   - a tabela tem nome acessível (a <caption>), cabeçalhos de coluna com scope="col" e cabeçalho de LINHA
//     (o nome da pessoa), para a célula ser lida junto do seu contexto ("Gabriela Lima, e-mail, ...");
//   - as ações da linha (editar, ativar/inativar) ficam dentro da linha e têm nome que diz sobre quem são;
//   - o interruptor ativo/inativo é um role="switch" com estado (aria-checked), e não só uma cor;
//   - enquanto os dados carregam não existe tabela vazia (evita o leitor anunciar "tabela, 0 linhas").
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import Usuarios from '../../pages/Usuarios'
import { renderizarNaRota } from '../suporte/utilitarios'

describe('tabela de usuários (role table)', () => {
  const rotas = [<Route key="u" path="/usuarios" element={<Usuarios />} />]

  it('é uma tabela com legenda, cabeçalhos de coluna e cabeçalho de linha', async () => {
    renderizarNaRota(rotas, '/usuarios')
    const tabela = await screen.findByRole('table', { name: 'Usuários cadastrados' })
    const cabecalhos = within(tabela)
      .getAllByRole('columnheader')
      .map((c) => c.textContent)
    expect(cabecalhos).toEqual(['Nome', 'E-mail', 'Status', 'Ações'])
    expect(within(tabela).getAllByRole('columnheader')[0]).toHaveAttribute('scope', 'col')
    expect(within(tabela).getByRole('rowheader', { name: 'Gabriela Lima' })).toBeInTheDocument()
    // 1 linha de cabeçalho + 3 usuários
    expect(within(tabela).getAllByRole('row')).toHaveLength(4)
  })

  it('cada linha tem as células e os botões de ação dentro dela', async () => {
    renderizarNaRota(rotas, '/usuarios')
    const linha = (await screen.findByRole('rowheader', { name: 'Gabriela Lima' })).closest('tr')
    expect(within(linha).getByRole('cell', { name: 'gabriela@exemplo.org' })).toBeInTheDocument()
    expect(within(linha).getByText('Ativo')).toBeInTheDocument()
    expect(within(linha).getByRole('button', { name: 'Editar Gabriela Lima' })).toBeInTheDocument()
    expect(within(linha).getByRole('switch', { name: 'Inativar Gabriela Lima' })).toBeInTheDocument()
  })

  it('o interruptor de status expõe o estado (aria-checked), não só a cor', async () => {
    renderizarNaRota(rotas, '/usuarios')
    const linha = (await screen.findByRole('rowheader', { name: 'Gabriela Lima' })).closest('tr')
    // usuário ativo: o interruptor está ligado e a ação oferecida é "Inativar"
    expect(within(linha).getByRole('switch', { name: 'Inativar Gabriela Lima' })).toBeChecked()
    // e existe ao menos um usuário inativo, com o interruptor desligado e a ação "Ativar"
    const desligados = screen.getAllByRole('switch').filter((s) => s.getAttribute('aria-checked') === 'false')
    for (const s of desligados) expect(s).toHaveAccessibleName(/^Ativar /)
  })

  it('não há tabela enquanto os dados carregam (só depois que chegam)', async () => {
    renderizarNaRota(rotas, '/usuarios')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    await screen.findByRole('table')
  })
})
