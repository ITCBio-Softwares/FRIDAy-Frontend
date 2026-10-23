# Proposta de rotas para os gráficos — cálculos hoje feitos no front

Hoje o Dashboard Executivo e o Painel de Risco (aba Visão Geral de um projeto) são calculados no
**front**, a partir das listas cruas (`GET /projetos`, `/financiadores`, `/rubricas`, `/deducoes`,
`/rubricas-etapa`, `/limiares`...), porque as rotas abaixo não existem no backend (conferido no commit
`37e630b`, de 21/10/2026: não há `GET /dashboard`, `GET /projetos/{id}/painel-risco` nem os campos
`elemento_titulo`/`elemento_progresso` em `LimiarProjetoResponse`). Este documento descreve exatamente essas
contas, pra que o backend possa devolvê-las prontas e o front só precise exibir.

**Custo de calcular no front:** abrir o Dashboard baixa 5 coleções inteiras (projetos, financiadores,
rubricas, deduções e fatias), 7 requisições `GET` no total (inclui o `/dashboard`, que hoje dá 404, e o
`/health` do aviso de conexão); a aba Visão Geral de um projeto faz 11 (limiares, metas, etapas, produtos,
fatias, rubricas do projeto...). O front já
reaproveita o que acabou de baixar (`colecaoCrua`, em `src/api/colecoes.js`), então o gasto é de volume, não de
repetição. Quanto maior o banco, mais pesa: é o principal motivo para o backend assumir essas contas.

- `src/api/dashboard.js` (função `dashboardLocal`) — todo o cálculo da seção 1.
- `src/pages/projeto/PainelDeRisco.jsx` (função `infoDoElemento`) — todo o cálculo da seção 2.
- Como a **dedução** se liga à rubrica: ela aponta para uma **fatia** (`rubrica_etapa_id`, a rubrica numa etapa
  financeira), e a fatia aponta para a rubrica geral. `dashboardLocal` resolve `deducao → fatia → rubrica`
  antes de agrupar; o backend pode usar direto o `rubrica_id` que já devolve na dedução.

**O front já está pronto pra isso**: `buscarDashboard()` já chama `GET /dashboard` primeiro e só cai no
cálculo local se a resposta vier `404`, `405` ou `501`. Implementando a rota com o formato da seção 1, o
front passa a usar os dados do backend **sem nenhuma mudança de código** — só é preciso tirar o fallback
depois, quando quiserem parar de calcular no front.

Convenção: todos os nomes de campo abaixo estão em `camelCase` (é o que o front usa internamente); o
`src/api/client.js` já converte `snake_case`⇄`camelCase` automaticamente em toda chamada, então o backend
pode (e deve) devolver tudo em `snake_case`, como já faz no resto da API.

---

## 1. `GET /dashboard`

### Parâmetros

| Parâmetro | Obrigatório | Valores | Efeito |
|---|---|---|---|
| `instituicao` | Não | `ITCBIO` \| `UFPE` | Sem o parâmetro: todos os projetos ativos. Com ele: só os projetos ativos dessa instituição. |

Em todo o cálculo abaixo, "recorte" = projetos com `ativo = true` (e, se `instituicao` foi passado, com
`instituicao` igual ao parâmetro).

### Formato da resposta

