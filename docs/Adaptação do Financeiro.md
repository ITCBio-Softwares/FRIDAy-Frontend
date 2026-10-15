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
        string identificador "banco/agencia/numero"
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
