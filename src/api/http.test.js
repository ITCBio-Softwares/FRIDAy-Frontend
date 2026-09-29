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
  ;({ api, ApiError, normalizarDatas } = await import('./client'))
  ;({ servicos } = await import('./servicos'))
})

afterAll(async () => {
  vi.unstubAllEnvs()
  servidor.closeAllConnections?.()
  await new Promise((resolver) => servidor.close(resolver))
})

beforeEach(() => {
  pedidos = []
  rotas = new Map()
})

const json = (corpo, status = 200) => () => ({ status, corpo })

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
      json({ detail: [{ loc: ['body', 'valor_orcado'], msg: 'valor inválido' }, { loc: ['body', 'nome'], msg: 'obrigatório' }] }, 422)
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
    const cliente = await import('./client')
    const erro = await cliente.api.get('/x').catch((e) => e)
    vi.stubEnv('VITE_API_URL', `http://localhost:${servidor.address().port}`)
    expect(erro.status).toBe(0)
    expect(erro.message).toMatch(/conectar/)
  })
})

describe('serviços', () => {
  it('junta todas as páginas de uma lista paginada (fastapi-pagination)', async () => {
    const todos = [{ id: 'a', nome: 'A', financiador_id: null }, { id: 'b', nome: 'B', financiador_id: null }]
    rotas.set('GET /projetos', (_r, url) => {
      const pagina = Number(url.searchParams.get('page'))
      return { status: 200, corpo: { items: [todos[pagina - 1]], total: 2, page: pagina, size: 100, pages: 2 } }
    })
    rotas.set('GET /financiadores', json([]))
    rotas.set('GET /escopos', json([]))
    const projetos = await servicos.projetos.listar()
    expect(projetos.map((p) => p.id)).toEqual(['a', 'b'])
    const pedidosDeProjetos = pedidos.filter((p) => p.caminho === '/projetos').map((p) => p.url)
    expect(pedidosDeProjetos).toEqual(['/projetos?page=1&size=100', '/projetos?page=2&size=100'])
  })

  it('aceita lista em array simples', async () => {
    rotas.set('GET /financiadores', json([{ id: 'f1', nome: 'BNB' }]))
    expect(await servicos.financiadores.listar()).toEqual([{ id: 'f1', nome: 'BNB' }])
  })

  it('troca ids por nomes: financiador e escopo do projeto', async () => {
    rotas.set('GET /projetos', json([{ id: 'a', nome: 'A', financiador_id: 'f1', escopo_id: 's1' }]))
    rotas.set('GET /financiadores', json([{ id: 'f1', nome: 'Banco', sigla: 'BNB' }]))
    rotas.set('GET /escopos', json({ items: [{ id: 's1', nome: 'UFPE' }], total: 1, page: 1, size: 100, pages: 1 }))
    const [projeto] = await servicos.projetos.listar()
    expect(projeto.financiador).toBe('Banco')
    expect(projeto.escopo).toBe('UFPE')
  })

  it('sem a rota /escopos no backend (404), a lista é vazia e os projetos continuam funcionando', async () => {
    rotas.set('GET /projetos', json([{ id: 'a', nome: 'A', financiador_id: null }]))
    rotas.set('GET /financiadores', json([]))
    // /escopos não existe: o servidor responde 404
    expect(await servicos.escopos.listar()).toEqual([])
    const projetos = await servicos.projetos.listar()
    expect(projetos).toHaveLength(1)
    expect(projetos[0].escopo).toBeNull()
  })

  it('outros erros de /escopos (ex.: 500) não são engolidos', async () => {
    rotas.set('GET /escopos', json({ detail: 'boom' }, 500))
    await expect(servicos.escopos.listar()).rejects.toMatchObject({ status: 500 })
  })

  it('editar é PATCH em snake_case; excluir é DELETE', async () => {
    rotas.set('PATCH /projetos/a', json({ id: 'a' }))
    rotas.set('DELETE /projetos/a', () => ({ status: 204 }))
    await servicos.projetos.atualizar('a', { nome: 'Novo', dataFim: '2026-12-31', linkPasta: null })
    expect(pedidos[0].corpo).toEqual({ nome: 'Novo', data_fim: '2026-12-31', link_pasta: null })
    await servicos.projetos.remover('a')
    expect(pedidos[1].metodo).toBe('DELETE')
  })

  it('o dashboard só manda ?escopo_id quando há escopo', async () => {
    rotas.set('GET /dashboard', json({ kpis: { saldo_global: '5.00', total_executado: '1.00' } }))
    const semEscopo = await servicos.dashboard()
    expect(semEscopo.saldoGlobal).toBe(5)
    await servicos.dashboard('s1')
    expect(pedidos.map((p) => p.url)).toEqual(['/dashboard', '/dashboard?escopo_id=s1'])
  })

  it('exportar usuários baixa o CSV do backend', async () => {
    rotas.set('GET /usuarios/exportar', () => ({ status: 200, texto: 'a;b', cabecalhos: { 'Content-Type': 'text/csv' } }))
    const { blob, nome } = await servicos.usuarios.exportar()
    expect(await blob.text()).toBe('a;b')
    expect(nome).toBe('usuarios.csv')
    expect(pedidos[0].url).toBe('/usuarios/exportar?formato=csv')
  })
})
