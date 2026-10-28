// @vitest-environment node
// Cliente HTTP e serviços contra um servidor de mentira (sem os mocks): o que vai e volta pela rede.
import http from 'node:http'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

let servidor
let pedidos
let rotas // rotas.get('GET /x') = (req, url, corpo) => ({ status, corpo, cabecalhos })
let api
let ApiError
let normalizarDatas
let servicos
let queryClient
let gravarSessao
let aoExpirarSessao

beforeAll(async () => {
  servidor = http.createServer((req, res) => {
    let corpo = ''
    req.on('data', (c) => (corpo += c))
    req.on('end', () => {
      const url = new URL(req.url, 'http://x')
      const registro = {
        metodo: req.method,
        url: req.url,
        caminho: url.pathname,
        autorizacao: req.headers.authorization,
        corpo: corpo ? JSON.parse(corpo) : null,
      }
      pedidos.push(registro)
      const tratar = rotas.get(`${req.method} ${url.pathname}`)
      const r = tratar ? tratar(registro, url) : { status: 404, corpo: { detail: 'Not Found' } }
      res.writeHead(r.status, { 'Content-Type': 'application/json', ...(r.cabecalhos ?? {}) })
      res.end(r.texto ?? (r.corpo === undefined ? '' : JSON.stringify(r.corpo)))
    })
  })
  await new Promise((resolver) => servidor.listen(0, resolver))

  vi.stubEnv('VITE_USE_MOCKS', 'false')
  vi.stubEnv('VITE_API_URL', `http://localhost:${servidor.address().port}`)
  vi.stubEnv('VITE_API_CASE', 'snake')
  vi.resetModules()
  ;({ api, ApiError, normalizarDatas } = await import('../../api/client'))
  ;({ servicos } = await import('../../api/servicos'))
  ;({ queryClient } = await import('../../api/queryClient'))
  ;({ gravarSessao, aoExpirarSessao } = await import('../../api/sessao'))
})

afterAll(async () => {
  vi.unstubAllEnvs()
  servidor.closeAllConnections?.()
  await new Promise((resolver) => servidor.close(resolver))
})

beforeEach(() => {
  queryClient.clear() // as listas cruas ficam no cache: cada teste começa sem elas
  pedidos = []
  rotas = new Map()
  gravarSessao(null)
})

const json =
  (corpo, status = 200) =>
  () => ({ status, corpo })

describe('normalizarDatas', () => {
  it('converte data e data+hora do backend para ISO, sem tocar em outros textos', () => {
    expect(normalizarDatas('01/03/2026')).toBe('2026-03-01')
    expect(normalizarDatas('19/09/2026 14:30:00')).toBe('2026-09-19T14:30:00')
    expect(normalizarDatas('texto 01/03/2026')).toBe('texto 01/03/2026')
    expect(normalizarDatas({ a: ['01/03/2026', { b: '2026-01-01' }], n: 5, z: null })).toEqual({
      a: ['2026-03-01', { b: '2026-01-01' }],
      n: 5,
      z: null,
    })
  })
})