```jsonc
{
  "kpis": {
    "saldoGlobal": 6499050.00,
    "totalExecutado": 3440950.00,
    "totalOrcado": 9940000.00
  },
  "distribuicaoFinanciadores": [
    { "nome": "BNB/FUNDECI", "valor": 1500000.00 },
    { "nome": "Sem financiador", "valor": 300000.00 }
  ],
  "execucaoPorProjeto": [
    { "projetoId": "3f6855eb-...", "projeto": "CARCINI-BNB", "orcado": 1500000.00, "executado": 1070000.00 }
  ],
  "deducoesPorMes": {
    "categorias": ["MATERIAL_PERMANENTE", "SERVICO_TERCEIRO", "RECURSOS_HUMANOS"],
    "dados": [
      {
        "competencia": "2026-03",
        "MATERIAL_PERMANENTE": 41500.00,
        "SERVICO_TERCEIRO": 0,
        "RECURSOS_HUMANOS": 12000.00,
        "porNatureza": {
          "MATERIAL_PERMANENTE": [{ "natureza": "EQUIPAMENTO", "valor": 41500.00 }],
          "SERVICO_TERCEIRO": [],
          "RECURSOS_HUMANOS": [{ "natureza": "PAGAMENTO_BOLSAS", "valor": 12000.00 }]
        }
      }
    ],
    "porProjeto": {
      "3f6855eb-...": { "categorias": [...], "dados": [...] }
    }
  },
  "rubricasPorNatureza": {
    "naturezas": ["EQUIPAMENTO", "INSUMOS_LABORATORIAIS", "PAGAMENTO_BOLSAS"],
    "dados": [
      { "projeto": "CARCINI-BNB", "EQUIPAMENTO": 300000.00, "INSUMOS_LABORATORIAIS": 200000.00, "PAGAMENTO_BOLSAS": 0 }
    ]
  },
  "saldoPorCategoria": {
    "MATERIAL_PERMANENTE": {
      "naturezas": ["EQUIPAMENTO"],
      "dados": [
        { "projetoId": "3f6855eb-...", "projeto": "CARCINI-BNB", "EQUIPAMENTO": 180000.00 }
      ]
    }
  }
}
```

O front também aceita `kpis` "espalhado" direto na raiz do JSON (`saldoGlobal`/`totalExecutado`/`totalOrcado`
fora de `kpis`), mas o formato acima (aninhado) é o preferido.

### 1.1 KPIs (cartões "Saldo global" e "Total executado")

- **`totalOrcado`** = soma de `projeto.valor_orcado` de todos os projetos do recorte.
- **`totalExecutado`** = soma de `rubrica.valor_executado` de todas as rubricas do recorte (rubricas dos
  projetos do recorte).
  > **Definição de "executado" (já adotada no front):** só contam as deduções **ativas e pagas**
  > (`situacao_financeira = PAGO`), que é o que o backend acumula em `rubrica.valor_executado` e
  > `projeto.valor_executado` (via `DeducaoService._debitar_execucao`). Uma dedução `A_PAGAR` não entra. O
  > `gasto_anterior` (gasto de antes do sistema) **não** entra em `valor_executado` nem em nenhum número do
  > Dashboard ou do Painel de Risco; ele só aparece como informação no detalhe da rubrica. Antes disto o front
  > somava `gasto_anterior + valor_executado` e a lista crua de deduções; essa conta foi abandonada.
  >
  > Só `deducoesPorMes` (seção 1.4) ainda soma a lista crua de deduções, porque precisa da quebra por mês e
  > por natureza que os campos agregados não têm. Se o backend implementar `GET /dashboard`, o ideal é seguir
  > a mesma convenção (só `PAGO` e ativas) em todos os blocos, pra não haver duas definições de "executado"
  > dentro da mesma tela.
- **`saldoGlobal`** = `totalOrcado - totalExecutado`.

### 1.2 Orçamento por financiador (rosca)

Agrupa os projetos do recorte por financiador, somando `valor_orcado`:
- Chave do grupo: `financiador.sigla` se existir, senão `financiador.nome`.
- Projeto sem `financiador_id`: cai no grupo `"Sem financiador"`.
- `nome` no JSON é a chave do grupo; `valor` é a soma.

### 1.3 Saldo Restante por Projeto (barras — `execucaoPorProjeto` + `saldoPorCategoria`)

Sem filtro de categoria, o gráfico usa `execucaoPorProjeto` direto (`saldo = orcado - executado`).

