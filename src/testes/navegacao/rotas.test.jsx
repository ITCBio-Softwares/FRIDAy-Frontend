import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { gravarSessao } from '../../api/sessao'

// O Gantt usa a biblioteca frappe-gantt (SVG), que o jsdom não desenha: aqui basta saber que a página abre.
vi.mock('frappe-gantt', () => ({
  default: class GanttSimulado {
    constructor(container) {
      container.textContent = 'Gráfico de Gantt (simulado)'
    }
  },
}))

const ir = (caminho) => window.history.pushState({}, '', caminho)

// Por padrão abre o app já com sessão (as rotas do sistema exigem login); `{ logado: false }` abre sem ela.
const SESSAO = {
  token: 'mock-token-u1',
  usuario: { id: 'u1', nome: 'Gabriela Lima', email: 'gabriela@exemplo.org', status: 'ATIVO', ultimoLoginEm: '2026-09-01T10:00:00' },
}

async function abrirApp(caminho, { logado = true, sessaoBruta } = {}) {
  gravarSessao(logado ? SESSAO : null)
  if (sessaoBruta) localStorage.setItem('sigpro_sessao', sessaoBruta)
  ir(caminho)
  const { default: App } = await import('../../App')
  return render(<App />)
}

afterEach(() => {
  ir('/')
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('rotas do app', () => {
  it('a raiz vai direto para o Dashboard', async () => {
    await abrirApp('/')
    expect(await screen.findByRole('button', { name: 'Todos' }, { timeout: 5000 })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')
  })

  it('"Novo elemento" é um ícone do menu superior, e abre a lista de cadastros', async () => {
    await abrirApp('/dashboard')
    await screen.findByRole('button', { name: 'Todos' }, { timeout: 5000 })
    expect(screen.queryByText('Cadastro de registros do sistema')).not.toBeInTheDocument()
    screen.getByRole('button', { name: 'Novo elemento' }).click()
    expect(await screen.findByText('Escolha o tipo de registro a cadastrar.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/novo')
    // cada opção tem o ícone do que será criado
    const opcoes = screen.getAllByRole('button').filter((b) => /^(Novo|Nova) /.test(b.textContent))
    // sem "Novo limiar de alerta": escondido por RECURSOS.limiares (ainda dá pra criar um limiar pelo
    // "+" do Painel de Risco do projeto, que não depende dessa chave)
    expect(opcoes).toHaveLength(9)
    expect(screen.getByRole('button', { name: 'Nova conta' })).toBeInTheDocument()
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
  it('a URL /cronograma redireciona para o Dashboard', async () => {
    await abrirApp('/cronograma')
    expect(await screen.findByRole('button', { name: 'Todos' }, { timeout: 5000 })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')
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

  it('com VITE_RECURSO_GANTT=true a página volta: menu e rota', async () => {
    vi.stubEnv('VITE_RECURSO_GANTT', 'true')
    vi.resetModules()
    await abrirApp('/cronograma')
    expect(await screen.findByText('Gráfico de Gantt (simulado)')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/cronograma')
    // na própria página o item do menu é o "atual": fica sem link, marcado com aria-current
    const menu = screen.getByRole('navigation')
    expect(within(menu).getByLabelText('Cronograma Gantt')).toHaveAttribute('aria-current', 'page')
  })

  it('com a chave ligada, o Gantt aparece como link nas outras telas', async () => {
    vi.stubEnv('VITE_RECURSO_GANTT', 'true')
    vi.resetModules()
    await abrirApp('/dashboard')
    const menu = await screen.findByRole('navigation')
    expect(within(menu).getByRole('link', { name: 'Cronograma Gantt' })).toHaveAttribute('href', '/cronograma')
  })

  it('a chave vem desligada por padrão', async () => {
    const { RECURSOS } = await import('../../config/recursos')
    expect(RECURSOS.gantt).toBe(false)
  })
})

describe('login obrigatório (ExigeLogin)', () => {
  const telaDeLogin = () => screen.findByRole('form', { name: 'Entrar' }, { timeout: 5000 })

  it('a primeira tela é o login: a raiz, sem sessão, leva a /login', async () => {
    await abrirApp('/', { logado: false })
    await telaDeLogin()
    expect(window.location.pathname).toBe('/login')
  })

  // Um teste por rota: o roteador do app é criado uma vez por carga do módulo, e cada teste recarrega o módulo.
  it.each(['/dashboard', '/projetos', '/projetos/p1', '/financiadores', '/contas', '/usuarios', '/consulta-financeira', '/novo', '/projetos/novo', '/cronograma'])(
    'sem sessão, %s leva ao login e não mostra o menu do sistema',
    async (caminho) => {
      await abrirApp(caminho, { logado: false })
      await telaDeLogin()
      expect(window.location.pathname).toBe('/login')
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    }
  )

  it('uma URL que não existe também leva ao login, em vez de mostrar o 404', async () => {
    await abrirApp('/pagina-que-nao-existe', { logado: false })
    await telaDeLogin()
    expect(window.location.pathname).toBe('/login')
    expect(screen.queryByText(/não encontrad/i)).not.toBeInTheDocument()
  })

  it('depois de entrar, vai para a tela que a pessoa tinha pedido', async () => {
    const usuario = userEvent.setup()
    await abrirApp('/projetos', { logado: false })
    await usuario.type(await screen.findByLabelText('E-mail', {}, { timeout: 5000 }), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText('Senha'), 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(window.location.pathname).toBe('/projetos'), { timeout: 5000 })
    expect(await screen.findByRole('search', { name: 'Filtrar projetos' }, { timeout: 5000 })).toBeInTheDocument()
  })

  it('o login sem destino pedido vai para o Dashboard', async () => {
    const usuario = userEvent.setup()
    await abrirApp('/', { logado: false })
    await usuario.type(await screen.findByLabelText('E-mail', {}, { timeout: 5000 }), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText('Senha'), 'SenhaForte1')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(window.location.pathname).toBe('/dashboard'), { timeout: 5000 })
  })

  it('senha errada não abre nada: continua no login', async () => {
    const usuario = userEvent.setup()
    await abrirApp('/dashboard', { logado: false })
    await usuario.type(await screen.findByLabelText('E-mail', {}, { timeout: 5000 }), 'gabriela@exemplo.org')
    await usuario.type(screen.getByLabelText('Senha'), 'SenhaErrada9')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
    expect(window.location.pathname).toBe('/login')
  })

  it('quem já tem sessão não vê o login: /login leva ao Dashboard', async () => {
    await abrirApp('/login')
    await screen.findByRole('button', { name: 'Todos' }, { timeout: 5000 })
    expect(window.location.pathname).toBe('/dashboard')
  })

  it('"Sair" apaga a sessão e leva ao login; voltar ao sistema exige entrar de novo', async () => {
    const usuario = userEvent.setup()
    await abrirApp('/dashboard')
    await screen.findByRole('button', { name: 'Todos' }, { timeout: 5000 })
    await usuario.click(screen.getByRole('button', { name: 'Menu do usuário' }))
    await usuario.click(screen.getByRole('button', { name: 'Sair' }))
    await telaDeLogin()
    expect(window.location.pathname).toBe('/login')
    expect(localStorage.getItem('sigpro_sessao')).toBeNull()
    // pelo botão "voltar" do navegador ou digitando a URL, o sistema continua fechado
    window.history.pushState({}, '', '/projetos')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await waitFor(() => expect(window.location.pathname).toBe('/login'), { timeout: 5000 })
  })

  it('uma sessão guardada com formato inválido não vale como login', async () => {
    await abrirApp('/dashboard', { logado: false, sessaoBruta: JSON.stringify({ token: '', usuario: {} }) })
    await telaDeLogin()
    expect(window.location.pathname).toBe('/login')
  })
})
