# Adaptação do Financeiro — o que mudou no front e o que o backend precisa fazer

Este documento resume **tudo o que foi alterado** a partir do prompt "Adaptação do Financeiro" (conta, etapas
financeiras, rubrica por etapa, deduções com itens, encerramento/reabertura de etapa, Consulta Financeira) e
descreve, na parte 3, **como levar essas mudanças ao backend** (modelagem, funções, routers e ordem de trabalho).

- Todo o comportamento descrito já funciona no front, contra o **backend falso** (`src/api/mock/`). Nenhuma rota
  nova existe ainda no backend real (repositório irmão, somente leitura para o front).
- Detalhe fino das rotas (corpo, erros, regras): `docs/PROPOSTA_ROTAS_FINANCEIRO.md`. Este documento é a visão
  completa e o plano de implementação; a proposta é a referência de contrato.
- Cálculos do Dashboard e do Painel de Risco: `docs/PROPOSTA_ROTAS_GRAFICOS.md`.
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
  por etapa (`DivisaoPorEtapa.jsx`, abaixo do campo de valor); **Dedução** passa a escolher **"Rubrica — Etapa N"**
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
  identificador VARCHAR(200) NULL          -- banco/agência/número/característica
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

Rotas de **encerrar** e **reabrir** (contrato completo em `PROPOSTA_ROTAS_FINANCEIRO.md`):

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
5. **Cálculos do Dashboard/Painel**: `GET /dashboard` (proposto em `PROPOSTA_ROTAS_GRAFICOS.md`) deve resolver
   dedução → fatia → rubrica → projeto.
6. **Logs/auditoria**: registrar criação/edição/exclusão de conta, etapa e fatia, e `encerrar`/`reabrir`.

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

---

## 4. Como ver tudo funcionando no front
`npm run dev:mock` abre a base de demonstração (sem backend). Cenários úteis: CARCINI-BNB (etapa 1 encerrada com
repasse), SOLAR-EPESA (saldo negativo), COMUN-CAIXA (etapa vencida e não encerrada), BIOTEC-FACEPE (repasse
igual, 4 etapas), HIDRO-AXIA e GENOMA-CNPQ (Etapa Única), NANOMAT-FADE (projeto finalizado).