- **`execucaoPorProjeto`**: um item por projeto do recorte.
  - `projetoId`: id do projeto.
  - `projeto`: `apelido` do projeto, ou `nome` se não tiver apelido.
  - `orcado`: `projeto.valor_orcado`.
  - `executado`: soma de `rubrica.valor_executado` das rubricas desse projeto (mesma fórmula do
    `totalExecutado` acima, só que por projeto em vez de somado).

Com filtro de categoria (toggle "Todas as categorias" / uma categoria), o gráfico troca pra
`saldoPorCategoria[categoria]`, que empilha o saldo por natureza dentro da barra de cada projeto:

- **`saldoPorCategoria`**: uma chave por categoria **que tem pelo menos uma rubrica no recorte** (não
  precisa incluir categorias sem nenhuma rubrica). Cada valor:
  - `naturezas`: lista das naturezas de despesa que aparecem nas rubricas dessa categoria (ordem livre — o
    front não depende dela pra cor, só pra saber quais chaves ler de `dados`).
  - `dados`: **um item por projeto do recorte, mesmo que o projeto não tenha nenhuma rubrica dessa
    categoria** (nesse caso as chaves de natureza ficam ausentes ou `0`) — isso é importante: se um projeto
    sumir da lista quando não tem rubrica na categoria escolhida, a barra dele some do eixo X em vez de
    aparecer vazia, e o front trata isso como "visualização errada".
    - `projetoId`, `projeto` (mesmo formato de `execucaoPorProjeto`).
    - uma chave por natureza em `naturezas`, com o saldo daquela natureza nesse projeto:
      `Σ rubrica.saldo_disponivel` (que o backend já calcula: `valor_orcado − valor_executado`), somado entre as
      rubricas dessa natureza/projeto/categoria.

### 1.4 Deduções ocorridas por mês (linhas)

Uma linha por **categoria** da rubrica (não por natureza — a natureza só aparece no tooltip ao passar o
mouse). Quebra temporal por **competência** (mês, formato `AAAA-MM`).

- **`categorias`**: lista de categorias com pelo menos uma dedução no recorte, **na ordem fixa**
  `MATERIAL_PERMANENTE, MATERIAL_CONSUMO, SERVICO_TERCEIRO, RECURSOS_HUMANOS, OUTROS` (só as que têm
  movimento — se nenhuma dedução cair em `OUTROS`, por exemplo, ela não entra na lista).
- **`dados`**: um item por competência com movimento, ordenado cronologicamente.
  - `competencia`: `"AAAA-MM"` (da dedução, ou `data_lancamento` cortada em `AAAA-MM` se a dedução não
    tiver `competencia` preenchida).
  - uma chave por categoria em `categorias`, com a soma de `deducao.valor` daquele mês/categoria — **soma
    todas as deduções do recorte, de qualquer `situacao_financeira` e `ativo`** (diferente do resto do
    Dashboard, que só conta `PAGO`; ver a nota na seção 1.1 — este bloco continua precisando da lista crua
    de deduções, então ainda não foi alinhado). A categoria e a natureza vêm da rubrica da dedução (via a
    fatia, ver acima).
  - `porNatureza`: mesma quebra, mas por natureza em vez de categoria — só usada pro tooltip ao passar o
    mouse num ponto da linha. Uma chave por categoria (mesmas de `categorias`), cada uma com uma lista
    `[{ natureza, valor }]` das naturezas que tiveram movimento naquele mês/categoria.
- **`porProjeto`**: um objeto `{ [projetoId]: { categorias, dados } }`, com o **mesmo cálculo acima**, mas
  escopado só às deduções cujas rubricas pertencem àquele projeto. Alimenta o toggle "Visão geral /
  projeto específico" da tela — inclua todo projeto do recorte, mesmo sem nenhuma dedução (categorias e
  dados ficam como listas vazias nesse caso).

### 1.5 Natureza das Rubricas de cada Projeto (barras empilhadas)

Diferente do gráfico anterior: usa o **orçado** das rubricas (`valor_orcado`), não o executado — é "quanto
se planejou gastar em cada natureza", não "quanto já foi gasto".

