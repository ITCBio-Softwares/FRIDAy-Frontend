// Confere o front contra o repositório do backend (só leitura): enums, campos dos formulários,
// obrigatoriedade e limites de tamanho (src/schemas), e inconsistências do próprio backend
// entre schemas e modelos. Uso: npm run validar-backend
// Caminho do backend: variável BACKEND_PATH, ou ../SIGPRO---Backend (pasta vizinha).
import { createServer } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const raiz = resolve(import.meta.dirname, '..')
const backend = resolve(process.env.BACKEND_PATH ?? join(raiz, '..', 'SIGPRO---Backend'))
if (!existsSync(join(backend, 'src', 'models', 'enums.py'))) {
  console.warn(`Backend não encontrado em ${backend}. Defina BACKEND_PATH. Nada foi validado.`)
  process.exit(process.argv.includes('--exigir') ? 1 : 0)
}

const ler = (...partes) => readFileSync(join(backend, ...partes), 'utf8').replace(/\r/g, '')
const snake = (s) => s.replace(/[A-Z]/g, (l) => `_${l.toLowerCase()}`)

// --- enums.py -----------------------------------------------------------------------------------
const enums = {}
{
  let atual = null
  for (const linha of ler('src', 'models', 'enums.py').split('\n')) {
    const classe = /^class (\w+)\(str, enum\.Enum\):/.exec(linha)
    if (classe) {
      atual = classe[1]
      enums[atual] = []
      continue
    }
    if (/^class /.test(linha)) atual = null
    const valor = /^    [A-Z_0-9]+ = "([^"]+)"/.exec(linha)
    if (valor && atual) enums[atual].push(valor[1])
  }
}

// --- schemas/*.py ---------------------------------------------------------------------------------
// Devolve { NomeDaClasse: { bases: [...], campos: { nome: { obrigatorio, minLen, maxLen, ge, gt, le, enum } } } }
const classes = {}
function lerSchema(arquivo) {
  const linhas = ler('src', 'schemas', arquivo).split('\n')
  let atual = null
  for (let i = 0; i < linhas.length; i++) {
    const cabecalho = /^class (\w+)\(([^)]*)\):/.exec(linhas[i])
    if (cabecalho) {
      atual = { bases: cabecalho[2].split(',').map((b) => b.trim()), campos: {} }
      classes[cabecalho[1]] = atual
      continue
    }
    if (/^\S/.test(linhas[i])) atual = null
    const campo = atual && /^    ([a-z]\w*): (.+)$/.exec(linhas[i])
    if (!campo || campo[1] === 'model_config') continue

    let bloco = linhas[i]
    while (i + 1 < linhas.length && (/^ {8}/.test(linhas[i + 1]) || /^ {4}\)/.test(linhas[i + 1]))) bloco += '\n' + linhas[++i]

    const anotacao = campo[2].split(' = ')[0]
    const apos = bloco.split(' = ').slice(1).join(' = ')
    let obrigatorio
    if (!bloco.includes(' = ')) obrigatorio = true
    else if (/^Field\(\s*\.\.\./.test(apos)) obrigatorio = true
    else obrigatorio = false
    const numero = (re) => (re.exec(bloco) ? Number(re.exec(bloco)[1]) : undefined)
    atual.campos[campo[1]] = {
      obrigatorio,
      minLen: numero(/min_length=(\d+)/),
      maxLen: numero(/max_length=(\d+)/),
      ge: numero(/\bge=([\d.]+)/),
      gt: numero(/\bgt=([\d.]+)/),
      le: numero(/\ble=([\d.]+)/),
      enum: Object.keys(enums).find((e) => new RegExp(`\\b${e}\\b`).test(anotacao)),
    }
  }
}
for (const a of ['usuario', 'financiador', 'projeto', 'limiar_projeto', 'rubrica', 'deducao', 'meta', 'etapa', 'produto', 'conta']) {
  lerSchema(`${a}_schema.py`)
}
function camposDe(nome, visitados = new Set()) {
  const c = classes[nome]
  if (!c || visitados.has(nome)) return {}
  visitados.add(nome)
  return Object.assign({}, ...c.bases.map((b) => camposDe(b, visitados)), c.campos)
}

