import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { servicos } from '../../api/servicos'
import { localAtual, renderizarNaRota } from '../suporte/utilitarios'

// Páginas de destino simples: só importa para onde a tela de formulário manda a pessoa.
const destinos = [
  <Route key="fin" path="/financiadores" element={<div>Tela de financiadores</div>} />,
  <Route key="proj" path="/projetos" element={<div>Tela de projetos</div>} />,
  <Route key="projd" path="/projetos/:id" element={<div>Detalhe do projeto</div>} />,
  <Route key="usr" path="/usuarios" element={<div>Tela de usuários</div>} />,
  <Route key="dash" path="/dashboard" element={<div>Tela do dashboard</div>} />,
]

describe('formulário de dedução: rubrica, etapa e saldo', () => {
  const escolher = async (usuario, nome) =>
    usuario.selectOptions(screen.getByRole('combobox', { name: /Rubrica e etapa/ }), await screen.findByRole('option', { name: nome }))

  it('a pessoa escolhe a rubrica e a etapa; ao lado aparece o saldo dessa fatia', async () => {
    const { usuario } = renderizarNaRota(destinos, '/deducoes/novo')
    expect((await screen.findByRole('status', { name: 'Saldo restante da rubrica' })).textContent).toBe('—') // nada escolhido

    await escolher(usuario, /^Reagentes \(PROJ-01\)$/) // projeto com uma etapa só: sem "Etapa N" no nome
    // Reagentes: aprovado 250.000 − dedução de 48.500
    await waitFor(() => expect(screen.getByRole('status', { name: 'Saldo restante da rubrica' })).toHaveTextContent(/201\.500,00/))
  })

  it('projeto com várias etapas lista uma opção por etapa aberta, cada uma com o próprio saldo', async () => {
    const { usuario } = renderizarNaRota(destinos, '/deducoes/novo')
    await escolher(usuario, /^Equipamentos — Etapa 2 \(/)
    // Equipamentos na etapa 2: 40.625 + 10.000 recebidos − 20.000 deduzidos
    await waitFor(() => expect(screen.getByRole('status', { name: 'Saldo restante da rubrica' })).toHaveTextContent(/30\.625,00/))
    // Etapa 3 (também aberta) tem saldo diferente; a Etapa 1 (encerrada) nem aparece pra escolher — ver
    // "não oferece fatia de etapa já encerrada" em financeiros.test.jsx.
    await escolher(usuario, /^Equipamentos — Etapa 3 \(/)
    await waitFor(() => expect(screen.getByRole('status', { name: 'Saldo restante da rubrica' })).not.toHaveTextContent(/30\.625,00/))
    expect(screen.queryByRole('option', { name: /^Equipamentos — Etapa 1 \(/ })).not.toBeInTheDocument()
  })

  it('dedução que deixa a rubrica no negativo avisa na confirmação, mas deixa salvar', async () => {
    const { usuario } = renderizarNaRota(destinos, '/deducoes/novo')
    await escolher(usuario, /^Reagentes \(PROJ-01\)$/)
    await usuario.click(screen.getByRole('button', { name: /Adicionar item/ }))
    await usuario.selectOptions(screen.getByRole('combobox', { name: /Tipo do item 1/ }), 'produto')
    await usuario.type(screen.getByRole('textbox', { name: /Descrição do item 1/ }), 'Compra grande')
    await usuario.type(screen.getByRole('textbox', { name: /Valor do item 1/ }), '300000')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo).toHaveTextContent(/Isso deixará a rubrica .* em .*98\.500,00/)
    expect(within(dialogo).getByRole('button', { name: 'Salvar' })).toBeEnabled()
  })
})

describe('tela de criação', () => {
  it('é um formulário com nome acessível, título, ajuda e sem botão Inativar', async () => {
    renderizarNaRota(destinos, '/financiadores/novo')
    expect(screen.getByRole('form', { name: 'Novo Financiador' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Novo Financiador' })).toBeInTheDocument()
    expect(screen.getByText(/não pode ser inativado/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Inativar' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Financiadores' })).toHaveAttribute('href', '/financiadores')
  })

  it('mostra os erros por campo e move o foco para o primeiro inválido', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const nome = screen.getByRole('textbox', { name: /Nome do financiador/ })
    expect(nome).toBeInvalid()
    expect(screen.getByText('Campo obrigatório')).toBeInTheDocument()
    expect(nome).toHaveFocus()
    // 5 financiadores no mock agora (3 originais + ITCBio/EPESA do seed_financeiro_mock).
    expect(await servicos.financiadores.listar()).toHaveLength(5)
  })

  it('salva, avisa e volta para a tela de origem', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome do financiador/ }), 'Novo Parceiro')
    await usuario.type(screen.getByRole('textbox', { name: 'Sigla' }), 'NP')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Tela de financiadores')).toBeInTheDocument()
    expect(localAtual()).toBe('/financiadores')
    expect(screen.getByRole('status')).toHaveTextContent('Financiador — registro salvo')
    const criado = (await servicos.financiadores.listar()).find((f) => f.nome === 'Novo Parceiro')
    expect(criado).toMatchObject({ sigla: 'NP', ativo: true })
  })

  it('pede confirmação antes de gravar; "Continuar editando" não salva nada', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome do financiador/ }), 'Em Dúvida')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))

    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Salvar financiador?')).toBeInTheDocument()
    expect((await servicos.financiadores.listar()).some((f) => f.nome === 'Em Dúvida')).toBe(false)

    await usuario.click(within(dialogo).getByRole('button', { name: 'Continuar editando' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localAtual()).toBe('/financiadores/novo')
    expect((await servicos.financiadores.listar()).some((f) => f.nome === 'Em Dúvida')).toBe(false)
  })

  it('mostra a mensagem do servidor quando ele recusa (e-mail repetido) e não sai da tela', async () => {
    const { usuario } = renderizarNaRota(destinos, '/usuarios/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome/ }), 'Fulano')
    await usuario.type(screen.getByRole('textbox', { name: /E-mail/ }), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText(/Senha/), 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Já existe/)
    expect(localAtual()).toBe('/usuarios/novo')
  })

  it('a URL pré-preenche campos (rubrica de um projeto)', async () => {
    renderizarNaRota(destinos, '/rubricas/novo?projetoId=p1')
    const projeto = screen.getByRole('combobox', { name: /Projeto/ })
    await waitFor(() => expect(projeto).toHaveValue('p1'))
    expect(screen.getByRole('checkbox', { name: 'Rubrica ativa' })).toBeChecked()
  })

  it('rubrica: a conta é opcional, vem com a conta do projeto e pode ser trocada', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/novo?projetoId=p1')
    const conta = screen.getByRole('combobox', { name: /^Conta/ })
    expect(conta).not.toBeRequired()
    await waitFor(() => expect(conta).toHaveValue('cta-bnb')) // conta do PROJ-01

    // trocar de projeto leva a conta junto (a pessoa ainda não escolheu outra)
    await usuario.selectOptions(screen.getByRole('combobox', { name: /Projeto/ }), 'p2')
    await waitFor(() => expect(conta).toHaveValue('cta-facepe'))

    // depois de escolher outra conta à mão, trocar o projeto não a sobrescreve
    await usuario.selectOptions(conta, 'cta-itcbio')
    await usuario.selectOptions(screen.getByRole('combobox', { name: /Projeto/ }), 'p3')
    expect(conta).toHaveValue('cta-itcbio')
  })

  it('rubrica: o preenchimento automático da conta não conta como alteração (cancelar sai direto)', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/novo?projetoId=p1')
    await waitFor(() => expect(screen.getByRole('combobox', { name: /^Conta/ })).toHaveValue('cta-bnb'))
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('rubrica: a natureza da despesa é filtrada pela categoria escolhida', async () => {
    const { usuario } = renderizarNaRota(destinos, '/rubricas/novo')
    const categoria = screen.getByRole('combobox', { name: 'Categoria' })
    const natureza = screen.getByRole('combobox', { name: /Natureza da despesa/ })
    // sem categoria escolhida: todas as naturezas aparecem
    expect(within(natureza).getAllByRole('option').length).toBeGreaterThan(10)

    await usuario.selectOptions(categoria, 'MATERIAL_PERMANENTE')
    expect(
      within(natureza)
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['Selecione…', 'Equipamento'])

    await usuario.selectOptions(categoria, 'SERVICO_TERCEIRO')
    expect(within(natureza).getByRole('option', { name: 'Análises' })).toBeInTheDocument()
    expect(within(natureza).queryByRole('option', { name: 'Equipamento' })).not.toBeInTheDocument()
  })

  it('valores padrão: meta começa "A Iniciar"', async () => {
    renderizarNaRota(destinos, '/metas/novo')
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('A_INICIAR')
  })

  it('cancelar sem alterações volta direto; com alterações pede confirmação', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome do financiador/ }), 'Rascunho')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Descartar alterações?')).toBeInTheDocument()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Continuar editando' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localAtual()).toBe('/financiadores/novo')

    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Descartar' }))
    expect(await screen.findByText('Tela de financiadores')).toBeInTheDocument()
  })

  it('sair por um link (não só pelo Cancelar) com alterações também pede confirmação', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome do financiador/ }), 'Rascunho')
    await usuario.click(screen.getByRole('link', { name: 'Financiadores' })) // trilha no topo do formulário

    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Descartar alterações?')).toBeInTheDocument()
    expect(localAtual()).toBe('/financiadores/novo') // ainda não navegou: espera a confirmação

    await usuario.click(within(dialogo).getByRole('button', { name: 'Descartar' }))
    expect(await screen.findByText('Tela de financiadores')).toBeInTheDocument()
  })

  it('cancelar sem mexer em nada não pergunta', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(await screen.findByText('Tela de financiadores')).toBeInTheDocument()
  })

  it('a senha do usuário segue a regra do backend e mostra o erro sob o campo', async () => {
    const { usuario } = renderizarNaRota(destinos, '/usuarios/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome/ }), 'Fulano')
    await usuario.type(screen.getByRole('textbox', { name: /E-mail/ }), 'fulano@exemplo.org')
    await usuario.type(screen.getByLabelText(/Senha/), 'senhafraca')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText(/A senha precisa ter/)).toBeInTheDocument()
    expect(localAtual()).toBe('/usuarios/novo')
  })

  it('o projeto novo começa com a instituição ITCBIO e deixa escolher UFPE', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/novo')
    const instituicao = await screen.findByRole('combobox', { name: /Instituição/ })
    expect(instituicao).toHaveValue('ITCBIO')
    await usuario.selectOptions(instituicao, 'UFPE')
    expect(instituicao).toHaveValue('UFPE')
  })

  it('o produto exige o projeto; a meta e a etapa só listam o que é do projeto escolhido', async () => {
    const { usuario } = renderizarNaRota(destinos, '/produtos/novo')
    const projeto = await screen.findByRole('combobox', { name: /Projeto/ })
    const meta = screen.getByRole('combobox', { name: /Meta/ })
    await waitFor(() => expect(within(meta).getAllByRole('option').length).toBeGreaterThan(2)) // todas as metas, sem projeto
    await usuario.selectOptions(projeto, 'p2')
    const nomes = within(meta)
      .getAllByRole('option')
      .map((o) => o.textContent)
    expect(nomes.some((n) => /Escalonamento do processo/.test(n))).toBe(true) // meta do p2
    expect(nomes.some((n) => /Coleta e triagem/.test(n))).toBe(false) // meta do p1
  })

  it('o produto é criado com projeto, sem meta', async () => {
    const { usuario } = renderizarNaRota(destinos, '/produtos/novo')
    const projeto = await screen.findByRole('combobox', { name: /Projeto/ })
    await waitFor(() => expect(within(projeto).getAllByRole('option').length).toBeGreaterThan(1)) // a lista chega da API
    await usuario.selectOptions(projeto, 'p1')
    await usuario.type(screen.getByRole('textbox', { name: /Título da entrega/ }), 'Produto do projeto')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const criado = (await servicos.produtos.listar()).find((p) => p.titulo === 'Produto do projeto')
      expect(criado).toMatchObject({ projetoId: 'p1', metaId: null })
    })
  })

  it('o financiador aceita a URL da logo', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/novo')
    await usuario.type(screen.getByRole('textbox', { name: /Nome do financiador/ }), 'Com Logo')
    await usuario.type(screen.getByRole('textbox', { name: /Logo/ }), 'https://x.org/logo.png')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Tela de financiadores')
    expect((await servicos.financiadores.listar()).find((f) => f.nome === 'Com Logo').logoUrl).toBe('https://x.org/logo.png')
  })

  it('etapa: escolhe responsáveis do cadastro e manda só os ids (responsaveis_ids)', async () => {
    const { usuario } = renderizarNaRota(destinos, '/etapas/novo')
    const meta = screen.getByRole('combobox', { name: /Meta/ })
    await waitFor(() => expect(within(meta).getAllByRole('option').length).toBeGreaterThan(1))
    await usuario.selectOptions(meta, 'm1')
    await usuario.type(screen.getByRole('textbox', { name: /Título/ }), 'Nova etapa de teste')
    const seletor = await screen.findByRole('combobox', { name: 'Adicionar responsáveis' })
    await waitFor(() => expect(within(seletor).getAllByRole('option').length).toBeGreaterThan(1))
    // só os ativos do cadastro (o Paulo Antigo está inativo); quem tem e-mail mostra o e-mail ao lado
    expect(screen.queryByRole('option', { name: /Paulo Antigo/ })).not.toBeInTheDocument()
    await usuario.selectOptions(seletor, screen.getByRole('option', { name: 'Dr. André Santos' }))
    await usuario.selectOptions(seletor, screen.getByRole('option', { name: 'Rafael Tavares (rafael.tavares@itcbio.org)' }))
    // quem já foi escolhido sai da lista de opções
    expect(screen.queryByRole('option', { name: 'Dr. André Santos' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Remover responsável Rafael Tavares' }))
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const criada = (await servicos.etapas.listar()).find((e) => e.titulo === 'Nova etapa de teste')
      expect(criada.responsaveis.map((r) => [r.id, r.nome])).toEqual([['r2', 'Dr. André Santos']])
    })
  })

  it('etapa: o campo de responsáveis aponta para o cadastro', async () => {
    renderizarNaRota(destinos, '/etapas/novo')
    expect(await screen.findByRole('link', { name: 'Responsáveis' })).toHaveAttribute('href', '/responsaveis')
  })

  it('projeto: o coordenador é escolhido entre os responsáveis ativos e vai como coordenador_id', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/novo')
    const coordenador = await screen.findByRole('combobox', { name: 'Coordenador' })
    await waitFor(() => expect(within(coordenador).getAllByRole('option').length).toBeGreaterThan(1))
    expect(
      within(coordenador)
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual([
      'Nenhum',
      'Dr. André Santos',
      'Helena Costa (helena.costa@itcbio.org)',
      'Marina Albuquerque (marina.albuquerque@itcbio.org)',
      'Rafael Tavares (rafael.tavares@itcbio.org)',
    ])
    await usuario.type(screen.getByRole('textbox', { name: /Nome oficial/ }), 'Projeto com coordenador')
    await usuario.selectOptions(coordenador, 'r3')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const criado = (await servicos.projetos.listar()).find((p) => p.nome === 'Projeto com coordenador')
      expect(criado).toMatchObject({ coordenadorId: 'r3', coordenador: 'Rafael Tavares' })
    })
  })
})
describe('tela de edição', () => {
  it('carrega o registro nos campos e usa "Editar" no título', async () => {
    renderizarNaRota(destinos, '/financiadores/f1/editar')
    expect(await screen.findByRole('textbox', { name: /Nome do financiador/ })).toHaveValue('Banco do Nordeste do Brasil')
    expect(screen.getByRole('form', { name: 'Editar Financiador' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Sigla' })).toHaveValue('BNB')
    expect(screen.getByRole('button', { name: 'Inativar' })).toBeInTheDocument()
  })

  it('grava só o que a edição permite e volta', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/f1/editar')
    const nome = await screen.findByRole('textbox', { name: /Nome do financiador/ })
    await usuario.clear(nome)
    await usuario.type(nome, 'BNB Renomeado')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Tela de financiadores')).toBeInTheDocument()
    expect((await servicos.financiadores.obter('f1')).nome).toBe('BNB Renomeado')
    expect(screen.getByRole('status')).toHaveTextContent('registro atualizado')
  })

  it('campos travados (relações) ficam desabilitados na edição', async () => {
    renderizarNaRota(destinos, '/rubricas/r1/editar')
    const projeto = await screen.findByRole('combobox', { name: /Projeto/ })
    expect(projeto).toBeDisabled()
  })

  it('id inexistente mostra "Registro não encontrado"', async () => {
    renderizarNaRota(destinos, '/financiadores/nao-existe/editar')
    expect(await screen.findByText('Registro não encontrado')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute('href', '/financiadores')
  })

  it('usuário: sem Inativar e sem campo de senha', async () => {
    renderizarNaRota(destinos, '/usuarios/u1/editar')
    expect(await screen.findByRole('textbox', { name: /Nome/ })).toHaveValue('Gabriela Lima')
    expect(screen.queryByRole('button', { name: 'Inativar' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Senha/)).not.toBeInTheDocument()
  })

  it('a instituição do projeto vem preenchida com a atual', async () => {
    renderizarNaRota(destinos, '/projetos/p1/editar')
    const instituicao = await screen.findByRole('combobox', { name: /Instituição/ })
    await waitFor(() => expect(instituicao).toHaveValue('UFPE'))
  })

  it('carrega os responsáveis da etapa (N–N) como escolhidos', async () => {
    renderizarNaRota(destinos, '/etapas/e1/editar')
    await screen.findByRole('form', { name: 'Editar Etapa' })
    expect(await screen.findByRole('button', { name: 'Remover responsável Marina Albuquerque' })).toBeInTheDocument()
    expect(screen.getByText(/marina\.albuquerque@itcbio\.org/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover responsável Dr. André Santos' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Remover responsável / })).toHaveLength(2)
  })

  it('projeto: abre com o coordenador do cadastro selecionado', async () => {
    renderizarNaRota(destinos, '/projetos/p1/editar')
    const coordenador = await screen.findByRole('combobox', { name: 'Coordenador' })
    await waitFor(() => expect(coordenador).toHaveValue('r1'))
  })

  it('projeto antigo, com o coordenador só em texto: aparece como "sem cadastro" e salvar sem mexer não apaga o nome', async () => {
    const { usuario } = renderizarNaRota(destinos, '/projetos/prj-exemplo/editar')
    const coordenador = await screen.findByRole('combobox', { name: 'Coordenador' })
    await waitFor(() =>
      expect(within(coordenador).getByRole('option', { name: 'Equipe Financeiro (mock) (sem cadastro)' })).toBeInTheDocument()
    )
    expect(coordenador.selectedOptions[0]).toHaveTextContent('Equipe Financeiro (mock) (sem cadastro)')
    await usuario.type(screen.getByRole('textbox', { name: /Apelido/ }), 'X')
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => expect((await servicos.projetos.obter('prj-exemplo')).apelido).toMatch(/X$/))
    const depois = await servicos.projetos.obter('prj-exemplo')
    expect(depois.coordenador).toBe('Equipe Financeiro (mock)')
    expect(depois.coordenadorId).toBeFalsy()
  })

  it('remover um responsável e salvar substitui a lista inteira (PUT) só com o que restou', async () => {
    const { usuario } = renderizarNaRota(destinos, '/etapas/e1/editar')
    await screen.findByRole('form', { name: 'Editar Etapa' })
    await usuario.click(await screen.findByRole('button', { name: 'Remover responsável Dr. André Santos' }))
    expect(screen.queryByRole('button', { name: 'Remover responsável Dr. André Santos' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => {
      const atualizada = await servicos.etapas.obter('e1')
      expect(atualizada.responsaveis.map((r) => r.nome)).toEqual(['Marina Albuquerque'])
    })
  })
})
describe('inativar', () => {
  it('pede confirmação, inativa e volta para a tela da entidade', async () => {
    const criado = await servicos.financiadores.criar({ nome: 'Para excluir' })
    const { usuario } = renderizarNaRota(destinos, `/financiadores/${criado.id}/editar`)
    await usuario.click(await screen.findByRole('button', { name: 'Inativar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Inativar financiador?')).toBeInTheDocument()
    expect((await servicos.financiadores.listar()).some((f) => f.id === criado.id)).toBe(true)

    await usuario.click(within(dialogo).getByRole('button', { name: 'Inativar' }))
    expect(await screen.findByText('Tela de financiadores')).toBeInTheDocument()
    expect((await servicos.financiadores.listar()).some((f) => f.id === criado.id)).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('inativado')
  })

  it('cancelar a inativação não muda nada', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/f3/editar')
    await usuario.click(await screen.findByRole('button', { name: 'Inativar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect((await servicos.financiadores.listar()).some((f) => f.id === 'f3')).toBe(true)
  })

  it('mostra a recusa do servidor (financiador com projetos) num alerta e não inativa', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/f1/editar')
    await usuario.click(await screen.findByRole('button', { name: 'Inativar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Inativar' }))

    // a confirmação some e dá lugar a um alerta com o título e o motivo dado pelo servidor
    const alerta = await screen.findByRole('alertdialog', { name: /Não foi possível inativar financiador/ })
    // f1 (BNB) agora tem 3 projetos vinculados (p1 + EXEMPLO-3ETAPAS + CARCINI-POLOS do seed_financeiro_mock).
    expect(alerta).toHaveTextContent(/existem 3 projeto/)
    expect(within(alerta).queryByRole('button', { name: 'Inativar' })).not.toBeInTheDocument()
    expect(localAtual()).toBe('/financiadores/f1/editar')
    expect((await servicos.financiadores.listar()).some((f) => f.id === 'f1')).toBe(true)

    await usuario.click(within(alerta).getByRole('button', { name: 'Entendi' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('form', { name: 'Editar Financiador' })).toBeInTheDocument()
  })

  it('Esc também fecha o alerta de recusa', async () => {
    const { usuario } = renderizarNaRota(destinos, '/financiadores/f1/editar')
    await usuario.click(await screen.findByRole('button', { name: 'Inativar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Inativar' }))
    await screen.findByRole('alertdialog', { name: /Não foi possível inativar/ })
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('inativar uma rubrica volta para o projeto, na aba financeira', async () => {
    const rubrica = await servicos.rubricas.criar({ projetoId: 'p1', nome: 'Rubrica temporária' })
    const { usuario } = renderizarNaRota(destinos, `/rubricas/${rubrica.id}/editar`)
    await usuario.click(await screen.findByRole('button', { name: 'Inativar' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Inativar' }))
    expect(await screen.findByText('Detalhe do projeto')).toBeInTheDocument()
    expect(localAtual()).toBe('/projetos/p1?aba=financeiro')
  })
})