- **`naturezas`**: lista das naturezas de despesa com pelo menos uma rubrica no recorte (qualquer ordem).
- **`dados`**: um item por projeto do recorte **que tem pelo menos uma rubrica com `natureza_despesa`
  preenchida** (projeto sem nenhuma rubrica categorizada não entra na lista — diferente do gráfico
  anterior, aqui pode sumir).
  - `projeto`: `apelido` ou `nome`.
  - uma chave por natureza em `naturezas`, com a soma de `rubrica.valor_orcado` daquele projeto/natureza.

---

## 2. Painel de Risco (aba Visão Geral do projeto)

Hoje não existe rota nenhuma pra isso: o front busca `GET /limiares?projeto_id=`, `/rubricas`, `/metas`,
`/etapas` e `/produtos` por fora e cruza tudo na mão (`infoDoElemento` em `PainelDeRisco.jsx`). Cada
**limiar** ativo vira uma barra de progresso; vários limiares do mesmo elemento+caráter (ex.: "Atenção" e
"Crítico" do mesmo orçamento) viram linhas na mesma barra. O progresso FINANCEIRO (projeto e rubrica) já
usa `valor_executado` (campo do backend, não mais `/deducoes` somado no front — ver seção 1.1); só o
CRONOGRAMA (datas) e o título de cada barra continuam montados inteiramente no front. Para as consultas, o
painel usa `GET /limiares?projeto_id=`, `GET /projetos/{id}/dados-financeiros` e as listas de metas, etapas e
produtos; as rubricas do projeto vêm de `GET /rubricas?projeto_id=`.

> **Pendente de definição — caráter `PAGAMENTO`:** o enum `CaracterLimiar` ganhou `PAGAMENTO` no commit
> `37e630b`, mas o backend ainda não usa esse caráter em nenhum monitoramento e o painel não tem regra para
> ele (hoje cai na conta de período, como se fosse cronograma). Antes de implementar `elementoProgresso`, é
> preciso decidir o que `PAGAMENTO` mede (por exemplo, dias até o vencimento de uma dedução `A_PAGAR`).

### Opção recomendada: dois campos novos em `LimiarProjetoResponse`

Em vez de uma rota nova, a forma mais simples é o backend devolver, em cada limiar de
`GET /limiares` (e em `GET /limiares/{id}`), dois campos computados a mais:

```jsonc
{
  "id": "...",
  "nome": "Atenção Orçamentária",
  "valor": 75.00,
  "carater": "FINANCEIRO",
  "escopo": "RUBRICA",
  "escopoId": "f1a3b4a8-...",
  "cor": "#D9A441",
  "ativo": true,
  // --- campos novos propostos ---
  "elementoTitulo": "Bolsas de Pesquisa e Extensão Tecnológica",
  "elementoProgresso": 62.40   // 0–100, ou null se não dá pra calcular
}
```

O front continua agrupando os limiares por `(escopo, escopoId, carater)` em barras (é só um
`group by`, não uma conta) e só precisa desenhar `elementoTitulo` como título da barra e
`elementoProgresso` como o preenchimento dela. Zero cálculo matemático sobra no front.

### Opção alternativa: rota dedicada

Se preferirem não misturar isso no schema de `LimiarProjeto`, um
`GET /projetos/{id}/painel-risco` devolvendo as barras já agrupadas funciona igual:

```jsonc
[
  {
    "escopo": "RUBRICA",
    "escopoId": "f1a3b4a8-...",
    "carater": "FINANCEIRO",
    "titulo": "Bolsas de Pesquisa e Extensão Tecnológica",
    "progresso": 62.40,
    "limiares": [
      { "id": "...", "nome": "Atenção Orçamentária", "valor": 75.00, "cor": "#D9A441" }
    ]
  }
]
```

### Fórmula de `elementoTitulo` / `titulo`

