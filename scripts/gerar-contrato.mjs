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
  '- **Edição** (`PATCH /recurso/{id}`): os `*Update` do backend são parciais, então só vão os campos editáveis; campos opcionais apagados vão como `null`; campos "travado" **não são enviados**.',
  '- **Exclusão** (`DELETE /recurso/{id}`, resposta `204`): o front pede confirmação e mostra a mensagem do backend se ele recusar. Travas esperadas (mapa de telas): financiador com projetos; projeto com deduções (execução financeira); rubrica com deduções → `409` com `{ "detail": "texto" }`. Cascatas: projeto → rubricas, metas, etapas, produtos e limiares; meta → etapas e produtos; etapa → produtos ficam sem etapa.',
  '- Para editar, o front carrega o registro com `GET /recurso/{id}`.',
  '- Alterações rápidas também são `PATCH`: `produtos` → `{ status }` ou `{ prioridade }`; `usuarios` → `{ status: "ATIVO" | "INATIVO" }`.',
  '- Erro de validação: `422` com `{ "detail": [{ "loc": ["body", "campo"], "msg": "texto" }] }`. A mensagem aparece sob o campo do formulário. Outros erros: `{ "detail": "texto" }`.',
  '- Listas: aceita array simples ou `{ items, total, page, size, pages }` (fastapi-pagination); o front pede `?page=N&size=100` até esgotar as páginas.',
  '- Respostas: datas `DD/MM/AAAA` e `Decimal` como texto são aceitos; o front converte.',
  '- O front valida obrigatoriedade, formato e limites, mas **o backend deve revalidar tudo**.',
  '- Após criar/editar, a resposta deve ser o registro completo (qualquer 2xx serve; o front recarrega as listas).',
  '',
]

for (const [chave, spec] of Object.entries(FORM_SPECS)) {
  const rota = `/${spec.recurso}`
  linhas.push(`## ${spec.titulo.replace(/^(Novo|Nova) /, '')} (\`${chave}\`)`, '')
  if (spec.proposto) linhas.push('> **Proposto pelo front:** ainda não existe tabela nem schema no backend (ver `docs/TODO.md`, BACK-09).', '')
  const excluir = spec.excluir === false ? '' : ` · \`DELETE ${rota}/{id}\``
  linhas.push(`\`POST ${rota}\` · \`GET ${rota}/{id}\` · \`PATCH ${rota}/{id}\`${excluir}`)
  linhas.push(`Telas do front: \`/${spec.recurso}/novo\` e \`/${spec.recurso}/:id/editar\`.${spec.excluir === false ? ' Sem exclusão (a conta é inativada).' : ''}`, '')
  linhas.push('| Campo | Tipo | Obrigatório | Limites | Na edição | Valores permitidos |', '|---|---|---|---|---|---|')
  for (const c of spec.campos) {
    const obrigatorio = c.obrigatorio === true ? 'sim' : c.obrigatorio === 'criacao' ? 'só ao criar' : 'não'
    const condicional = c.mostrarSe && chave === 'limiar' ? ' (conforme o tipo)' : c.pendenteBackend ? ' (proposto)' : ''
    const edicao = c.mostrarSe && chave === 'usuario' ? 'não enviado' : c.editavelEmEdicao === false ? 'travado' : 'editável'
    const tipo = typeof c.opcoes === 'string' ? 'string (id)' : TIPO_JSON[c.tipo]
    linhas.push(`| \`${snake(c.chave)}\` | ${tipo} | ${obrigatorio}${condicional} | ${limites(c)} | ${edicao} | ${valoresPermitidos(c)} |`)
  }
  linhas.push('')
}

linhas.push('## Rotas assumidas pelo front', '')
linhas.push('O backend ainda não tem routers; estes caminhos estão em `src/api/servicos.js` e precisam ser confirmados:', '')
linhas.push('- Autenticação (login e token) foi retirada do front por enquanto: nenhuma chamada envia `Authorization`. Ver `docs/TODO.md`.')
linhas.push('- Coleções `GET/POST /x` e `GET/PATCH/DELETE /x/{id}` para `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios` e `limiares`. `GET /projetos/{id}` deve devolver `financiador` e `limiares` (`ProjetoDetalhadoResponse`).')
linhas.push('- `GET /alertas`, `GET /dashboard` e `GET /usuarios/exportar?formato=csv` (formatos ainda não definidos no backend; ver `docs/VALIDACAO_BACKEND.md`).')
linhas.push('- **Escopos (abas do Dashboard), estáticos:** o front só lê `GET /escopos` (lista `{ id, nome, descricao, ativo }`; não cria, edita nem exclui; se a rota responder 404 o front não mostra abas), `escopo_id` opcional no projeto e `GET /dashboard?escopo_id=...` para os números de uma aba.')
linhas.push('')

mkdirSync('docs', { recursive: true })
writeFileSync('docs/CONTRATO_API.md', linhas.join('\n'), 'utf8')
console.log('docs/CONTRATO_API.md gerado')