describe('cliente HTTP', () => {
  it('converte snake_case da resposta para camelCase, datas para ISO e mantém Decimal como texto', async () => {
    rotas.set('GET /x', json({ data_inicio: '01/03/2025', valor_orcado: '1500000.00', lista: [{ criado_em: '19/09/2026 14:30:00' }] }))
    expect(await api.get('/x')).toEqual({
      dataInicio: '2025-03-01',
      valorOrcado: '1500000.00',
      lista: [{ criadoEm: '2026-09-19T14:30:00' }],
    })
  })

  it('envia o corpo em snake_case e sem Authorization (a autenticação foi retirada)', async () => {
    rotas.set('POST /x', json({ ok: true }, 201))
    await api.post('/x', { dataInicio: '2026-01-01', valorOrcado: 5, limiaresLista: [{ diasAntecedencia: 3 }] })
    expect(pedidos[0].corpo).toEqual({ data_inicio: '2026-01-01', valor_orcado: 5, limiares_lista: [{ dias_antecedencia: 3 }] })
    expect(pedidos[0].autorizacao).toBeUndefined()
  })

  it('204 devolve null', async () => {
    rotas.set('DELETE /x/1', () => ({ status: 204 }))
    expect(await api.del('/x/1')).toBeNull()
  })

  it('traduz o 422 do FastAPI em campos por chave camelCase', async () => {
    rotas.set(
      'POST /x',
      json(
        {
          detail: [
            { loc: ['body', 'valor_orcado'], msg: 'valor inválido' },
            { loc: ['body', 'nome'], msg: 'obrigatório' },
          ],
        },
        422
      )
    )
    const erro = await api.post('/x', {}).catch((e) => e)
    expect(erro).toBeInstanceOf(ApiError)
    expect(erro.status).toBe(422)
    expect(erro.campos).toEqual({ valorOrcado: 'valor inválido', nome: 'obrigatório' })
  })

  it('usa a mensagem do backend, ou uma padrão por status', async () => {
    rotas.set('GET /a', json({ detail: 'Já existe um projeto com este nome.' }, 409))
    expect((await api.get('/a').catch((e) => e)).message).toBe('Já existe um projeto com este nome.')
    rotas.set('GET /b', () => ({ status: 429, texto: 'Too Many Requests' }))
    expect((await api.get('/b').catch((e) => e)).message).toMatch(/Muitas tentativas/)
    rotas.set('GET /c', () => ({ status: 500, texto: '' }))
    expect((await api.get('/c').catch((e) => e)).message).toMatch(/servidor/)
    const naoEncontrado = await api.get('/d').catch((e) => e)
    expect(naoEncontrado.status).toBe(404)
  })

  it('baixar devolve o arquivo e o nome do Content-Disposition', async () => {
    rotas.set('GET /arquivo', () => ({
      status: 200,
      texto: 'Nome;E-mail\r\nA;a@x.co',
      cabecalhos: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="usuarios-2026.csv"' },
    }))
    const { blob, nome } = await api.baixar('/arquivo', 'padrao.csv')
    expect(nome).toBe('usuarios-2026.csv')
    expect(await blob.text()).toBe('Nome;E-mail\r\nA;a@x.co')
    rotas.set('GET /sem-nome', () => ({ status: 200, texto: 'x' }))
    expect((await api.baixar('/sem-nome', 'padrao.csv')).nome).toBe('padrao.csv')
  })

  it('erro de rede vira ApiError com status 0', async () => {
    vi.resetModules()
    vi.stubEnv('VITE_API_URL', 'http://localhost:1') // ninguém escuta na porta 1
    const cliente = await import('../../api/client')
    const erro = await cliente.api.get('/x').catch((e) => e)
    vi.stubEnv('VITE_API_URL', `http://localhost:${servidor.address().port}`)
    expect(erro.status).toBe(0)
    expect(erro.message).toMatch(/conectar/)
  })
})

