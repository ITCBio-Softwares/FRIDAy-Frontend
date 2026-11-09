// Gera docs/CONTRATO_API.md a partir de src/forms/formSpecs.js: o que o front envia ao criar/editar
// cada registro. Rode `npm run contrato` sempre que mudar um formulário e entregue o arquivo ao backend.
// Para conferir esse contrato contra os schemas do backend, rode `npm run validar-backend`.
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { FORM_SPECS } = await vite.ssrLoadModule('/src/forms/formSpecs.js')
await vite.close()

const snake = (s) => s.replace(/[A-Z]/g, (l) => `_${l.toLowerCase()}`)

const TIPO_JSON = {
  texto: 'string',
  email: 'string (e-mail)',
  url: 'string (URL http/https)',
  senha: 'string',
  area: 'string',
  data: 'string `AAAA-MM-DD`',
  mes: 'string `AAAA-MM`',
  float: 'number',
  inteiro: 'integer',
  booleano: 'boolean',
  select: 'string (enum)',
  multiSelect: 'array de string (enum)',
  responsavel: 'string (id de um responsável do cadastro)',
  listaResponsaveis: 'array de string (ids de responsáveis do cadastro)',
}

function valoresPermitidos(campo) {
  if (typeof campo.opcoes === 'string') return `id de \`${campo.opcoes}\``
  if (Array.isArray(campo.opcoes)) return campo.opcoes.map((o) => `\`${o.valor}\``).join(', ')
  return ''
}

function limites(c) {
  const partes = []
  if (c.minLen) partes.push(`≥ ${c.minLen} caracteres`)
  if (c.maxLen) partes.push(`≤ ${c.maxLen} caracteres`)
  if (c.positivo) partes.push('> 0')
  else if (c.min !== undefined) partes.push(`≥ ${c.min}`)
  if (c.max !== undefined) partes.push(`≤ ${c.max}`)
  return partes.join(', ')
}

const linhas = [
  '# Contrato de envio dos formulários (front → backend)',
  '',
  '> Gerado por `npm run contrato` a partir de `src/forms/formSpecs.js`. Não edite à mão.',
  '> Os nomes e limites seguem `src/schemas/*.py` e `docs/diagrams/schema.dbml` do backend; `npm run validar-backend` confere isso.',
  '',
  '## Convenções',
  '',
  '- Corpo em JSON com chaves em snake_case (`VITE_API_CASE=snake`, o padrão). Datas em `AAAA-MM-DD` (o backend também aceita `DD/MM/AAAA`).',
  '- **Criação** (`POST /recurso`): campos opcionais vazios são **omitidos**.',
  '- **Edição** (`PUT /recurso/{id}`): os `*Update` do backend são parciais (todos os campos opcionais), então só vão os campos editáveis; campos opcionais apagados vão como `null`; campos "travado" **não são enviados**.',
  '- **Exclusão** (`DELETE /recurso/{id}`, resposta `204`): o front pede confirmação e mostra a mensagem do backend se ele recusar (`409` com `{ "detail": "texto" }`). No backend, projetos, financiadores, rubricas, deduções e produtos são **inativados** (`ativo = false`); metas e etapas são excluídas de verdade; usuários passam a `INATIVO`. Travas: financiador com projetos; projeto e rubrica com deduções; meta com produto concluído ou entregue.',
  '- Para editar, o front carrega o registro com `GET /recurso/{id}`.',
  '- Alterações rápidas também são `PUT`: `produtos` → `{ status }` ou `{ prioridade }`; `usuarios` → `{ status: "ATIVO" | "INATIVO" }`.',
  '- Erro de validação: `422` com `{ "detail": [{ "loc": ["body", "campo"], "msg": "texto" }] }`. A mensagem aparece sob o campo do formulário. Outros erros (`400` de duplicado, `404`, `409`): `{ "detail": "texto" }`.',
  '- Listas: arrays paginados por `?skip=N&limit=100` (máximo 500); o front pede páginas de 100 até vir uma incompleta. Projetos, financiadores e produtos inativos são escondidos no próprio front.',
  '- Respostas: datas `DD/MM/AAAA` e `Decimal` como texto são aceitos; o front converte.',
  '- O front valida obrigatoriedade, formato e limites, mas **o backend deve revalidar tudo**.',
  '- Após criar/editar, a resposta deve ser o registro completo (qualquer 2xx serve; o front recarrega as listas).',
  '',
]

