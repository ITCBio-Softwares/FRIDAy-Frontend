import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePreferencias } from '../context/usePreferencias'
import { chaveDoResponsavel } from '../data/responsaveis'
import { caracterLimiarOpcoes, corLimiarOpcoes, formatarMoeda, tipoItemDeducaoOpcoes } from '../data/dados'

// Exportada pra quem monta um campo avulso fora do fluxo normal do formulário usar a mesma aparência
// (ex. o modal de limiares do Painel de Risco, ver GerenciarLimiaresModal.jsx).
export const CLASSE_INPUT =
  'w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] disabled:bg-[var(--color-app-bg)] disabled:text-[var(--color-muted-3)] aria-[invalid=true]:border-[var(--color-critical)]'

const TIPO_DO_INPUT = { texto: 'text', email: 'email', url: 'url', senha: 'password', data: 'date', mes: 'month' }
const AUTOCOMPLETE = { email: 'email', senha: 'new-password' }

// Separador de milhar (pt-BR: ponto) e decimal (vírgula) ao digitar — o valor que chega em `aoMudar`
// continua sendo o número "cru" de sempre (ponto decimal, sem separador de milhar), pra não mudar nada no
// resto do formulário (validacao.js, paraPayload). `<input type="number">` não aceita esses caracteres de
// formatação, por isso o controle é um `type="text"` com `inputMode` numérico.
const SEPARADOR_MILHAR = /\B(?=(\d{3})+(?!\d))/g