describe('serviços', () => {
  it('pagina as listas por skip/limit até a página vir incompleta (como os routers do backend)', async () => {
    const total = 230 // 100 + 100 + 30
    rotas.set('GET /financiadores', (_r, url) => {
      const skip = Number(url.searchParams.get('skip'))
      const limit = Number(url.searchParams.get('limit'))
      const lote = Array.from({ length: Math.max(0, Math.min(limit, total - skip)) }, (_, i) => ({
        id: `f${skip + i}`,
        nome: `F${skip + i}`,
      }))
      return { status: 200, corpo: lote }
    })
    const financiadores = await servicos.financiadores.listar()
    expect(financiadores).toHaveLength(total)
    expect(pedidos.map((p) => p.url)).toEqual([
      '/financiadores?skip=0&limit=100',
      '/financiadores?skip=100&limit=100',
      '/financiadores?skip=200&limit=100',
    ])
  })

  it('uma lista que cabe numa página faz um único pedido', async () => {
    rotas.set('GET /financiadores', json([{ id: 'f1', nome: 'BNB' }]))
    expect(await servicos.financiadores.listar()).toEqual([{ id: 'f1', nome: 'BNB' }])
    expect(pedidos).toHaveLength(1)
  })

  it('ainda entende a resposta paginada do fastapi-pagination ({ items })', async () => {
    rotas.set('GET /financiadores', json({ items: [{ id: 'f1', nome: 'BNB' }], total: 1, page: 1, size: 100, pages: 1 }))
    expect(await servicos.financiadores.listar()).toEqual([{ id: 'f1', nome: 'BNB' }])
  })

  it('troca ids por nomes (financiador do projeto) e esconde o que foi excluído (ativo=false)', async () => {
    rotas.set(
      'GET /projetos',
      json([
        { id: 'a', nome: 'A', financiador_id: 'f1', instituicao: 'UFPE', ativo: true },
        { id: 'b', nome: 'B', financiador_id: 'f1', instituicao: 'ITCBIO', ativo: false },
      ])
    )
    rotas.set('GET /financiadores', json([{ id: 'f1', nome: 'Banco', sigla: 'BNB', ativo: true }]))
    const projetos = await servicos.projetos.listar()
    expect(projetos.map((p) => p.id)).toEqual(['a'])
    expect(projetos[0].financiador).toBe('Banco')
    expect(projetos[0].instituicao).toBe('UFPE')
  })

  it('produtos trazem projeto_id e meta_id opcional (sem meta, o rótulo da meta é nulo)', async () => {
    rotas.set(
      'GET /produtos',
      json([
        { id: 'p1', projeto_id: 'a', meta_id: null, titulo: 'T', ativo: true },
        { id: 'p2', projeto_id: 'a', meta_id: null, titulo: 'X', ativo: false },
      ])
    )
    rotas.set('GET /metas', json([]))
    rotas.set('GET /projetos', json([{ id: 'a', nome: 'A', apelido: 'PROJ-A' }]))
    const produtos = await servicos.produtos.listar()
    expect(produtos).toHaveLength(1)
    expect(produtos[0]).toMatchObject({ projetoId: 'a', metaId: null, meta: null, projeto: 'PROJ-A' })
  })

  it('editar é PUT em snake_case; excluir é DELETE', async () => {
    rotas.set('PUT /projetos/a', json({ id: 'a' }))
    rotas.set('DELETE /projetos/a', () => ({ status: 204 }))
    await servicos.projetos.atualizar('a', { nome: 'Novo', dataFim: '2026-12-31', linkPasta: null })
    expect(pedidos[0].metodo).toBe('PUT')
    expect(pedidos[0].corpo).toEqual({ nome: 'Novo', data_fim: '2026-12-31', link_pasta: null })
    await servicos.projetos.remover('a')
    expect(pedidos[1].metodo).toBe('DELETE')
  })

  it('mudar só o status também é PUT (usuários e produtos)', async () => {
    rotas.set('PUT /usuarios/u1', json({ id: 'u1' }))
    await servicos.usuarios.atualizar('u1', { status: 'INATIVO' })
    expect(pedidos[0]).toMatchObject({ metodo: 'PUT', corpo: { status: 'INATIVO' } })
  })

  it('meta e etapa sem número recebem o próximo (o schema do backend ainda exige o campo)', async () => {
    rotas.set(
      'GET /metas',
      json([
        { id: 'm1', numero: 1 },
        { id: 'm2', numero: 3 },
      ])
    )
    rotas.set('POST /metas', (r) => ({ status: 201, corpo: { id: 'm3', ...r.corpo } }))
    await servicos.metas.criar({ projetoId: 'a', titulo: 'Nova' })
    const post = pedidos.find((p) => p.metodo === 'POST')
    expect(post.corpo).toMatchObject({ projeto_id: 'a', titulo: 'Nova', numero: 4 })
    expect(pedidos[0].url).toBe('/metas?projeto_id=a&skip=0&limit=100')

    pedidos.length = 0
    rotas.set('POST /etapas', (r) => ({ status: 201, corpo: { id: 'e1', ...r.corpo } }))
    await servicos.etapas.criar({ metaId: 'm1', titulo: 'Etapa', numero: 7 }) // número informado: não consulta
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0].corpo).toMatchObject({ numero: 7 })
  })

  it('o dashboard usa GET /dashboard (?instituicao=) quando a rota existe', async () => {
    rotas.set('GET /dashboard', json({ kpis: { saldo_global: '5.00', total_executado: '1.00' } }))
    expect((await servicos.dashboard()).saldoGlobal).toBe(5)
    await servicos.dashboard('UFPE')
    expect(pedidos.map((p) => p.url)).toEqual(['/dashboard', '/dashboard?instituicao=UFPE'])
  })

  it('sem GET /dashboard (404), calcula os números a partir das listas, por instituição', async () => {
    rotas.set(
      'GET /projetos',
      json([
        { id: 'a', nome: 'A', financiador_id: 'f1', instituicao: 'UFPE', valor_orcado: '1000.00', ativo: true },
        { id: 'b', nome: 'B', financiador_id: null, instituicao: 'ITCBIO', valor_orcado: '500.00', ativo: true },
        { id: 'c', nome: 'C', financiador_id: 'f1', instituicao: 'UFPE', valor_orcado: '9999.00', ativo: false },
      ])
    )
    rotas.set('GET /financiadores', json([{ id: 'f1', nome: 'Banco', sigla: 'BNB' }]))
    rotas.set(
      'GET /rubricas',
      json([
        {
          id: 'r1',
          projeto_id: 'a',
          gasto_anterior: '100.00',
          valor_executado: '50.00',
          categoria: 'MATERIAL_PERMANENTE',
          natureza_despesa: 'EQUIPAMENTO',
        },
        {
          id: 'r2',
          projeto_id: 'b',
          gasto_anterior: '0.00',
          valor_executado: '30.00',
          categoria: 'SERVICO_TERCEIRO',
          natureza_despesa: 'DIARIAS',
        },
      ])
    )
    // Uma dedução se liga à fatia da rubrica numa etapa financeira (rubrica_etapa_id), não à rubrica direto.
    rotas.set(
      'GET /rubricas-etapa',
      json([
        { id: 're1', rubrica_id: 'r1', etapa_financeiro_id: 'ef1' },
        { id: 're2', rubrica_id: 'r2', etapa_financeiro_id: 'ef2' },
      ])
    )
    rotas.set(
      'GET /deducoes',
      json([
        { id: 'd1', rubrica_etapa_id: 're1', valor: '50.00', competencia: '2026-03' },
        { id: 'd2', rubrica_etapa_id: 're2', valor: '30.00', competencia: '2026-03' },
      ])
    )

    const geral = await servicos.dashboard()
    expect(geral).toMatchObject({ totalOrcado: 1500, totalExecutado: 80, saldoGlobal: 1420 })
    expect(geral.distribuicaoFinanciadores).toEqual([
      { nome: 'BNB', valor: 1000 },
      { nome: 'Sem financiador', valor: 500 },
    ])

    const ufrpe = await servicos.dashboard('UFPE')
    expect(ufrpe).toMatchObject({ totalOrcado: 1000, totalExecutado: 50, saldoGlobal: 950 })
    // só a rubrica do projeto 'a' (UFPE) entra: r2 é do projeto 'b' (ITCBIO)
    expect(ufrpe.deducoesPorMes).toEqual({
      categorias: ['MATERIAL_PERMANENTE'],
      dados: [
        { competencia: '2026-03', MATERIAL_PERMANENTE: 50, porNatureza: { MATERIAL_PERMANENTE: [{ natureza: 'EQUIPAMENTO', valor: 50 }] } },
      ],
      porProjeto: {
        a: {
          categorias: ['MATERIAL_PERMANENTE'],
          dados: [
            {
              competencia: '2026-03',
              MATERIAL_PERMANENTE: 50,
              porNatureza: { MATERIAL_PERMANENTE: [{ natureza: 'EQUIPAMENTO', valor: 50 }] },
            },
          ],
        },
      },
    })
  })

  it('outros erros do /dashboard (ex.: 500) não são engolidos', async () => {
    rotas.set('GET /dashboard', json({ detail: 'boom' }, 500))
    await expect(servicos.dashboard()).rejects.toMatchObject({ status: 500 })
  })

  it('exportar usuários baixa o XLSX do backend', async () => {
    rotas.set('GET /usuarios/exportar', () => ({
      status: 200,
      texto: 'a',
      cabecalhos: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    }))
    const { blob, nome } = await servicos.usuarios.exportar()
    expect(await blob.text()).toBe('a')
    expect(nome).toBe('usuarios.xlsx')
    expect(pedidos[0].url).toBe('/usuarios/exportar?formato=xlsx')
  })

  it('exportar projetos, financiadores e deduções segue o mesmo padrão e repassa os filtros da tela', async () => {
    rotas.set('GET /projetos/exportar', () => ({
      status: 200,
      texto: 'p',
      cabecalhos: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    }))
    const { nome } = await servicos.projetos.exportar('busca=abc&financiador=2')
    expect(nome).toBe('projetos.xlsx')
    expect(pedidos[0].url).toBe('/projetos/exportar?formato=xlsx&busca=abc&financiador=2')
    expect(servicos.financiadores.exportar).toBeTypeOf('function')
    expect(servicos.deducoes.exportar).toBeTypeOf('function')
  })
})