| Escopo | Título |
|---|---|
| `PROJETO` (ou `escopoId` nulo) | `"Orçamento do projeto"` se o caráter é `FINANCEIRO`; `"Cronograma do projeto"` nos demais |
| `RUBRICA` | `rubrica.nome` (rubrica removida: `"Rubrica"`) |
| `META` | `meta.titulo` (sem a meta: `"Meta"`) |
| `ETAPA` | `etapa.titulo` (sem a etapa: `"Etapa"`) |
| `PRODUTO` | `produto.titulo` (sem o produto: `"Produto"`) |
| `DEDUCAO` | hoje sempre `"Dedução"` fixo (o front nem busca o valor/NF da dedução pra isso — vale perguntar se é assim mesmo que deveria ficar) |

(Os títulos de meta e etapa **não** levam o número no painel, diferente das telas de Planejamento Físico e dos
alertas, que mostram `"Meta 2 — Título"`. Se o backend devolver o título pronto, vale decidir qual dos dois.)

### Fórmula de `elementoProgresso` / `progresso` (0–100, ou `null` sem dado suficiente)

| Escopo | Caráter | Fórmula |
|---|---|---|
| `PROJETO` | `FINANCEIRO` | `projeto.valor_executado / projeto.valor_orcado × 100`, limitado a [0,100] (o front usa `totalExecutado` de `GET /projetos/{id}/dados-financeiros`). `null` se `valor_orcado` for 0/nulo. |
| `PROJETO` | `CRONOGRAMA` | % de `[projeto.data_inicio, projeto.data_fim]` já decorrido hoje. `null` sem as duas datas ou com `data_fim ≤ data_inicio`. |
| `RUBRICA` | `FINANCEIRO` | `rubrica.valor_executado / rubrica.valor_orcado × 100`, limitado a [0,100]. Só entram as deduções ativas e pagas (o `gasto_anterior` não entra, igual ao projeto). `null` se `valor_orcado` for 0/nulo. |
| `RUBRICA` | `CRONOGRAMA` | % de `[rubrica.data_inicio, rubrica.data_conclusao]` decorrido. |
| `META` | qualquer | sempre `null` (meta não tem prazo próprio no schema atual). |
| `ETAPA` | `CRONOGRAMA` | % de `[etapa.data_inicio_prevista, etapa.data_fim_prevista]` decorrido (sem checar status — mesmo uma etapa já concluída mostra o progresso pelas datas). |
| `ETAPA` | `FINANCEIRO` | sempre `null`. |
| `PRODUTO` | `CRONOGRAMA` | % de `[produto.data_inicio_prevista, produto.data_entrega_prevista]` decorrido. |
| `PRODUTO` | `FINANCEIRO` | sempre `null`. |
| `DEDUCAO` | qualquer | sempre `null`. |

"% decorrido" = `clamp(((hoje − data_inicio) / (data_fim − data_inicio)) × 100, 0, 100)`.

---

## 3. O que já NÃO precisa de rota nova

- **Saldo restante da rubrica** (o card ao lado do campo "Rubrica e etapa" no formulário de Nova Dedução, o
  saldo das telas de consulta e o `saldoPorCategoria` da seção 1.3): já está resolvido pelos campos
  `valor_executado` e `saldo_disponivel` que o backend devolve em `GET /rubricas` desde o commit `85e1adf`.
- **Conciliação do projeto e da rubrica:** `GET /projetos/{id}/dados-financeiros` e
  `GET /rubricas/{id}/dados-financeiros` já devolvem `valor_orcado`, `total_executado`, `saldo` e
  `porcentagem_executada`. O front as usa na Visão Geral, no Painel de Risco e no detalhe da rubrica.
- **Valor orçado:** a renomeação `valor_previsto → valor_orcado` já foi sincronizada em todo o front.

O `PainelDeRisco.jsx` e o restante de `api/dashboard.js` (seções 1 e 2 acima) continuam calculando no front até
essas rotas existirem.
