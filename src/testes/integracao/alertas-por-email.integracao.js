// Contra o Backend de verdade: o usuário que escolhe receber alertas entra na lista de destinatários com o e-mail do login.
import { beforeAll, describe, expect, it } from 'vitest'
import { servicos } from '../../api/servicos'
import { api } from '../../api/client'
import { gravarSessao } from '../../api/sessao'

const P = `zz-alerta-${Date.now()}`

beforeAll(async () => {
  const r = await servicos.auth.login(process.env.INTEGRACAO_EMAIL ?? 'admin@sigpro.org', process.env.INTEGRACAO_SENHA ?? 'Admin@2026')
  gravarSessao({ token: r.accessToken ?? r.token, usuario: r.usuario })
})

const destinatariosAtivos = async () =>
  (await api.get('/configuracoes/destinatarios-email?apenas_ativos=true&limit=500')).map((d) => d.email)

describe('alertas por e-mail', () => {
  it('criar usuário marcando a opção põe o e-mail do login na lista; sem marcar, não', async () => {
    const com = await servicos.usuarios.criar({
      nome: `${P} Com`,
      email: `${P}.com@itcbio.org`,
      senha: 'SenhaForte1',
      receberAlertasEmail: true,
    })
    const sem = await servicos.usuarios.criar({ nome: `${P} Sem`, email: `${P}.sem@itcbio.org`, senha: 'SenhaForte1' })
    expect(com.receberAlertasEmail).toBe(true)
    expect(sem.receberAlertasEmail).toBe(false)
    const emails = await destinatariosAtivos()
    expect(emails).toContain(`${P}.com@itcbio.org`)
    expect(emails).not.toContain(`${P}.sem@itcbio.org`)
  })

  it('a própria pessoa liga e desliga o e-mail pelas preferências', async () => {
    const antes = (await servicos.preferencias.obter()).receberAlertasEmail
    const ligado = await servicos.preferencias.atualizar({ receberAlertasEmail: true })
    expect(ligado.receberAlertasEmail).toBe(true)
    expect(await destinatariosAtivos()).toContain('admin@sigpro.org')
    const desligado = await servicos.preferencias.atualizar({ receberAlertasEmail: false })
    expect(desligado.receberAlertasEmail).toBe(false)
    expect(await destinatariosAtivos()).not.toContain('admin@sigpro.org')
    await servicos.preferencias.atualizar({ receberAlertasEmail: antes })
  })

  it('o tema continua funcionando', async () => {
    expect((await servicos.preferencias.atualizar({ tema: 'escuro' })).tema).toBe('escuro')
    await servicos.preferencias.atualizar('claro')
  })
})

describe('canais de alerta e projetos', () => {
  it('os quatro combos de canal, e a lista de alertas do sistema acompanha', async () => {
    const original = await servicos.preferencias.obter()
    const combos = [
      [true, false],
      [false, true],
      [true, true],
      [false, false],
    ]
    for (const [email, sistema] of combos) {
      const r = await servicos.preferencias.atualizar({ receberAlertasEmail: email, receberAlertasSistema: sistema })
      expect([r.receberAlertasEmail, r.receberAlertasSistema]).toEqual([email, sistema])
      expect((await destinatariosAtivos()).includes('admin@sigpro.org')).toBe(email)
      if (!sistema) expect(await servicos.notificacoes.listar()).toEqual([])
    }
    await servicos.preferencias.atualizar({
      receberAlertasEmail: original.receberAlertasEmail,
      receberAlertasSistema: original.receberAlertasSistema,
    })
  })

  it('o toggle do projeto vale para os canais ligados; sem nenhum, liga o sistema só para ele', async () => {
    const [p1, p2] = (await servicos.projetos.listar()).filter((p) => p.ativo !== false)
    await servicos.preferencias.atualizar({ receberAlertasEmail: false, receberAlertasSistema: false, todosOsProjetos: true })
    expect(await servicos.projetos.alertas(p1.id)).toMatchObject({ notificar: false })

    expect(await servicos.projetos.definirAlertas(p1.id, true)).toEqual({
      notificar: true,
      receberAlertasEmail: false,
      receberAlertasSistema: true,
      todosOsProjetos: false,
    })
    expect((await servicos.projetos.alertas(p2.id)).notificar).toBe(false)

    await servicos.preferencias.atualizar({ todosOsProjetos: true })
    expect((await servicos.projetos.alertas(p2.id)).notificar).toBe(true)
    expect((await servicos.projetos.definirAlertas(p1.id, false)).notificar).toBe(false)
    expect((await servicos.projetos.alertas(p2.id)).notificar).toBe(true) // os outros continuam marcados
    await expect(servicos.projetos.definirAlertas('00000000-0000-0000-0000-000000000000', true)).rejects.toMatchObject({ status: 404 })
    await servicos.preferencias.atualizar({ todosOsProjetos: true, receberAlertasSistema: true })
  })
})

describe('rotina diária de alertas', () => {
  it('o status do agendador responde com horário e fuso (e a última execução, se já rodou)', async () => {
    const s = await servicos.notificacoes.statusDaRotina()
    expect(s).toMatchObject({ horario: expect.stringMatching(/^\d{2}:\d{2}$/), fuso: expect.any(String) })
    expect(typeof s.agendadorAtivo).toBe('boolean')
    if (s.ultimaExecucao) expect(s.ultimaExecucao.alertasDisparados).toBeGreaterThanOrEqual(0)
  })
})