describe('autenticação (rotas do autenticacao_router.py)', () => {
  const USUARIO = { id: 'u1', nome: 'Ana', email: 'ana@exemplo.org', status: 'ATIVO', ultimo_login_em: '01/09/2026 10:00:00' }

  it('login: envia e-mail e senha sem token e devolve o JWT e o usuário em camelCase', async () => {
    rotas.set('POST /login', json({ access_token: 'jwt', token: 'jwt', token_type: 'bearer', usuario: USUARIO }))
    const resposta = await servicos.auth.login('ana@exemplo.org', 'Senha1234')
    expect(pedidos[0].corpo).toEqual({ email: 'ana@exemplo.org', senha: 'Senha1234' })
    expect(pedidos[0].autorizacao).toBeUndefined()
    expect(resposta).toMatchObject({ accessToken: 'jwt', token: 'jwt', tokenType: 'bearer' })
    expect(resposta.usuario.ultimoLoginEm).toBe('2026-09-01T10:00:00')
  })

  it('com sessão, toda chamada leva Authorization: Bearer', async () => {
    gravarSessao({ token: 'jwt-da-ana', usuario: USUARIO })
    rotas.set('GET /usuarios/me', json(USUARIO))
    await servicos.auth.eu()
    expect(pedidos[0].autorizacao).toBe('Bearer jwt-da-ana')
  })

  it('login com 403 (usuário inativo) mostra a mensagem do backend e não derruba nada', async () => {
    const avisos = vi.fn()
    const parar = aoExpirarSessao(avisos)
    rotas.set('POST /login', json({ detail: 'Este usuário está inativo. Fale com um administrador.' }, 403))
    const erro = await servicos.auth.login('ivo@exemplo.org', 'Senha1234').catch((e) => e)
    expect(erro).toMatchObject({ status: 403, message: 'Este usuário está inativo. Fale com um administrador.' })
    expect(avisos).not.toHaveBeenCalled()
    parar()
  })

  it('401 no login é "senha errada", não sessão expirada', async () => {
    const avisos = vi.fn()
    const parar = aoExpirarSessao(avisos)
    rotas.set('POST /login', json({ detail: 'E-mail ou senha incorretos.' }, 401))
    const erro = await servicos.auth.login('ana@exemplo.org', 'errada').catch((e) => e)
    expect(erro.status).toBe(401)
    expect(avisos).not.toHaveBeenCalled()
    parar()
  })

  it('401 numa rota protegida avisa que a sessão expirou', async () => {
    const avisos = vi.fn()
    const parar = aoExpirarSessao(avisos)
    gravarSessao({ token: 'vencido', usuario: USUARIO })
    rotas.set('GET /usuarios/me', json({ detail: 'Sessão expirada ou token inválido.' }, 401))
    const erro = await servicos.auth.eu().catch((e) => e)
    expect(erro).toMatchObject({ status: 401, message: 'Sessão expirada ou token inválido.' })
    expect(avisos).toHaveBeenCalledTimes(1)
    parar()
  })

  it('esqueci a senha, redefinir e primeiro acesso usam as rotas e os campos do backend (nova_senha)', async () => {
    rotas.set('POST /auth/esqueci-senha', json({ mensagem: 'ok1' }))
    rotas.set('POST /auth/redefinir-senha', json({ mensagem: 'ok2' }))
    rotas.set('POST /auth/primeiro-acesso', json({ mensagem: 'ok3' }))
    gravarSessao({ token: 'jwt', usuario: USUARIO })
    expect(await servicos.auth.esqueciSenha('ana@exemplo.org')).toEqual({ mensagem: 'ok1' })
    expect(await servicos.auth.redefinirSenha('tok', 'NovaSenha1')).toEqual({ mensagem: 'ok2' })
    expect(await servicos.auth.primeiroAcesso('NovaSenha1')).toEqual({ mensagem: 'ok3' })
    expect(pedidos.map((p) => p.corpo)).toEqual([{ email: 'ana@exemplo.org' }, { token: 'tok', nova_senha: 'NovaSenha1' }, { nova_senha: 'NovaSenha1' }])
  })
})
