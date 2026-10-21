# Adaptação do Financeiro — documento unificado

Este arquivo reúne, **sem alterar o texto de nenhum dos dois**, os dois documentos que descrevem a adaptação do
financeiro (conta, etapas financeiras, rubrica por etapa, deduções com itens):

1. **Parte 1 — "Adaptação das Telas do FRIDAy ao Financeiro Real"**: a especificação original (o pedido: modelo de
   dados, telas, exemplos e restrições de integridade).
2. **Parte 2 — "Adaptação do Financeiro — o que mudou no front e o que o backend precisa fazer"**: o relato do que
   foi implementado no front a partir dessa especificação e o plano para levar as mudanças ao backend.

## Por que há informações duplicadas

Os dois textos foram escritos em momentos e com objetivos diferentes, e por isso **repetem** parte do conteúdo
(o modelo de dados, a divisão proporcional com a diferença de centavos na última etapa, a Etapa Única, o
encerramento/reabertura de etapa e o repasse de saldo):

- A Parte 1 é a **fonte do requisito**: descreve o que o financeiro precisa, em linguagem de negócio, e é a
  referência citada nos comentários do código.
- A Parte 2 descreve o **resultado**: como cada requisito virou código no front e como ele deve ser reproduzido no
  backend. Para ser lida sozinha por quem vai implementar o backend, ela precisa retomar as regras, e não apenas
  apontar para a Parte 1.
- Quando houver diferença entre as duas, vale a Parte 2 para o **estado atual do front** (algumas decisões
  evoluíram depois da especificação, como a fatia por etapa nunca ser editada à mão) e a Parte 1 para a
  **intenção original** do financeiro.

Os detalhes de contrato das rotas ficam em `propostas/PROPOSTA_ROTAS_FINANCEIRO.md`.

---

# PARTE 1 — especificação original

# Adaptação das Telas do FRIDAy ao Financeiro Real

## Resumo

As telas atuais já têm a estrutura certa (projeto → rubrica → dedução). O que falta são **duas dimensões novas (conta e etapa)** e uma dedução com **vários itens** (produtos ou beneficiários).

---

## Modelo de dados

- **Conta**: pertence a um financiador (ou ao ITCBio). O projeto tem uma `conta_padrao`, e a rubrica tem `conta` opcional. A conta efetiva é `rubrica.conta ?? projeto.conta`.
- **Etapa** (por projeto): ordem, vigência, valor distribuído pelo financiador e percentual (calculado = valor ÷ total).
- **Rubrica por etapa**: valor-base (rubrica total × % da etapa), mais a sobra recebida da etapa anterior, menos as deduções da etapa. Isso dá o saldo.
- **Dedução**: pertence a uma rubrica-etapa e tem **N itens** (produto ou beneficiário, cada um com seu valor). O valor da dedução é a soma dos itens.

**Arredondamento (centavos):** jogar a diferença na última etapa.

### Exemplo do documento do financeiro

Projeto de R$ 2.000.000,00 em 3 etapas:

| Etapa | Valor | % |
|---|---|---|
| Etapa 1 | R$ 950.000,00 | 47,5% |
| Etapa 2 | R$ 325.000,00 | 16,25% |
| Etapa 3 | R$ 725.000,00 | 36,25% |

Rubrica de Equipamentos (R$ 250.000,00) dividida pelos mesmos percentuais:

| Etapa | Valor |
|---|---|
| Equipamentos (Etapa 1) | R$ 118.750,00 |
| Equipamentos (Etapa 2) | R$ 40.625,00 |
| Equipamentos (Etapa 3) | R$ 90.625,00 |

Se sobrarem R$ 10.000,00 da rubrica na Etapa 1, a rubrica da Etapa 2 passa a R$ 50.625,00. Do mesmo modo, se sobrarem R$ 290.050,00 no orçamento da Etapa 1, o orçamento da Etapa 2 passa a R$ 615.050,00.

---

## Diagrama do banco de dados (ER)

```mermaid
erDiagram
    FINANCIADOR ||--o{ CONTA : possui
    CONTA ||--o{ PROJETO : "conta padrao"
    CONTA ||--o{ RUBRICA : "conta propria (opcional)"
    PROJETO ||--|{ ETAPA_FINANCEIRO : "dividido em"
    PROJETO ||--o{ RUBRICA : contem
    RUBRICA ||--|{ RUBRICA_ETAPA : "distribuida em"
    ETAPA_FINANCEIRO ||--o{ RUBRICA_ETAPA : "recebe"
    RUBRICA_ETAPA ||--o{ DEDUCAO : "e reduzida por"
    DEDUCAO ||--|{ DEDUCAO_ITEM : "tem N"

    FINANCIADOR {
        uuid id PK
        string nome
    }
    CONTA {
        uuid id PK
        uuid financiador_id FK "ITCBio tambem e um financiador"
        string nome
        string banco
        string agencia
        string conta
        string observacao
    }
    PROJETO {
        uuid id PK
        string nome
        decimal orcamento_total
        uuid conta_id FK "obrigatoria"
        date vigencia_inicio
        date vigencia_fim
    }
    ETAPA_FINANCEIRO {
        uuid id PK
        uuid projeto_id FK
        int ordem
        date vigencia_inicio
        date vigencia_fim
        decimal valor_distribuido "definido pelo financiador"
        decimal sobra_repassada "sobra da etapa anterior"
        string status "aberta | encerrada"
        datetime encerrada_em "auditoria do encerramento"
        uuid encerrada_por FK "usuario que encerrou"
    }
    RUBRICA {
        uuid id PK
        uuid projeto_id FK
        uuid conta_id FK "nula = herda do projeto"
        string nome
        string categoria
        string natureza_despesa
        decimal valor_total
        decimal gasto_anterior_sistema
    }
    RUBRICA_ETAPA {
        uuid id PK
        uuid rubrica_id FK
        uuid etapa_financeiro_id FK
        decimal valor_base "valor_total x % da etapa"
        decimal sobra_recebida "da rubrica na etapa anterior"
        boolean ajustado_manualmente "true = nao sobrescrever no recalculo"
    }
    DEDUCAO {
        uuid id PK
        uuid rubrica_etapa_id FK
        string documento "NF ou folha"
        date data_competencia
        string status "ex.: Pago"
        string observacao
        datetime criado_em
    }
    DEDUCAO_ITEM {
        uuid id PK
        uuid deducao_id FK
        string tipo "produto | beneficiario"
        string descricao "produto ou nome do beneficiario"
        decimal valor
    }
```