function formatarParaExibir(bruto) {
  if (bruto === '' || bruto == null) return ''
  const negativo = String(bruto).startsWith('-')
  const [inteira, decimal] = String(bruto).slice(negativo ? 1 : 0).split('.')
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

// Escolha de vários valores numa lista suspensa: fica fechada mostrando os valores atuais (o padrão do
// formulário ou o do registro) e abre as opções, com caixas de marcar, ao clicar. Esc ou clique fora fecham.
function ListaSuspensaMultipla({ props, campo, valor, opcoes, aoMudar }) {
  const [aberta, setAberta] = useState(false)
  const raiz = useRef(null)

  useEffect(() => {
    if (!aberta) return
    const aoClicar = (e) => !raiz.current?.contains(e.target) && setAberta(false)
    const aoTeclar = (e) => e.key === 'Escape' && setAberta(false)
    document.addEventListener('mousedown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('mousedown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberta])

  const rotulos = opcoes.lista.filter((o) => valor.includes(o.valor)).map((o) => o.rotulo)
  const alternar = (v) => aoMudar(valor.includes(v) ? valor.filter((x) => x !== v) : [...valor, v])

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        id={props.id}
        disabled={props.disabled}
        aria-invalid={props['aria-invalid']}
        aria-describedby={props['aria-describedby']}
        aria-haspopup="true"
        aria-expanded={aberta}
        onClick={() => setAberta((a) => !a)}
        className={`${CLASSE_INPUT} flex items-center justify-between gap-2 bg-white text-left`}
      >
        <span className={`min-w-0 flex-1 truncate ${rotulos.length === 0 ? 'text-[var(--color-muted-4)]' : ''}`}>
          {rotulos.length > 0 ? rotulos.join(', ') : (opcoes.mensagemVazia ?? 'Selecione…')}
        </span>
        <span aria-hidden="true" className="text-[var(--color-muted-3)]">{aberta ? '▴' : '▾'}</span>
      </button>
      {aberta && (
        <div
          role="group"
          aria-label={campo.rotulo}
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-md border border-[var(--color-border)] bg-white py-1 shadow-lg"
        >
          {opcoes.lista.map((o) => (
            <label key={o.valor} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--color-app-bg)]">
              <input
                type="checkbox"
                checked={valor.includes(o.valor)}
                onChange={() => alternar(o.valor)}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              {o.rotulo}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

// Responsáveis de uma etapa, escolhidos entre as pessoas cadastradas em Configurações (usePreferencias). Cada
// escolha vira um registro da tabela RESPONSAVEL no backend (1-N com a etapa): `valor` é sempre a lista inteira
// de `{ nome, email }` e adicionar ou tirar alguém manda a lista inteira de novo pro aoMudar (o PUT da etapa
// substitui todos os responsáveis pelos que vierem no campo). Quem já estava na etapa mas não está (mais) no
// cadastro continua aparecendo e pode ser tirado.
function ListaResponsaveis({ campo, valor, desabilitado, aoMudar }) {
  const { responsaveis } = usePreferencias()
  const linhas = valor ?? []
  const escolhidos = new Set(linhas.map(chaveDoResponsavel))
  const disponiveis = responsaveis.filter((r) => !escolhidos.has(chaveDoResponsavel(r)))
  const adicionar = (id) => {
    const pessoa = responsaveis.find((r) => r.id === id)
    if (pessoa) aoMudar([...linhas, { nome: pessoa.nome, email: pessoa.email }])
  }
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))
  const mensagemVazia =
    responsaveis.length === 0 ? 'Nenhum responsável cadastrado' : disponiveis.length === 0 ? 'Todos já foram adicionados' : 'Adicionar responsável…'

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-[var(--color-muted-1)]">{campo.rotulo}</legend>
      {linhas.length === 0 ? (
        <p className="mb-2 text-sm text-[var(--color-muted-4)]">Nenhum responsável adicionado.</p>
      ) : (
        <ul className="mb-2 flex flex-wrap gap-2">
          {linhas.map((linha, i) => (
            <li
              key={chaveDoResponsavel(linha)}
              className="flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-accent-soft)] py-1 pl-3 pr-1 text-sm"
            >
              <span>
                {linha.nome}
                {linha.email && <span className="text-[var(--color-muted-3)]"> · {linha.email}</span>}
              </span>
              <button
                type="button"
                onClick={() => remover(i)}
                disabled={desabilitado}
                aria-label={`Remover responsável ${linha.nome}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--color-critical)] hover:bg-red-50 disabled:opacity-50"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <select
        value=""
        onChange={(e) => adicionar(e.target.value)}
        disabled={desabilitado || disponiveis.length === 0}
        aria-label={`Adicionar ${campo.rotulo.toLowerCase()}`}
        className={`${CLASSE_INPUT} bg-white`}
      >
        <option value="">{mensagemVazia}</option>
        {disponiveis.map((r) => (
          <option key={r.id} value={r.id}>
            {r.email ? `${r.nome} (${r.email})` : r.nome}
          </option>
        ))}
      </select>
      <LinkGerenciarResponsaveis />
    </fieldset>
  )
}

function LinkGerenciarResponsaveis() {
  return (
    <p className="mt-1.5 text-xs text-[var(--color-muted-3)]">
      As pessoas vêm do cadastro de{' '}
      <Link to="/configuracoes" className="font-medium text-[var(--color-accent)] hover:underline">
        responsáveis em Configurações
      </Link>
      .
    </p>
  )
}

// Uma pessoa do cadastro de responsáveis (ex.: o coordenador de um projeto). O valor do campo é só o nome, como
// o backend guarda. Um nome já gravado que não está (mais) no cadastro continua como opção, para não sumir.
function SelecaoResponsavel({ props, valor, aoMudar }) {
  const { responsaveis } = usePreferencias()
  const nomes = [...new Set(responsaveis.map((r) => r.nome))]
  const foraDoCadastro = valor && !nomes.includes(valor)
  return (
    <>
      <select {...props} value={valor ?? ''} onChange={(e) => aoMudar(e.target.value)} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{nomes.length === 0 && !valor ? 'Nenhum responsável cadastrado' : 'Nenhum'}</option>
        {foraDoCadastro && <option value={valor}>{valor}</option>}
        {nomes.map((nome) => (
          <option key={nome} value={nome}>
            {nome}
          </option>
        ))}
      </select>
      <LinkGerenciarResponsaveis />
    </>
  )
}

// Limiares novos a criar junto com este elemento (projeto/rubrica/meta/etapa/produto): cada linha vira um
// POST /limiares à parte, feito só depois que o elemento salvar com sucesso (ver PaginaFormulario.jsx),
// já com escopo/escopoId resolvidos pelo formulário — por isso cada linha só pede o que o limiar tem de
// próprio, nos mesmos termos do formulário "Novo Limiar de Alerta": caráter, valor (rótulo conforme o
// caráter), nome e cor.
function ListaLimiares({ campo, valor, desabilitado, aoMudar }) {
  const linhas = valor ?? []
  const existentes = linhas.filter((l) => l.id)
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-[var(--color-muted-1)]">{campo.rotulo}</legend>
      {linhas.length === 0 && <p className="text-sm text-[var(--color-muted-4)]">Nenhum limiar adicionado.</p>}
      <div className="flex flex-col gap-3">
        {linhas.map((linha, i) => {
          const existente = Boolean(linha.id)
          return (
            <div key={linha.id ?? `novo-${i}`} className="rounded-md border border-[var(--color-border)] p-3">
              <div className="mb-2 flex items-start gap-2">
                {existente ? (
                  <div className={`${CLASSE_INPUT} !w-auto flex-1 border-dashed bg-[var(--color-app-bg)] text-[var(--color-muted-2)]`}>
                    {caracterLimiarOpcoes.find((o) => o.valor === linha.carater)?.rotulo ?? linha.carater}
                  </div>
                ) : (
                  <select
                    value={linha.carater ?? ''}
                    onChange={(e) => atualizarLinha(i, { carater: e.target.value, valor: '' })}
                    disabled={desabilitado}
                    aria-label={`Caráter do limiar ${i + 1}`}
                    className={`${CLASSE_INPUT} !w-auto min-w-0 flex-1 bg-white`}
                  >
                    <option value="">Selecione o caráter…</option>
                    {caracterLimiarOpcoes.map((o) => (
                      <option key={o.valor} value={o.valor}>
                        {o.rotulo}
                      </option>
                    ))}
                  </select>
                )}
                <InputNumerico
                  aceitaDecimal={linha.carater !== 'CRONOGRAMA'}
                  placeholder={linha.carater === 'CRONOGRAMA' ? 'Dias' : linha.carater === 'FINANCEIRO' ? '%' : 'Valor'}
                  valor={linha.valor ?? ''}
                  aoMudar={(v) => atualizarLinha(i, { valor: v })}
                  disabled={desabilitado || !linha.carater}
                  aria-label={`Valor do limiar ${i + 1}`}
                  className={`${CLASSE_INPUT} !w-24 shrink-0`}
                />
                {!existente && (
                  <button
                    type="button"
                    onClick={() => remover(i)}
                    disabled={desabilitado}
                    aria-label={`Remover limiar ${i + 1}`}
                    className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-critical)] hover:bg-red-50 disabled:opacity-50"
                  >
                    ✕
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Nome do limiar"
                value={linha.nome ?? ''}
                onChange={(e) => atualizarLinha(i, { nome: e.target.value })}
                disabled={desabilitado}
                aria-label={`Nome do limiar ${i + 1}`}
                className={`${CLASSE_INPUT} mb-2`}
              />
              <div role="radiogroup" aria-label={`Cor do limiar ${i + 1}`} className="flex flex-wrap gap-2">
                {corLimiarOpcoes.map((o) => (
                  <button
                    key={o.valor}
                    type="button"
                    role="radio"
                    aria-checked={linha.cor === o.valor}
                    aria-label={o.rotulo}
                    title={o.rotulo}
                    disabled={desabilitado}
                    onClick={() => atualizarLinha(i, { cor: o.valor })}
                    className="flex h-6 w-6 items-center justify-center rounded-full disabled:opacity-50"
                    style={{ background: o.valor, outline: linha.cor === o.valor ? '2px solid var(--color-ink)' : 'none', outlineOffset: '2px' }}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {existentes.length > 0 && (
        <div className="mb-1 mt-3 text-sm font-medium text-[var(--color-muted-1)]">Novo limiar</div>
      )}
      <button
        type="button"
        onClick={() => aoMudar([...linhas, { carater: '', valor: '', nome: '', cor: '' }])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-[var(--color-accent)] hover:underline disabled:opacity-50"
      >
        + Adicionar limiar
      </button>
    </fieldset>
  )
}

// Itens de uma dedução (produto comprado ou beneficiário pago): cada linha soma no valor total, calculado
// aqui mesmo e mostrado ao vivo — o campo `valor` da dedução nem aparece no formulário, é sintetizado em
// paraPayload (ver FORM_SPECS.deducao).
function ItensDeducao({ campo, valor, desabilitado, aoMudar }) {
  const linhas = valor ?? []
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))
  const total = linhas.reduce((s, l) => s + (Number(l.valor) || 0), 0)

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-[var(--color-muted-1)]">
        {campo.rotulo}
        <span aria-hidden="true" className="text-[var(--color-critical)]"> *</span>
      </legend>
      {linhas.length === 0 && <p className="text-sm text-[var(--color-muted-4)]">Nenhum item adicionado.</p>}
      <div className="flex flex-col gap-2">
        {linhas.map((linha, i) => (
          <div key={i} className="flex items-start gap-2">
            <select
              value={linha.tipo ?? ''}
              onChange={(e) => atualizarLinha(i, { tipo: e.target.value })}
              disabled={desabilitado}
              aria-label={`Tipo do item ${i + 1}`}
              className={`${CLASSE_INPUT} !w-auto min-w-0 bg-white`}
            >
              <option value="">Tipo…</option>
              {tipoItemDeducaoOpcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Descrição (produto ou beneficiário)"
              value={linha.descricao ?? ''}
              onChange={(e) => atualizarLinha(i, { descricao: e.target.value })}
              disabled={desabilitado}
              aria-label={`Descrição do item ${i + 1}`}
              className={`${CLASSE_INPUT} min-w-0 flex-1`}
            />
            <InputNumerico
              placeholder="Valor"
              valor={linha.valor ?? ''}
              aoMudar={(v) => atualizarLinha(i, { valor: v })}
              disabled={desabilitado}
              aria-label={`Valor do item ${i + 1}`}
              className={`${CLASSE_INPUT} !w-28 shrink-0`}
            />
            <button
              type="button"
              onClick={() => remover(i)}
              disabled={desabilitado}
              aria-label={`Remover item ${i + 1}`}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-critical)] hover:bg-red-50 disabled:opacity-50"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => aoMudar([...linhas, { tipo: '', descricao: '', valor: '' }])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-[var(--color-accent)] hover:underline disabled:opacity-50"
      >
        + Adicionar item
      </button>
      <p className="mt-2 text-sm text-[var(--color-muted-1)]">
        Total: <strong className="font-mono">{formatarMoeda(total)}</strong>
      </p>
    </fieldset>
  )
}

// Etapas financeiras do projeto (parcelas do financiador): cada linha vira uma EtapaFinanceiro, uma vez que
// o projeto for salvo (mesmo mecanismo pós-save de `novosLimiares`/`criarLimiaresNovos`, ver
// PaginaFormulario.jsx). `opcoes.valorOrcado` (resolvido em montarOpcoesDoCampo, formSpecs.js) é o valor
// orçado que o projeto tem preenchido agora, usado só pra mostrar o percentual e a soma restante ao vivo —
// sem nenhuma etapa preenchida, o projeto nasce com uma "Etapa Única" (100%) automática.
function EtapasFinanceiroProjeto({ campo, valor, desabilitado, opcoes, aoMudar }) {
  const linhas = valor ?? []
  const valorOrcado = Number(opcoes.valorOrcado) || 0
  const atualizarLinha = (i, patch) => aoMudar(linhas.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))
  const somaDistribuida = linhas.reduce((s, l) => s + (Number(l.valorDistribuido) || 0), 0)
  const restante = valorOrcado - somaDistribuida

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-[var(--color-muted-1)]">{campo.rotulo}</legend>
      {linhas.length === 0 && (
        <p className="text-sm text-[var(--color-muted-4)]">
          Nenhuma etapa adicionada: o projeto tem uma única "Etapa Única" (100% do orçado). Adicione etapas para dividir o valor em parcelas; as rubricas serão redistribuídas.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {linhas.map((linha, i) => {
          const percentual = valorOrcado > 0 ? ((Number(linha.valorDistribuido) || 0) / valorOrcado) * 100 : 0
          return (
            <div key={i} className="rounded-md border border-[var(--color-border)] p-3">
              {linha.status === 'encerrada' && (
                <p className="mb-1.5 text-xs text-[var(--color-muted-3)]">Etapa encerrada (o saldo dela já foi registrado): mudar os valores pede confirmação.</p>
              )}
              <div className="mb-2 flex items-start gap-2">
                <InputNumerico
                  aceitaDecimal={false}
                  placeholder="Nº"
                  valor={linha.numero ?? ''}
                  aoMudar={(v) => atualizarLinha(i, { numero: v })}
                  disabled={desabilitado}
                  aria-label={`Número da etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} !w-16 shrink-0`}
                />
                <input
                  type="date"
                  value={linha.dataInicio ?? ''}
                  onChange={(e) => atualizarLinha(i, { dataInicio: e.target.value })}
                  disabled={desabilitado}
                  aria-label={`Início da etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} min-w-0 flex-1`}
                />
                <input
                  type="date"
                  value={linha.dataFim ?? ''}
                  onChange={(e) => atualizarLinha(i, { dataFim: e.target.value })}
                  disabled={desabilitado}
                  aria-label={`Término da etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  onClick={() => remover(i)}
                  disabled={desabilitado}
                  aria-label={`Remover etapa ${i + 1}`}
                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] text-[var(--color-critical)] hover:bg-red-50 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
              <div className="flex items-center gap-2">
                <InputNumerico
                  placeholder="Valor distribuído (R$)"
                  valor={linha.valorDistribuido ?? ''}
                  aoMudar={(v) => atualizarLinha(i, { valorDistribuido: v })}
                  disabled={desabilitado}
                  aria-label={`Valor distribuído na etapa ${i + 1}`}
                  className={`${CLASSE_INPUT} min-w-0 flex-1`}
                />
                <span className="w-16 shrink-0 text-right font-mono text-sm text-[var(--color-muted-2)]">{percentual.toFixed(2)}%</span>
              </div>
            </div>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => aoMudar([...linhas, { numero: linhas.length + 1, dataInicio: '', dataFim: '', valorDistribuido: '' }])}
        disabled={desabilitado}
        className="mt-2 text-sm font-medium text-[var(--color-accent)] hover:underline disabled:opacity-50"
      >
        + Adicionar etapa
      </button>
      {linhas.length > 0 && (
        <p className="mt-2 text-sm" style={{ color: restante === 0 ? 'var(--color-ok)' : 'var(--color-critical)' }}>
          {restante === 0
            ? 'A soma das etapas bate com o valor orçado.'
            : `Falta distribuir ${formatarMoeda(restante)} (soma das etapas tem que fechar com o valor orçado).`}
        </p>
      )}
    </fieldset>
  )
}

// Um campo de formulário dirigido por uma entrada de FORM_SPECS (src/forms/formSpecs.js).
// `opcoes` = { lista: [{ valor, rotulo }], mensagemVazia } para selects.
export default function CampoFormulario({ campo, valor, erro, desabilitado, opcoes, aoMudar }) {
  const id = `campo-${campo.chave}`
  const props = {
    id,
    disabled: desabilitado,
    'aria-invalid': !!erro,
    'aria-describedby': erro ? `${id}-erro` : undefined,
    'aria-required': campo.obrigatorio === true || undefined,
  }
  const texto = (e) => aoMudar(e.target.value)

  let controle
  if (campo.tipo === 'area') {
    controle = <textarea {...props} rows={3} value={valor ?? ''} onChange={texto} className={`${CLASSE_INPUT} resize-y`} />
  } else if (campo.tipo === 'select') {
    controle = (
      <select {...props} value={valor ?? ''} onChange={texto} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{opcoes.mensagemVazia ?? 'Selecione…'}</option>
        {opcoes.lista.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    )
  } else if (campo.tipo === 'multiSelect') {
    controle = <ListaSuspensaMultipla props={props} campo={campo} valor={valor ?? []} opcoes={opcoes} aoMudar={aoMudar} />
  } else if (campo.tipo === 'elementoRelacionado') {
    controle = (
      <select {...props} value={valor ?? ''} onChange={texto} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{opcoes.mensagemVazia ?? 'Nenhum (opcional)'}</option>
        {opcoes.grupos.map((g) => (
          <optgroup key={g.rotulo} label={g.rotulo}>
            {g.opcoes.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.rotulo}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    )
  } else if (campo.tipo === 'corLimiar') {
    controle = (
      <div role="radiogroup" aria-label={campo.rotulo} className="flex flex-wrap gap-2.5">
        {opcoes.lista.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={valor === o.valor}
            aria-label={o.rotulo}
            title={o.rotulo}
            disabled={props.disabled}
            onClick={() => aoMudar(o.valor)}
            className="flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-50"
            style={{ background: o.valor, outline: valor === o.valor ? '2px solid var(--color-ink)' : 'none', outlineOffset: '2px' }}
          />
        ))}
      </div>
    )
  } else if (campo.tipo === 'responsavel') {
    controle = <SelecaoResponsavel props={props} valor={valor} aoMudar={aoMudar} />
  } else if (campo.tipo === 'listaResponsaveis') {
    controle = <ListaResponsaveis campo={campo} valor={valor} desabilitado={desabilitado} aoMudar={aoMudar} />
  } else if (campo.tipo === 'limiares') {
    controle = <ListaLimiares campo={campo} valor={valor} desabilitado={desabilitado} aoMudar={aoMudar} />
  } else if (campo.tipo === 'itensDeducao') {
    controle = <ItensDeducao campo={campo} valor={valor} desabilitado={desabilitado} aoMudar={aoMudar} />
  } else if (campo.tipo === 'etapasFinanceiroProjeto') {
    controle = <EtapasFinanceiroProjeto campo={campo} valor={valor} desabilitado={desabilitado} opcoes={opcoes} aoMudar={aoMudar} />
  } else if (campo.tipo === 'booleano') {
    controle = (
      <label className="flex items-center gap-2 text-sm text-[var(--color-muted-1)]">
        <input
          {...props}
          type="checkbox"
          checked={!!valor}
          onChange={(e) => aoMudar(e.target.checked)}
          className="h-4 w-4 accent-[var(--color-accent)]"
        />
        {campo.rotulo}
      </label>
    )
  } else if (campo.tipo === 'float' || campo.tipo === 'inteiro') {
    controle = (
      <InputNumerico
        {...props}
        aceitaDecimal={campo.tipo === 'float'}
        valor={valor ?? ''}
        aoMudar={aoMudar}
        className={CLASSE_INPUT}
      />
    )
  } else {
    controle = (
      <input
        {...props}
        type={TIPO_DO_INPUT[campo.tipo] ?? 'text'}
        max={campo.max}
        maxLength={campo.maxLen}
        autoComplete={AUTOCOMPLETE[campo.tipo] ?? 'off'}
        value={valor ?? ''}
        onChange={texto}
        className={CLASSE_INPUT}
      />
    )
  }

  return (
    <div>
      {campo.tipo !== 'booleano' &&
        campo.tipo !== 'listaResponsaveis' &&
        campo.tipo !== 'limiares' &&
        campo.tipo !== 'itensDeducao' &&
        campo.tipo !== 'etapasFinanceiroProjeto' && (
          <label htmlFor={id} className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
            {campo.rotulo}
            {campo.obrigatorio && <span aria-hidden="true" className="text-[var(--color-critical)]"> *</span>}
          </label>
        )}
      {controle}
      {erro && (
        <p id={`${id}-erro`} className="mt-1 text-xs text-[var(--color-critical)]">
          {erro}
        </p>
      )}
    </div>
  )
}
