import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// O Gantt usa a biblioteca frappe-gantt (SVG), que o jsdom não desenha: aqui basta saber que a página abre.
vi.mock('./components/GanttChart', () => ({ default: () => <div>Gráfico de Gantt (simulado)</div> }))

const ir = (caminho) => window.history.pushState({}, '', caminho)

async function abrirApp(caminho) {
  ir(caminho)
  const { default: App } = await import('./App')
  return render(<App />)
}

afterEach(() => {
  ir('/')
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('rotas do app', () => {
  it('a raiz vai para a tela inicial', async () => {
    await abrirApp('/')
    expect(await screen.findByText('Selecione um módulo.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/inicio')
  })

  it('a tela inicial lista os módulos com o título ao lado do ícone, sem números e sem o Gantt', async () => {
    await abrirApp('/inicio')
    await screen.findByText('Selecione um módulo.')
    const titulos = ['Dashboard Executivo', 'Usuários e Auditoria', 'Financiadores', 'Listagem de Projetos']
    for (const t of titulos) {
      const cartao = screen.getByText(t, { selector: 'span' }).closest('button')
      // ícone junto do título: <img> para os sem máscara PNG, <span aria-hidden> colorido (IconeColorido) para os demais
      expect(cartao.querySelector('img, span[aria-hidden="true"]')).not.toBeNull()
      expect(cartao.textContent).not.toMatch(/^\d\d/) // sem a numeração antiga
    }
    expect(screen.queryByText('Cronograma Gantt')).not.toBeInTheDocument()
  })

  it('"Novo elemento" é um ícone do menu superior (não um módulo), e abre a lista de cadastros', async () => {
    await abrirApp('/inicio')
    await screen.findByText('Selecione um módulo.')
    expect(screen.queryByText('Cadastro de registros do sistema')).not.toBeInTheDocument()
    screen.getByRole('button', { name: 'Novo elemento' }).click()
    expect(await screen.findByText('Escolha o tipo de registro a cadastrar.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/novo')
    // cada opção tem o ícone do que será criado
    const opcoes = screen.getAllByRole('button').filter((b) => /^(Novo|Nova) /.test(b.textContent))
    // sem "Novo limiar de alerta": o backend ainda não tem o router de limiares (RECURSOS.limiares)
    expect(opcoes).toHaveLength(8)
    expect(screen.queryByText('Novo limiar de alerta')).not.toBeInTheDocument()
    for (const o of opcoes) expect(o.querySelector('img')).not.toBeNull()
  })

  it('com VITE_RECURSO_LIMIARES=true a lista de cadastros volta a ter o limiar', async () => {
    vi.stubEnv('VITE_RECURSO_LIMIARES', 'true')
    vi.resetModules()
    await abrirApp('/novo')
    expect(await screen.findByText('Novo limiar de alerta')).toBeInTheDocument()
  })

  it('caminho inexistente mostra a página 404', async () => {
    await abrirApp('/isto-nao-existe')
    expect(await screen.findByText('Página não encontrada')).toBeInTheDocument()
  })

  it('"Voltar" só aparece depois de uma navegação dentro do app (não ao abrir a URL direto)', async () => {
    const usuario = userEvent.setup()
    await abrirApp('/financiadores')
    await screen.findAllByRole('article')
    expect(screen.queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument()

    // Link da própria tela (não da barra lateral): "Ver projetos" de um financiador.
    await usuario.click(screen.getAllByRole('link', { name: 'Ver projetos' })[0])
    expect(await screen.findByRole('button', { name: 'Voltar' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/projetos')

    await usuario.click(screen.getByRole('button', { name: 'Voltar' }))
    await waitFor(() => expect(window.location.pathname).toBe('/financiadores'))
  })

  it('"Voltar" fica desabilitado (cinza) depois de uma navegação pela barra lateral', async () => {
    const usuario = userEvent.setup()
    await abrirApp('/financiadores')
    await screen.findAllByRole('article')
    await usuario.click(screen.getAllByRole('link', { name: 'Ver projetos' })[0])
    expect(await screen.findByRole('button', { name: 'Voltar' })).toBeEnabled()

    await usuario.click(screen.getByRole('link', { name: 'Dashboard Executivo' }))
    await waitFor(() => expect(window.location.pathname).toBe('/dashboard'))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Voltar' })).toBeDisabled())
  })

  it('/projetos/novo abre o formulário e não o detalhe de um projeto chamado "novo"', async () => {
    await abrirApp('/projetos/novo')
    expect(await screen.findByRole('form', { name: 'Novo Projeto' })).toBeInTheDocument()
  })

  it('/projetos/:id/editar abre a edição', async () => {
    await abrirApp('/projetos/p1/editar')
    expect(await screen.findByRole('form', { name: 'Editar Projeto' })).toBeInTheDocument()
  })

  it('todas as telas de formulário existem no app', async () => {
    await abrirApp('/limiares/novo')
    expect(await screen.findByRole('form', { name: 'Novo Limiar de Alerta' })).toBeInTheDocument()
  })

  it('escopos são estáticos: /escopos/novo não existe', async () => {
    await abrirApp('/escopos/novo')
    expect(await screen.findByText('Página não encontrada')).toBeInTheDocument()
  })
})

describe('Gantt escondido (src/config/recursos.js)', () => {
  it('a URL /cronograma redireciona para o início', async () => {
    await abrirApp('/cronograma')
    expect(await screen.findByText('Selecione um módulo.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/inicio')
  })

  it('a barra lateral não mostra o Gantt e mostra os outros módulos', async () => {
    await abrirApp('/dashboard')
    const menu = await screen.findByRole('navigation')
    expect(within(menu).queryByRole('link', { name: 'Cronograma Gantt' })).not.toBeInTheDocument()
    for (const nome of ['Usuários e Auditoria', 'Financiadores', 'Listagem de Projetos']) {
      expect(within(menu).getByRole('link', { name: nome })).toBeInTheDocument()
    }
    expect(within(menu).queryByRole('link', { name: 'Novo elemento' })).not.toBeInTheDocument()
  })

  it('no detalhe do projeto a aba "Cronograma" continua (não é a página do Gantt)', async () => {
    await abrirApp('/projetos/p1?aba=plano')
    expect(await screen.findByText('Meta 1 — Coleta e triagem de amostras')).toBeInTheDocument()
  })

  it('com VITE_RECURSO_GANTT=true a página volta: menu, tela inicial e rota', async () => {
    vi.stubEnv('VITE_RECURSO_GANTT', 'true')
    vi.resetModules()
    await abrirApp('/cronograma')
    expect(await screen.findByText('Gráfico de Gantt (simulado)')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/cronograma')
    // na própria página o item do menu é o "atual": fica sem link, marcado com aria-current
    const menu = screen.getByRole('navigation')
    expect(within(menu).getByLabelText('Cronograma Gantt')).toHaveAttribute('aria-current', 'page')
  })

  it('com a chave ligada, o Gantt aparece como link nas outras telas e como módulo na tela inicial', async () => {
    vi.stubEnv('VITE_RECURSO_GANTT', 'true')
    vi.resetModules()
    await abrirApp('/dashboard')
    const menu = await screen.findByRole('navigation')
    expect(within(menu).getByRole('link', { name: 'Cronograma Gantt' })).toHaveAttribute('href', '/cronograma')
  })

  it('com a chave ligada, a tela inicial mostra o módulo do Gantt', async () => {
    vi.stubEnv('VITE_RECURSO_GANTT', 'true')
    vi.resetModules()
    await abrirApp('/inicio')
    await screen.findByText('Selecione um módulo.')
    expect(screen.getByText('Cronograma Gantt')).toBeInTheDocument()
  })

  it('a chave vem desligada por padrão', async () => {
    const { RECURSOS } = await import('./config/recursos')
    expect(RECURSOS.gantt).toBe(false)
  })
})