### Regras e campos derivados

- **Conta efetiva** da rubrica: `rubrica.conta_id ?? projeto.conta_id`.
- **Percentual da etapa** (não armazenado): `etapa.valor_distribuido / projeto.orcamento_total`.
- **Valor da dedução** (não armazenado): `SUM(deducao_item.valor)`.
- **Orçado da rubrica na etapa**: `valor_base + sobra_recebida`.
- **Saldo da rubrica na etapa**: `valor_base + sobra_recebida - SUM(deduções da etapa)`. Pode ficar negativo.
- **Saldo a alocar da etapa**: `valor_distribuido + sobra_repassada - SUM(valor_base das rubricas na etapa)`.
- **Etapa da dedução**: inferida pela `data_competencia` dentro da vigência da etapa, e gravada via `rubrica_etapa_id`.

### Restrições de integridade

- `SUM(etapa.valor_distribuido)` por projeto = `projeto.orcamento_total`.
- `SUM(rubrica_etapa.valor_base)` por rubrica = `rubrica.valor_total` (diferença de centavos vai para a última etapa).
- `UNIQUE (rubrica_id, etapa_id)` em `RUBRICA_ETAPA`.
- `UNIQUE (projeto_id, ordem)` em `ETAPA`, e vigências de etapas do mesmo projeto sem sobreposição.
- Deduções que deixam o saldo negativo são permitidas (apenas aviso na interface).

### Migração dos projetos existentes

Criar uma etapa única (100%) por projeto, uma `RUBRICA_ETAPA` por rubrica com `valor_base = valor_total`, e ligar cada dedução existente à `RUBRICA_ETAPA` correspondente. Cada dedução antiga vira uma dedução com um único item. A conta do projeto precisa ser definida na migração (pode partir do financiador já cadastrado).

---

## Rubrica geral × rubrica por etapa

O sistema trabalha com dois níveis:

- **Rubrica geral** (`RUBRICA`): cadastrada uma única vez, com o valor total para o projeto inteiro (ex.: Equipamentos, R$ 250.000,00). É a única que o usuário cria e edita.
- **Rubrica por etapa** (`RUBRICA_ETAPA`): fatia calculada automaticamente, `valor_total × % da etapa`. É nela que as deduções são lançadas e onde o saldo é calculado.

Regra central: **o usuário edita a geral, e o sistema recalcula as fatias.**

### Criação da rubrica

1. O usuário informa nome, categoria, natureza da despesa, valor total e (opcionalmente) conta.
2. O formulário mostra um **preview da divisão por etapa** antes de salvar (ex.: 118.750 / 40.625 / 90.625).
3. Ao salvar, o sistema cria uma `RUBRICA_ETAPA` para cada etapa do projeto.
4. A diferença de centavos fica na última etapa, para a soma sempre fechar com o total.

| Etapa | % | Rubrica na etapa |
|---|---|---|
| Etapa 1 | 47,5% | R$ 118.750,00 |
| Etapa 2 | 16,25% | R$ 40.625,00 |
| Etapa 3 | 36,25% | R$ 90.625,00 |

### Casos de borda

1. **Editar o valor total depois.** O sistema recalcula a divisão. Se o novo valor deixar uma etapa abaixo do que já foi gasto nela, o saldo fica negativo: mostrar aviso antes de confirmar, sem bloquear.
2. **Criar a rubrica antes de definir as etapas.** O sistema cria a "Etapa única" de 100% e redistribui quando as etapas reais forem cadastradas.
3. **Alterar os percentuais das etapas depois.** Todas as rubricas do projeto precisam ser redistribuídas. Permitir só enquanto nenhuma etapa estiver encerrada, ou pedir confirmação explícita.
4. **Fatias ajustadas manualmente.** O recalculo não sobrescreve fatias com `ajustado_manualmente = true` sem avisar o usuário.

### Ajuste manual por etapa

Se o financiador aprovar uma divisão diferente da proporcional (decisão em aberto nº 3), o modal da rubrica geral ganha uma tabela com o valor de cada etapa, **editável**:

- Vem preenchida com o cálculo proporcional; o usuário só mexe quando precisa.
- O sistema valida na tela que a soma das etapas é igual ao total da rubrica.
- A fatia alterada é marcada como "ajustada manualmente" (`ajustado_manualmente = true`).

### Deduções

Deduções se ligam sempre à **fatia** (`RUBRICA_ETAPA`), nunca à rubrica geral. O usuário escolhe a rubrica e a etapa é inferida pela data de competência.

### Validação do "Saldo a alocar"

O saldo a alocar é **por etapa**: cada rubrica nova consome uma fatia do orçamento de cada etapa, e o sistema avisa se a soma das rubricas ultrapassar o que o financiador liberou para aquela etapa.

---

## Repasse de sobras entre etapas

Proposta: repasse **explícito, rubrica por rubrica**, por uma ação de "Encerrar etapa". Enquanto a etapa está aberta, a sobra aparece só como projeção.

### Regras

1. **Repasse na rubrica, não só no projeto.** A sobra de cada `RUBRICA_ETAPA` vai para a fatia da **mesma rubrica** na etapa seguinte (`sobra_recebida`). A sobra do projeto na etapa é a soma das sobras das rubricas, então o orçamento da etapa seguinte se ajusta sem um segundo cálculo.
   - Exemplo do financeiro: sobra de R$ 10.000,00 em Equipamentos na etapa 1 → Equipamentos da etapa 2 passa de R$ 40.625,00 para R$ 50.625,00.
   - Sobra de R$ 290.050,00 no orçamento da etapa 1 → etapa 2 passa de R$ 325.000,00 para R$ 615.050,00.