// --- models/*.py --------------------------------------------------------------------------------
const colunasDoModelo = (arquivo, classe) => {
  const texto = ler('src', 'models', arquivo)
  const inicio = texto.indexOf(`class ${classe}(Base)`)
  const resto = texto.slice(inicio + 1)
  const fim = resto.search(/\nclass \w+\(/)
  const corpo = fim < 0 ? resto : resto.slice(0, fim)
  const nomes = new Set()
  for (const m of corpo.matchAll(/^    (\w+): (?:Mapped|AssociationProxy)\[/gm)) nomes.add(m[1])
  for (const m of corpo.matchAll(/@property\n    def (\w+)/g)) nomes.add(m[1])
  return nomes
}

// --- front -----------------------------------------------------------------------------------------
const vite = await createServer({ root: raiz, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { FORM_SPECS } = await vite.ssrLoadModule('/src/forms/formSpecs.js')
const dados = await vite.ssrLoadModule('/src/data/enums.js')
await vite.close()

const erros = []
const avisos = []
const problemasDoBackend = []
const adiantados = [] // propostas do front que o backend ainda não tem (não são erro)

// 1) Enums
const ENUMS_DO_FRONT = {
  statusProjetoOpcoes: ['StatusProjeto'],
  situacaoFinanceiraOpcoes: ['SituacaoFinanceira'],
  situacaoEnvioOpcoes: ['SituacaoEnvio'],
  situacaoNotaFiscalOpcoes: ['SituacaoNotaFiscal'],
  categoriaRubricaOpcoes: ['CategoriaRubrica'],
  naturezaDespesaOpcoes: ['NaturezaDespesa'],
  statusMetaOuEtapaOpcoes: ['StatusCronograma'],
  statusProdutoOpcoes: ['StatusProduto'],
  statusUsuarioOpcoes: ['StatusUsuario'],
  caracterLimiarOpcoes: ['CaracterLimiar'],
  corLimiarOpcoes: ['CorLimiar'],
}
for (const [lista, nomesEnum] of Object.entries(ENUMS_DO_FRONT)) {
  const doFront = new Set(dados[lista].map((o) => o.valor))
  for (const nomeEnum of nomesEnum) {
    const doBackend = new Set(enums[nomeEnum])
    const faltam = [...doBackend].filter((v) => !doFront.has(v))
    const sobram = [...doFront].filter((v) => !doBackend.has(v))
    if (faltam.length) erros.push(`enum ${nomeEnum}: o front não oferece ${faltam.join(', ')} (${lista})`)
    if (sobram.length) erros.push(`enum ${nomeEnum}: o front oferece valores que o backend rejeita: ${sobram.join(', ')} (${lista})`)
  }
}

// 2) Formulários x schemas
const SCHEMAS = {
  financiador: ['FinanciadorCreate', 'FinanciadorUpdate', 'Financiador', 'financiador.py'],
  projeto: ['ProjetoCreate', 'ProjetoUpdate', 'Projeto', 'projeto.py'],
  limiar: ['LimiarProjetoCreate', 'LimiarProjetoUpdate', 'LimiarProjeto', 'limiar_projeto.py'],
  rubrica: ['RubricaCreate', 'RubricaUpdate', 'Rubrica', 'rubrica.py'],
  deducao: ['DeducaoCreate', 'DeducaoUpdate', 'DeducoesMensais', 'deducao.py'],
  meta: ['MetaCreate', 'MetaUpdate', 'Meta', 'meta.py'],
  etapa: ['EtapaCreate', 'EtapaUpdate', 'Etapa', 'etapa.py'],
  produto: ['ProdutoCreate', 'ProdutoUpdate', 'Produto', 'produto.py'],
  usuario: ['UsuarioCreate', 'UsuarioUpdate', 'Usuario', 'usuario.py'],
  conta: ['ContaCreate', 'ContaUpdate', 'Conta', 'conta.py'],
}
// Campos que o backend preenche sozinho ou que não vêm de formulário. `responsaveis_ids` não é coluna: o serviço da etapa
// o transforma em ligações N–N (tabela etapa_responsavel).
const AUTOMATICOS = new Set(['senha', 'responsaveis_ids'])

for (const [chave, [criar, atualizar, modelo, arquivoModelo]] of Object.entries(SCHEMAS)) {
  const create = camposDe(criar)
  const update = camposDe(atualizar)
  const spec = FORM_SPECS[chave]
  const doFront = Object.fromEntries(spec.campos.map((c) => [snake(c.chave), c]))
  const onde = `formulário "${chave}" (${criar})`

  for (const [nome, campo] of Object.entries(doFront)) {
    const c = create[nome]
    if (!c) {
      if (campo.pendenteBackend)
        adiantados.push(`${onde}: o campo proposto "${nome}" ainda não existe no schema (o front só o mostra quando a API tiver os dados)`)
      // `virtual`: campo só do front, montado em UI (ex.: os níveis de cascata do limiar) que o
      // `paraPayload` do spec traduz pros campos de verdade antes de enviar — não existe no schema
      // por definição, não é uma divergência.
      else if (!campo.virtual) erros.push(`${onde}: o campo "${nome}" não existe no schema; o backend o ignora ou rejeita`)
      continue
    }
    if (campo.obrigatorio === true && !c.obrigatorio && campo.padrao === undefined && !campo.mostrarSe && !campo.obrigatorioNoServico)
      avisos.push(`${onde}: "${nome}" é obrigatório no front e opcional no backend`)
    if (c.obrigatorio && !campo.obrigatorio && campo.padrao === undefined && !campo.mostrarSe) {
      avisos.push(
        `${onde}: "${nome}" é obrigatório no backend e opcional no front (o front calcula o próximo número ao criar; sem isso o backend responde 422)`
      )
    }
    if (c.maxLen !== undefined && campo.maxLen !== c.maxLen)
      avisos.push(`${onde}: "${nome}" aceita até ${c.maxLen} caracteres no backend (front: ${campo.maxLen ?? 'sem limite'})`)
    if (c.minLen !== undefined && campo.minLen !== c.minLen)
      avisos.push(`${onde}: "${nome}" exige ${c.minLen}+ caracteres no backend (front: ${campo.minLen ?? 'sem mínimo'})`)
    if (c.le !== undefined && campo.max !== c.le)
      avisos.push(`${onde}: "${nome}" tem máximo ${c.le} no backend (front: ${campo.max ?? 'sem máximo'})`)
    if (c.ge !== undefined && campo.min !== c.ge)
      avisos.push(`${onde}: "${nome}" tem mínimo ${c.ge} no backend (front: ${campo.min ?? 'sem mínimo'})`)
    if (c.gt !== undefined && !campo.positivo) avisos.push(`${onde}: "${nome}" deve ser maior que ${c.gt} no backend`)
    if (c.enum && Array.isArray(campo.opcoes)) {
      const doBackend = new Set(enums[c.enum])
      const valores = new Set(campo.opcoes.map((o) => o.valor))
      if ([...doBackend].some((v) => !valores.has(v)) || [...valores].some((v) => !doBackend.has(v))) {
        erros.push(`${onde}: as opções de "${nome}" não batem com o enum ${c.enum}`)
      }
    }
    const travado = campo.editavelEmEdicao === false
    if (!travado && !update[nome] && campo.mostrarSe === undefined)
      avisos.push(`${onde}: "${nome}" é editável no front, mas não existe em ${atualizar}`)
  }
  const colunas = colunasDoModelo(arquivoModelo, modelo)
  for (const [nome, c] of Object.entries(create)) {
    // Campo que o schema exige mas o modelo nem tem é defeito do backend (listado abaixo), não do front.
    // `produzCampos` do spec: nomes que o `paraPayload` monta a partir de campos virtuais (ver acima).
    if (!doFront[nome] && !spec.produzCampos?.includes(nome) && c.obrigatorio && !AUTOMATICOS.has(nome) && colunas.has(nome)) {
      erros.push(`${onde}: o schema exige "${nome}" e o formulário não tem esse campo`)
    }
  }

  // 3) Inconsistências dentro do próprio backend (schema x modelo)
  for (const nome of Object.keys(create)) {
    if (!colunas.has(nome) && !AUTOMATICOS.has(nome)) {
      problemasDoBackend.push(
        `${criar}.${nome} não existe no modelo ${modelo}: ${create[nome].obrigatorio ? 'campo OBRIGATÓRIO no schema que o modelo não tem, então criar pela API não vai funcionar' : 'o valor enviado seria ignorado ou causaria erro ao gravar'}`
      )
    }
  }
}

// Formulários que não têm schema no backend: só são aceitos se declarados como propostos.
for (const [chave, spec] of Object.entries(FORM_SPECS)) {
  if (SCHEMAS[chave]) continue
  if (spec.proposto)
    adiantados.push(`formulário "${chave}" (recurso /${spec.recurso}): proposto pelo front; não existe tabela nem schema no backend`)
  else erros.push(`formulário "${chave}" não tem schema no backend e não está marcado como \`proposto\``)
}

// Outras observações do backend úteis ao front
const meta = camposDe('MetaCreate')
if (meta.numero?.obrigatorio) {
  problemasDoBackend.push(
    'MetaCreate.numero é obrigatório, mas a especificação das regras de serviço diz que o serviço numera sozinho quando vem vazio. Deveria ser opcional.'
  )
}
const etapa = camposDe('EtapaCreate')
if (etapa.numero?.obrigatorio) {
  problemasDoBackend.push('EtapaCreate.numero é obrigatório, mas o serviço deveria numerar sozinho quando vem vazio (mesma especificação).')
}

const secao = (titulo, itens) => {
  console.log(`\n${titulo} (${itens.length})`)
  for (const i of itens) console.log(`  - ${i}`)
}
console.log(`Backend: ${backend}`)
secao('ERROS no front (quebram contra o backend)', erros)
secao('AVISOS (diferenças que merecem decisão)', avisos)
secao('PROBLEMAS NO BACKEND (não alterados aqui)', problemasDoBackend)
secao('ADIANTADOS NO FRONT (propostas que dependem do backend)', adiantados)
process.exit(erros.length > 0 ? 1 : 0)