for (const [chave, spec] of Object.entries(FORM_SPECS)) {
  const rota = `/${spec.recurso}`
  linhas.push(`## ${spec.titulo.replace(/^(Novo|Nova) /, '')} (\`${chave}\`)`, '')
  if (spec.proposto) linhas.push('> **Proposto pelo front:** ainda não existe tabela nem schema no backend.', '')
  if (chave === 'limiar')
    linhas.push(
      '> **Não há limiares padrão:** valem só os cadastrados no banco (escopo polimórfico: projeto, rubrica, meta, etapa, produto ou dedução).',
      ''
    )
  const excluir = spec.excluir === false ? '' : ` · \`DELETE ${rota}/{id}\``
  linhas.push(`\`POST ${rota}\` · \`GET ${rota}/{id}\` · \`PUT ${rota}/{id}\`${excluir}`)
  linhas.push(
    `Telas do front: \`/${spec.recurso}/novo\` e \`/${spec.recurso}/:id/editar\`.${spec.excluir === false ? ' Sem exclusão (a conta é inativada).' : ''}`,
    ''
  )
  linhas.push('| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |', '|---|---|---|---|---|---|')
  for (const c of spec.campos) {
    const obrigatorio = c.obrigatorio === true ? 'sim' : c.obrigatorio === 'criacao' ? 'só ao criar' : 'não'
    const condicional = c.mostrarSe && chave === 'limiar' ? ' (conforme o tipo)' : c.pendenteBackend ? ' (proposto)' : ''
    // `virtual`: campo só do formulário (filtro de cascata, lista que vira outra chamada...): nunca vai no corpo do recurso.
    const edicao = c.virtual
      ? 'só do front (não enviado)'
      : c.mostrarSe && chave === 'usuario'
        ? 'não enviado'
        : c.editavelEmEdicao === false
          ? 'travado'
          : 'editável'
    const tipo = typeof c.opcoes === 'string' ? 'string (id)' : TIPO_JSON[c.tipo]
    linhas.push(`| \`${snake(c.chave)}\` | ${tipo} | ${obrigatorio}${condicional} | ${limites(c)} | ${edicao} | ${valoresPermitidos(c)} |`)
  }
  linhas.push('')
}

linhas.push('## Rotas assumidas pelo front', '')
linhas.push('Caminhos usados pelo front (todos em `src/api/servicos.js`), conferidos com os routers do backend:', '')
linhas.push('- Autenticação (login e token) foi retirada do front por enquanto: nenhuma chamada envia `Authorization`.')
linhas.push(
  '- Existem no backend: `GET/POST /x` e `GET/PUT/DELETE /x/{id}` para `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos` e `usuarios` (em usuários, `DELETE` inativa); `GET /alertas`; `GET /logs`. `GET /projetos/{id}` devolve `financiador` e `limiares` (`ProjetoDetalhadoResponse`).'
)
linhas.push(
  '- **Não existem ainda no backend:** `/limiares` (CRUD), `GET /dashboard` e `GET /usuarios/exportar`. O front calcula o dashboard com as listas (e aceita a rota quando ela existir, com `?instituicao=ITCBIO|UFPE`) e gera o CSV de usuários localmente.'
)
linhas.push('- As abas do Dashboard são a **instituição executora** do projeto (`instituicao`: `ITCBIO` ou `UFPE`).')
linhas.push('')

mkdirSync('docs', { recursive: true })
writeFileSync('docs/CONTRATO_API.md', linhas.join('\n'), 'utf8')
console.log('docs/CONTRATO_API.md gerado')