2. **Projeção enquanto a etapa está aberta.** A etapa seguinte mostra "sobra prevista" (valor-base + saldo atual da etapa anterior), com selo "projeção". O valor muda a cada dedução lançada, mas não é gravado.
3. **"Encerrar etapa" grava o repasse.** A ação:
   - confirma o saldo de cada rubrica;
   - grava `sobra_recebida` nas fatias da etapa seguinte;
   - grava `sobra_repassada` na etapa e muda o `status` para `encerrada`;
   - registra `encerrada_em` e `encerrada_por`.
   Antes de confirmar, a tela mostra um resumo: sobra por rubrica, total repassado e rubricas negativas.
4. **Encerramento em ordem.** A etapa N só encerra se a N−1 já estiver encerrada, para não repassar valores calculados em cima de projeção.

### Pontos a confirmar com o financeiro

| Ponto | Sugestão | Alternativa |
|---|---|---|
| **Saldo negativo** | Repassar também o negativo, reduzindo a etapa seguinte (o dinheiro já foi gasto e alguém precisa absorver). **A confirmar com o financeiro.** | Alguns financiadores exigem cobrir o estouro com outra rubrica ou contrapartida; nesse caso o negativo não é repassado e vira pendência. |
| **Dedução em etapa já encerrada** | Permitir o lançamento com aviso e **recalcular a sobra repassada** na etapa seguinte, registrando na auditoria (guardar o valor original repassado para mostrar a diferença). | Exigir "Reabrir etapa" antes: mais controle, mais atrito. Preferir esta se o financiador audita fechamentos. |

### Casos especiais

- **Última etapa:** não há para onde repassar. A sobra fica como saldo final do projeto, e o encerramento só marca a etapa como concluída.
- **Reabrir etapa:** só se a etapa seguinte ainda não tiver deduções, ou se também for reaberta. Reabrir a etapa 1 desfaz o repasse para a 2.

---

## Telas

### 1. Criação/edição de projeto
- Campo **Conta** obrigatório.
- Seção **Etapas**: adicionar etapas com vigência e valor. O percentual é calculado na hora, com validação de que a soma bate com o orçamento total (ex.: 950k + 325k + 725k = 2M).

### 2. Aba Orçamento (a mudança mais visível)
Seletor no topo: `Total | Etapa 1 | Etapa 2 | Etapa 3`. Ele separa os dois níveis de rubrica.

**Visão "Total" (rubricas gerais)**
- Cada card mostra o valor total do projeto, o gasto somando todas as etapas e o saldo geral.
- É o único lugar onde o usuário **cria uma rubrica, altera o valor total ou muda a conta**.
- Ao salvar, o sistema mostra o preview da nova divisão por etapa e recalcula as fatias.

**Visão "Etapa N" (rubricas por etapa)**
- Cada card mostra, para a etapa selecionada: valor-base, sobra recebida, gasto, saldo e uma barra de progresso. Saldo negativo em vermelho.
- Os valores são **somente leitura**, com o link "Editar rubrica geral", que leva à visão Total.
- É aqui que as deduções são lançadas; a lista do card mostra só as da etapa selecionada.

**Em ambas as visões**
- A faixa "Saldo a alocar" é **por etapa**, mostrando: distribuído pelo financiador + sobra recebida, alocado nas rubricas e saldo a alocar. Na visão Total, mostra o consolidado.
- Chip pequeno de **conta** no card, no mínimo quando for diferente da conta do projeto.

### 3. Modal da rubrica
- Trocar "Valor orçado" por **Valor total da rubrica** (editável apenas na rubrica geral).
- Tabela por etapa: previsto, sobra recebida, deduzido, saldo. Ao abrir pela visão de uma etapa, o modal já abre posicionado nela.
- Quando o ajuste manual por etapa estiver habilitado, a coluna "previsto" é **editável**, com validação de que a soma bate com o total e marcação das fatias "ajustadas manualmente".
- Campo **Conta**, exibido como "herdada do projeto" e editável.
- Na criação/edição, preview da divisão automática por etapa (ex.: 118.750 / 40.625 / 90.625).

### 4. Formulário de dedução
- Lista de itens com botão "+ adicionar item" (produto ou beneficiário, valor). O total é calculado.
- A etapa é inferida pela data/competência, e a conta vem da rubrica (somente leitura).
- Se o valor passar do saldo, não bloquear: mostrar aviso como "isso deixará a rubrica em −R$ X" e pedir confirmação.

### 5. Consulta de Deduções
- Novos filtros: **Conta**, **Etapa** e **Rubrica**.
- No card, indicar quando há vários itens ("3 beneficiários"), com expansão.
- Mostrar conta e etapa no card.

### 6. Telas novas
- **Contas** (item no menu, ao lado de Financiadores): lista as contas, os projetos que compartilham cada uma e o extrato de deduções. Com contas compartilhadas, é o lugar natural para conciliar o dinheiro.
- Visão de **Etapas** na Visão Geral do projeto, com linha do tempo: distribuído, sobra repassada e saldo de cada etapa.

---

## Decisões em aberto

1. ⚠️ **Saldo negativo é repassado?** Sugestão: sim, reduzindo a etapa seguinte. **A confirmar com o financeiro**, pois alguns financiadores exigem cobrir o estouro de outra forma.
   - Pendente também: lançar dedução em etapa encerrada (permitir com recálculo e auditoria, ou exigir reabrir a etapa).
2. **A divisão da rubrica por etapa pode ser editada manualmente**, ou é sempre pelos percentuais do financiador?
3. **"Gasto anterior ao sistema" e "Vigência"** da rubrica: com etapas, passam a pertencer a qual nível?

---

## Próximo passo sugerido

Desenhar um mockup da aba Orçamento com o seletor de etapas e os cards novos, para validar o layout antes de mexer no código.

---

# PARTE 2 — o que mudou e plano para o backend

# Adaptação do Financeiro — o que mudou no front e o que o backend precisa fazer

Este documento resume **tudo o que foi alterado** a partir do prompt "Adaptação do Financeiro" (conta, etapas
financeiras, rubrica por etapa, deduções com itens, encerramento/reabertura de etapa, Consulta Financeira) e
descreve, na parte 3, **como levar essas mudanças ao backend** (modelagem, funções, routers e ordem de trabalho).

- Todo o comportamento descrito já funciona no front, contra o **backend falso** (`src/api/mock/`). Nenhuma rota
  nova existe ainda no backend real (repositório irmão, somente leitura para o front).
- Detalhe fino das rotas (corpo, erros, regras): `docs/propostas/PROPOSTA_ROTAS_FINANCEIRO.md`. Este documento é a visão
  completa e o plano de implementação; a proposta é a referência de contrato.
- Cálculos do Dashboard e do Painel de Risco: `docs/propostas/PROPOSTA_ROTAS_GRAFICOS.md`.
- Nomes na API em `snake_case`; o `src/api/client.js` converte de/para `camelCase` no front.

---

## 1. Visão geral do novo modelo

```
Financiador (ITCBio também é um) ──< Conta
                                      │ conta padrão
Projeto ──────────────────────────────┘          Projeto ──< EtapaFinanceiro (1..n, em ordem)
   │                                                              │
   └──< Rubrica (valor TOTAL; conta opcional) ──< RubricaEtapa >──┘   (a "fatia": rubrica numa etapa)
                                                       │
                                                       └──< Deducao ──< DeducaoItem (produto | beneficiario)
```

Antes: a dedução apontava direto para a **rubrica** e a rubrica tinha um único valor. Agora:

1. A **rubrica geral** guarda o valor **total** (`valor_orcado`) e a pessoa só edita esse valor.
2. O projeto tem **etapas financeiras** (ex.: 3 repasses do financiador, cada uma com vigência e valor distribuído).
3. O sistema **divide automaticamente** o valor total da rubrica entre as etapas, criando uma **fatia**
   (`RubricaEtapa`) por rubrica × etapa. A fatia **nunca é editada à mão**; só o sistema a recalcula.
4. A **dedução** é lançada numa **fatia** (rubrica + etapa) e tem **itens** (produtos ou beneficiários) cuja soma
   é o valor da dedução.
5. Ao **encerrar** uma etapa, o saldo dela pode ser **repassado** para a etapa seguinte (`sobra_recebida`);
   **reabrir** desfaz o repasse.
6. Toda **conta** pertence a um financiador; o projeto tem uma conta padrão e a rubrica pode usar outra.

Não confundir **EtapaFinanceiro** (nova, dinheiro) com **Etapa** (já existente, cronograma físico ligado às metas).

### Regras de negócio

| Regra | Descrição |
|---|---|
| Divisão | `valor_base` da fatia = `valor_total × valor_distribuido da etapa ÷ soma dos valor_distribuido`, em centavos; a diferença de arredondamento cai na **última** etapa (soma sempre fecha). Função `dividirPorEtapas` (`src/data/financeiro.js`). |
| Etapa Única | Projeto sem etapas cadastradas tem uma etapa automática (100%, vigência do projeto) que acompanha o `valor_orcado`. Ao cadastrar etapas reais, ela vira a Etapa 1 (mesmo registro) e todas as rubricas são redistribuídas. |
| Soma das etapas | A soma de `valor_distribuido` das etapas é igual a `projeto.valor_orcado` (o front valida antes de gravar). |
| Orçado/deduzido/saldo da fatia | `orcado = valor_base + sobra_recebida`; `deduzido = soma das deduções ativas da fatia`; `saldo = orcado − deduzido`. O saldo **pode ficar negativo**. |
| Dedução negativa | Lançar uma dedução que deixa a fatia no negativo é **permitido**; o front só avisa antes de gravar. |
| Situação da etapa | `encerrada` (encerrada à mão **ou** vigência vencida), `atual` (hoje está na vigência) ou `aberta` (ainda não começou). Etapa vencida e não encerrada mostra o aviso "encerre para registrar o saldo final". O backend guarda só o `status` manual (`aberta`/`encerrada`); a leitura por data é do front (`situacaoDaEtapa`/`statusDaEtapa`). |
| Encerrar | Só a **primeira** etapa ainda aberta (em ordem). Registra saldo final e, se pedido, repassa o saldo à próxima etapa: "igualmente entre as rubricas" ou distribuição manual (a soma tem que bater com o saldo). Na última etapa não há repasse: o saldo vira saldo final do projeto. |
| Reabrir | Desfaz o repasse. Só se a etapa seguinte não tiver deduções, ou se também for reaberta (opção "em cascata"). |

---

## 2. O que mudou no front, por área

### 2.1 Modelo de dados e backend falso (`src/api/mock/`)
- `handler.js`: novas tabelas `contas`, `etapasFinanceiro`, `rubricasEtapa`; `projetos.contaId`, `rubricas.contaId`
  (opcional), `deducoes.rubricaEtapaId` + `itens`. Rotas `POST /etapas-financeiro/{id}/encerrar` e `/reabrir`
  (únicas fora do CRUD genérico), com as regras 400/409 descritas na parte 3. Leitura da fatia traz `orcado`,
  `deduzido`, `saldo`; a rubrica traz `gastoTodasEtapas`/`saldoGeral`.
- `fixtures.js` (testes) e `fixturesDemo.js` (**base de demonstração**, `VITE_MOCK_DADOS=demo`, usada por
  `npm run dev:mock`): 9 projetos, 37 rubricas, ~226 deduções com itens, 46 limiares, 14 notificações, com todos os
  cenários (etapa encerrada com repasse, saldo negativo, etapa vencida não encerrada, Etapa Única, projeto
  finalizado). `fixturesDemo.test.js` confere integridade (somas fecham).

### 2.2 Cálculos compartilhados (`src/data/financeiro.js`)
`dividirPorEtapas`, `saldoDaRubricaEtapa`, `statusDaEtapa`, `situacaoDaEtapa`, `distribuirIgualmente` (centavos,
resto na última), `etapaAtual` (sugere a etapa ao lançar dedução), `montarFatias`. São a **especificação
executável** das contas que o backend precisa repetir.

### 2.3 Serviços, hooks e formulários
- `servicos.js`: `contas`, `etapasFinanceiro` (com `encerrar`/`reabrir`), `rubricasEtapa`. Hooks
  `useContas`, `useEtapasFinanceiro`, `useRubricasEtapa`.
- `formSpecs.js`: novo formulário **Conta**; **Projeto** ganha `contaId` e a lista de etapas financeiras
  (`etapasFinanceiroProjeto`); **Rubrica** ganha `contaId` (já preenchida com a do projeto) e o preview da divisão
  por etapa (`DivisaoPorEtapa`, em `components/PreviasDoFormulario.jsx`, abaixo do campo de valor); **Dedução** passa a escolher **"Rubrica — Etapa N"**
  (fatia), mostra o **saldo da fatia** ao lado, aceita **itens** (`itensDeducao`) e avisa se o saldo ficar negativo.
- `PaginaFormulario.jsx`: ao salvar projeto, `sincronizarEtapasFinanceiro` cria/atualiza/apaga etapas e
  `redistribuirRubricasDoProjeto` recalcula todas as fatias; ao salvar rubrica, recalcula as fatias dela. Hoje
  o front faz isso com várias chamadas (`PUT/POST /rubricas-etapa`); o backend deve fazer no servidor (3.4).
- Fatias **não têm tela de edição**: a proteção `ajustado_manualmente` deixou de ser usada pelo front.

### 2.4 Telas
| Tela / arquivo | Mudança |
|---|---|
| **Contas** (`pages/Contas.jsx`, rota, Sidebar, "Nova conta" em `NovoElemento`) | Lista, busca, criar/editar/inativar e exportar contas por financiador. |
| **Projeto › Orçamento** (`projeto/ExecucaoFinanceira.jsx`) | Faixa de abas **Total / Etapa 1…n**, cada etapa com situação (encerrada/atual/aberta). Aba da etapa: KPIs (distribuído, deduzido, saldo), aviso de vigência vencida, **projeção do repasse** da etapa aberta e um cartão por rubrica (só leitura, com o link "Editar rubrica geral"). |
| **Encerrar etapa** (`projeto/ModalEncerrarEtapa.jsx`) | Mostra saldo, escolhe repassar ou não, distribuição igual ou manual por rubrica (soma tem que bater). Reabrir pergunta se reabre em cascata. |
| **Projeto › Visão Geral** (`projeto/VisaoGeral.jsx`) | Linha **Conta** e seção **Etapas Financeiras** (abaixo da descrição): situação, vigência, barra de consumo, orçado e saldo por etapa. |
| **Consulta Financeira** (`ConsultaFinanceira.jsx`, `ConsultaDeducoes.jsx`, `ConsultaRubricas.jsx`) | Entrada `/consulta-financeira` que leva a **deduções** ou **rubricas**; filtros por conta, etapa e rubrica (feitos no front). `/deducoes` redireciona. |
| **Dashboard** (`api/dashboard.js`) | A dedução chega à rubrica por `rubricaEtapaId` → fatia → rubrica. Gráfico "Saldo Restante" com largura fixa e rótulos inclinados com muitos projetos. |

---

## 3. Como levar as mudanças ao Backend

> Base lida: clone do backend em `ca747c3` (FastAPI + SQLAlchemy + Pydantic v2; camadas
> `models` → `repositories` → `services` → `routers`). Siga o mesmo padrão em tudo.

### 3.1 Modelagem de dados (novas tabelas e colunas)

**Tabelas novas**

```
contas
  id UUID PK
  financiador_id UUID FK financiadores.id  NOT NULL, index
  nome VARCHAR(200) NOT NULL
  banco VARCHAR(100) NULL
  agencia VARCHAR(20) NULL
  conta VARCHAR(30) NULL                   -- número da conta corrente, com dígito
  observacao VARCHAR(255) NULL
  ativo BOOL NOT NULL default true
  criado_em, atualizado_em
  UNIQUE (financiador_id, nome)

etapas_financeiro
  id UUID PK
  projeto_id UUID FK projetos.id ON DELETE CASCADE, index
  numero INT NOT NULL                       -- ordem, a partir de 1
  data_inicio DATE NULL, data_fim DATE NULL
  valor_distribuido NUMERIC(14,2) NOT NULL default 0
  status ENUM('aberta','encerrada') NOT NULL default 'aberta'
  sobra_repassada NUMERIC(14,2) NOT NULL default 0
  saldo_final NUMERIC(14,2) NULL            -- preenchido ao encerrar
  encerrada_em TIMESTAMP NULL
  encerrada_por UUID FK usuarios.id NULL
  criado_em, atualizado_em
  UNIQUE (projeto_id, numero)

etapa_financeiro_repasses                   -- guarda o repasse para poder desfazê-lo
  id UUID PK
  etapa_financeiro_id UUID FK etapas_financeiro.id ON DELETE CASCADE
  rubrica_id UUID FK rubricas.id
  valor NUMERIC(14,2) NOT NULL              -- pode ser negativo
  UNIQUE (etapa_financeiro_id, rubrica_id)

rubricas_etapa                              -- a "fatia"
  id UUID PK
  rubrica_id UUID FK rubricas.id ON DELETE CASCADE, index
  etapa_financeiro_id UUID FK etapas_financeiro.id ON DELETE CASCADE, index
  valor_base NUMERIC(14,2) NOT NULL default 0
  sobra_recebida NUMERIC(14,2) NOT NULL default 0   -- repasse da etapa anterior (pode ser negativo)
  ajustado_manualmente BOOL NOT NULL default false  -- o front não usa mais; pode ser mantido por compatibilidade
  UNIQUE (rubrica_id, etapa_financeiro_id)

deducao_itens
  id UUID PK
  deducao_id UUID FK deducoes_mensais.id ON DELETE CASCADE, index
  tipo ENUM('produto','beneficiario') NOT NULL
  descricao VARCHAR(300) NOT NULL
  valor NUMERIC(14,2) NOT NULL
```

**Colunas novas / alteradas**

| Tabela | Mudança |
|---|---|
| `projetos` | `+ conta_id UUID FK contas.id` (conta padrão; obrigatória no formulário, nulável no banco para dados antigos). |
| `rubricas` | `+ conta_id UUID FK contas.id NULL` (nulo = herda a do projeto). `valor_orcado` passa a significar o valor **total** da rubrica geral (o front usa `valor_orcado`; o clone lido ainda tem `valor_previsto` — alinhar o nome). |
| `deducoes_mensais` | `+ rubrica_etapa_id UUID FK rubricas_etapa.id` e `rubrica_id` deixa de ser a referência principal (manter por compatibilidade e derivar da fatia). `valor` = soma dos itens (validado). |

**Migração (Alembic), nesta ordem:**
1. Criar `contas`; criar uma conta "Padrão" por financiador existente e apontar `projetos.conta_id` para ela.
2. Criar `etapas_financeiro` e, para **cada projeto existente**, uma **Etapa Única** (`numero=1`, 100% do
   `valor_orcado`, vigência `data_inicio`–`data_fim` do projeto).
3. Criar `rubricas_etapa`: uma fatia por rubrica na Etapa Única com `valor_base = rubricas.valor_orcado`.
4. Adicionar `deducoes_mensais.rubrica_etapa_id` e preencher com a fatia da rubrica antiga; então torná-lo
   `NOT NULL`.
5. Criar `deducao_itens`; opcionalmente, converter cada dedução antiga em 1 item (`tipo='produto'`,
   `descricao` = observação/justificativa, `valor` = valor).
6. Criar `etapa_financeiro_repasses`.

### 3.2 Schemas (Pydantic v2)
`conta_schema.py`, `etapa_financeiro_schema.py`, `rubrica_etapa_schema.py`; ajustar `projeto_schema.py`
(`conta_id`), `rubrica_schema.py` (`conta_id`) e `deducao_schema.py` (`rubrica_etapa_id`, `itens: list[DeducaoItem]`).
Respostas da fatia incluem os derivados `orcado`, `deduzido`, `saldo`; a etapa inclui `repasse: [{rubrica_id, valor}]`.
Validações: itens com `valor ≥ 0` e `descricao` não vazia; soma dos itens = `valor` da dedução (**422** por campo,
como no resto da API); `valor_distribuido ≥ 0`; `numero ≥ 1`.

### 3.3 Routers e endpoints

| Router (novo/alterado) | Endpoints |
|---|---|
| `contas_router.py` (novo) | `GET/POST /contas`, `GET/PUT/DELETE /contas/{id}` (excluir **inativa**), `GET /contas/exportar?formato=xlsx`. Filtros `financiador_id`, `skip`/`limit`. **409** ao inativar conta usada por projeto ativo. |
| `etapas_financeiro_router.py` (novo) | `GET /etapas-financeiro?projeto_id=`, `POST`, `GET/PUT/DELETE /etapas-financeiro/{id}`; `POST /etapas-financeiro/{id}/encerrar`; `POST /etapas-financeiro/{id}/reabrir`. |
| `rubricas_etapa_router.py` (novo) | `GET/POST /rubricas-etapa`, `GET/PUT/DELETE /rubricas-etapa/{id}` (filtros `rubrica_id`, `etapa_financeiro_id`). Uso interno e para a consulta; o front não edita fatias. |
| `projetos_router.py` | `conta_id` no corpo/resposta; **novo** `POST /projetos/{id}/redistribuir-rubricas`. O `GET /projetos/{id}` pode trazer a conta e as etapas financeiras. |
| `rubricas_router.py` | `conta_id`; ao criar/editar o valor total, **redistribuir as fatias no servidor**. |
| `deducoes_router.py` | `rubrica_etapa_id` e `itens` em `POST/PUT`; filtros `conta_id`, `etapa_financeiro_id`, `rubrica_etapa_id` em `GET /deducoes`. |

Rotas de **encerrar** e **reabrir** (contrato completo em `propostas/PROPOSTA_ROTAS_FINANCEIRO.md`):

- `POST /etapas-financeiro/{id}/encerrar` — corpo `{ repassar: bool, distribuicao: [{rubrica_id, valor}] }`.
  **400** se já encerrada ou se a soma de `distribuicao` ≠ saldo da etapa. Registra `status`, `sobra_repassada`,
  `saldo_final`, `encerrada_em/por`, grava o repasse em `etapa_financeiro_repasses` e soma cada valor em
  `sobra_recebida` da fatia da mesma rubrica na etapa seguinte. Última etapa: só grava `saldo_final`.
- `POST /etapas-financeiro/{id}/reabrir` — corpo `{ cascata: bool }`. Desfaz o repasse (subtrai de
  `sobra_recebida` da etapa seguinte o que esta somou) e volta a `aberta`. **400** se a seguinte tem deduções,
  ou se está encerrada e `cascata=false`; com `cascata=true` reabre as seguintes, da última para a primeira.
- `DELETE /etapas-financeiro/{id}` → **409** se a etapa tem deduções; apaga as fatias dela.

### 3.4 Services e funções a criar

`ContaService` (CRUD, inativar com trava), `EtapaFinanceiroService`, `RubricaEtapaService` e ajustes em
`RubricaService`, `DeducaoService`, `ProjetoService`. Funções-chave (todas espelham `src/data/financeiro.js`):

| Função | Responsabilidade |
|---|---|
| `dividir_por_etapas(valor_total, etapas) -> list[Decimal]` | Divisão proporcional em centavos com `Decimal`; resto na última etapa. **Usar `Decimal`/`quantize(0.01)`, nunca `float`.** |
| `garantir_etapa_unica(projeto)` | Cria a Etapa Única se o projeto não tem etapas; mantém 100% do `valor_orcado` e a vigência do projeto. |
| `sincronizar_etapas(projeto, etapas)` | Cria/atualiza/apaga etapas (a Etapa Única vira Etapa 1) e valida soma = `valor_orcado`, `UNIQUE (projeto, numero)`. |
| `redistribuir_rubricas(projeto_id)` | Recalcula `valor_base` de **todas** as fatias do projeto e cria as que faltam, numa transação (alimenta `POST /projetos/{id}/redistribuir-rubricas`). Chamada também ao salvar rubrica/etapas. |
| `calcular_derivados(fatia)` | `orcado`, `deduzido` (soma das deduções **ativas** da fatia), `saldo`. |
| `saldo_da_etapa(etapa)` | Soma dos `saldo` das fatias da etapa (pode ser negativo). |
| `encerrar_etapa(id, repassar, distribuicao, usuario)` | Regras do endpoint acima; exige ser a primeira etapa aberta (em ordem); distribuição igual calcula com `distribuir_igualmente(total, n)` (centavos, resto na última). |
| `reabrir_etapa(id, cascata)` | Desfaz repasse usando `etapa_financeiro_repasses`; valida cascata. |
| `validar_itens(valor, itens)` | Soma dos itens = valor da dedução (**422**). |
| `situacao_da_etapa(etapa, hoje)` | Opcional no servidor: `encerrada`/`atual`/`aberta` calculada por data, para relatórios. |

**Mudanças em regras existentes (atenção):**
1. **RN-013 (saldo)**: o `DeducaoService` hoje devolve **400** quando a dedução excede o saldo da rubrica. No novo
   modelo isso **não bloqueia**: a fatia pode ficar negativa e o front apenas avisa. Remover a trava (ou
   transformá-la em aviso na resposta) e calcular o saldo pela **fatia**, não pela rubrica inteira.
2. **Executado × deduzido**: o front mostra dois números. `valor_executado`/`saldo_disponivel` da rubrica
   continuam contando só deduções **ativas e PAGO** (usados por Dashboard e Painel de Risco). `deduzido` da fatia
   e `gasto_todas_etapas`/`saldo_geral` da rubrica contam **toda dedução ativa**, paga ou não. Manter os dois.
3. **Monitoramento/limiares** (`MonitoramentoService`): hoje deriva consumo da rubrica; passar a somar as deduções
   pelas fatias da rubrica (`rubrica_etapa → deducao`).
4. **Excluir/inativar rubrica**: apagar/inativar as fatias; **409** se alguma fatia tem deduções.
5. **Cálculos do Dashboard/Painel**: `GET /dashboard` (proposto em `propostas/PROPOSTA_ROTAS_GRAFICOS.md`) deve resolver
   dedução → fatia → rubrica → projeto.
6. **Logs/auditoria**: registrar criação/edição/exclusão de conta, etapa e fatia, e `encerrar`/`reabrir`.

> **Atualização (Backend `e6e7eab`).** O backend passou a expor `valor_orcado`/`valor_executado` na rubrica e no
> projeto (com `saldo_disponivel` calculado = orçado − executado; o `gasto_anterior` deixou de entrar na conta) e
> trocou `GET /rubricas/{id}/saldo` por `GET /rubricas/{id}/dados-financeiros` (e criou o equivalente em
> `/projetos/{id}`), com `{ valor_orcado, total_executado, saldo, porcentagem_executada }`. O front já segue essa
> conta (`saldo_disponivel` nas listas e `api/dashboard.js`). Continua valendo a diferença desta seção: o `DeducaoService`
> atual **bloqueia** (400) a dedução que passa de `orçado − executado` da rubrica inteira; ficou **decidido** que a
> fatia pode ficar negativa, então essa trava sai (ver o to-do na seção 3.9).

### 3.5 Erros e códigos (padrão da API)
`422` validação por campo · `400` duplicado ou regra de negócio (soma da distribuição, etapa já encerrada,
reabrir sem cascata) · `409` trava (etapa/rubrica/conta em uso) · `404` inexistente.

### 3.6 Seed e testes no backend
- Seed: contas por financiador, projetos com conta, etapas (incluindo Etapa Única), fatias, deduções com itens.
  O arquivo `seed_financeiro_mock.json` do prompt original e `src/api/mock/fixturesDemo.js` servem de referência.
- Testes (pytest): divisão com resto (ex.: 1.000.000 em 3 etapas), soma das fatias = total; Etapa Única →
  Etapa 1; encerrar com repasse igual e manual (soma ≠ saldo → 400); encerrar fora de ordem; reabrir com e sem
  cascata; excluir etapa com deduções (409); dedução que negativa a fatia (permitida); soma dos itens ≠ valor (422);
  migração de dados antigos para a Etapa Única.

### 3.7 Ordem sugerida de implementação
1. Modelos + migração (3.1) e `ContaService`/router de contas.
2. `EtapaFinanceiro` (CRUD) + `garantir_etapa_unica` + `RubricaEtapa` + `dividir_por_etapas`/`redistribuir_rubricas`.
3. `rubrica_etapa_id` e `itens` em deduções; remover a trava RN-013; filtros da consulta.
4. `encerrar`/`reabrir` com `etapa_financeiro_repasses`.
5. Ajustar monitoramento/limiares, dashboard e exportações.
6. No front: apontar para o backend (`VITE_USE_MOCKS=false`) e rodar o roteiro de aceite; enxugar o que o front
   faz hoje com várias chamadas (redistribuição) para a chamada única do servidor.

### 3.8 Checklist de conformidade
Rodar `npm run validar-backend` (compara formulários com os schemas do backend) e `npm run contrato` (regenera
`docs/CONTRATO_API.md`) depois de cada etapa. Divergências esperadas hoje: campos novos (`conta_id`,
`rubrica_etapa_id`, `itens`) ainda ausentes nos schemas do backend.

### 3.9 To-do do Backend (comparado ao Backend `9b783fa`)

**Decisão tomada:** a fatia (`rubricas_etapa`) **pode ficar negativa**. Lançar uma dedução que passa do saldo da
fatia não é recusado pelo backend; o front apenas avisa antes de gravar. **O Backend já faz isso**: o
`DeducaoService._obter_saldo_rubrica` agora é "puramente informativo, sem bloqueio".

**Já feito no Backend**
- [x] `valor_orcado` e `valor_executado` na rubrica e no projeto, com `saldo_disponivel` calculado (orçado − executado).
- [x] Débito/estorno do executado ao lançar, editar ou excluir deduções PAGO e ativas.
- [x] `GET /rubricas/{id}/dados-financeiros` e `GET /projetos/{id}/dados-financeiros` (`FinanceiroService`).
- [x] **Saldo negativo permitido** (sem o 400 de "excede o saldo disponível").
- [x] Tabela e router de **contas** (`/contas`: CRUD, inativar vai para a lixeira) e `conta_id` em projetos e rubricas.
- [x] Tabelas `etapas_financeiro`, `rubricas_etapa` e `repasses_sobras_etapa` (o repasse fica numa tabela relacional,
      campo `repasses_enviados` na resposta da etapa) e `deducao_itens` (`tipo` produto|beneficiario, `descricao`, `valor`).
- [x] `/etapas-financeiro`: CRUD (`DELETE` dá 409 com deduções), `POST .../encerrar`, `POST .../reabrir`,
      `GET /etapas-financeiro/garantir-etapa-unica?projeto_id=` e filtro `?projeto_id=`.
- [x] `/rubricas-etapa`: `GET` (filtros `rubrica_id` e `etapa_financeiro_id`), `GET /{id}`, `POST` e `PUT` com os derivados
      `orcado`, `deduzido` e `saldo`.
- [x] Dedução ligada à fatia (`rubrica_etapa_id`), com `itens` (valor = soma dos itens quando omitido) e filtro
      `rubrica_etapa_id` em `GET /deducoes`.
- [x] `RubricaEtapaService.dividir_por_etapas` (proporcional, centavos na última etapa, divisão igual se as etapas
      não têm valor).

**Feito, mas com diferença do que o front espera** (decidir de que lado ajustar)
- [ ] **`encerrar` não valida a distribuição:** o front manda a soma igual ao saldo da etapa, e o Backend não confere
      (não devolve 400), não calcula `saldo_final` (fica 0,00) e **não exige encerrar em ordem**.
- [ ] **`encerrar` ignora valores ≤ 0:** o front deixa repassar um saldo **negativo** (o estouro de uma etapa vai para a
      seguinte), mas o Backend pula esses itens; só repassa positivos. O mesmo vale ao reabrir (só desfaz positivos).
- [ ] **`reabrir` sempre em cascata** e sem corpo (o router nem usa o `ReabrirEtapaRequest`): reabre as etapas seguintes
      encerradas, sem o 400 de "a seguinte tem deduções". O front já foi ajustado a isso (não pergunta mais).
- [ ] **`PUT /rubricas-etapa/{id}` marca `ajustado_manualmente = true`** sempre que o `valor_base` muda sem esse campo.
      O front agora manda `ajustadoManualmente: false` na redistribuição automática para não marcar à toa.
- [ ] **`PUT /etapas-financeiro/{id}` não aceita `numero`** (só datas e `valor_distribuido`); renumerar uma etapa
      é ignorado em silêncio.
- [ ] **`itens` não são conferidos contra o `valor`** da dedução (só somados quando o valor vem vazio).
- [ ] **Migração de dados antigos:** os commits corrigiram o grafo do Alembic e o seed das fatias, mas não conferi se
      há migração de dados (Etapa Única por projeto, fatia por rubrica, deduções ligadas às fatias).

**Ainda falta no Backend**
- [ ] `POST /projetos/{id}/redistribuir-rubricas` (atômico) ou a redistribuição automática ao salvar rubrica ou
      etapas: `dividir_por_etapas` existe no service, mas **nenhum router ou service o chama**; hoje é o front que
      calcula a divisão e grava as fatias uma a uma.
- [ ] `sincronizar_etapas` (criar/atualizar/apagar as etapas do projeto numa chamada) e a validação "soma das etapas =
      `projeto.valor_orcado`", que hoje só o front confere.
- [ ] `DELETE /rubricas-etapa/{id}` (não existe) e `GET /rubricas-etapa?projeto_id=` (o filtro não existe).
- [ ] Filtros `conta_id`, `etapa_financeiro_id` e `projeto_id` em `GET /deducoes` (só há `rubrica_id` e `rubrica_etapa_id`).
- [ ] `GET /etapas-financeiro/{id}/resumo`, `GET /contas/exportar` e `POST /rubricas/previa-divisao`.
- [ ] `POST /rubricas-etapa/{id}/devolver-saldo-negativo`: o front já tem o botão (devolver à etapa anterior o saldo
      negativo recebido) e o usa só no backend falso.
- [ ] Monitoramento/limiares somando o consumo pelas fatias; inativar rubrica inativa as fatias (409 com deduções).
- [ ] Logs de auditoria (conta, etapa, fatia, encerrar, reabrir) e seed com itens de dedução e fatias
      (referência: `fixturesDemo.js`).

---

## 4. Como ver tudo funcionando no front
`npm run dev:mock` abre a base de demonstração (sem backend). Cenários úteis: CARCINI-BNB (etapa 1 encerrada com
repasse), SOLAR-EPESA (saldo negativo), COMUN-CAIXA (etapa vencida e não encerrada), BIOTEC-FACEPE (repasse
igual, 4 etapas), HIDRO-AXIA e GENOMA-CNPQ (Etapa Única), NANOMAT-FADE (projeto finalizado).
