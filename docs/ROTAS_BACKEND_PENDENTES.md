# Rotas pendentes no Backend: o que o Front envia e o que espera receber

Estado do Backend conferido pelo `docs/FINANCEIRO.md` e `docs/PROPOSTA_ROTAS_GRAFICOS.md` (commit `37e630b`,
21/10/2026); **não** reconferido contra o código dele nesta sessão. Convenções (valem para todas as rotas):

- JSON em `snake_case` (o `src/api/client.js` converte de/para `camelCase`). Datas `AAAA-MM-DD` (o Front aceita
  também `DD/MM/AAAA` na resposta) e `Decimal` como número ou texto.
- Listas: array paginado por `?skip=&limit=` (máx. 500). O Front pede páginas de 100 até vir uma incompleta.
- Erros: `422` `{ "detail": [{ "loc": ["body","campo"], "msg": "…" }] }`; `400`, `404`, `409` `{ "detail": "texto" }`.
- Sem autenticação por ora (decisão: depois do MVP).

Já existem e **não** estão aqui: CRUD de financiadores, projetos, contas, rubricas, deduções, metas, etapas, produtos,
usuários, limiares, notificações, `/etapas-financeiro`, `/rubricas-etapa` e `dados-financeiros`. Detalhes em
`FINANCEIRO.md` e `CONTRATO_API.md`.

---

## 1. Histórico de atividades (tela `/historico`, branch `activity-history`)

Hoje só funciona no backend falso (`VITE_RECURSO_HISTORICO=true` em `.env.mock`).

### `GET /atividades?skip=&limit=`

**Front envia:** só a paginação. Os filtros de usuário, ação e datas são aplicados no cliente. Se o volume crescer,
aceitar também `usuario_id`, `acao`, `data_inicio` e `data_fim` (`AAAA-MM-DD`, inclusivos), como em `/notificacoes`.

**Front espera:** array, **mais recentes primeiro** (`ocorrido_em` decrescente).

```jsonc
[
  {
    "id": "ativ-28",
    "ocorrido_em": "2026-10-15T16:59:48",       // ISO 8601
    "usuario_id": "u-marcelo",                   // o nome vem de GET /usuarios
    "acao": "EDITOU",                            // ENTROU | CRIOU | EDITOU | INATIVOU | EXCLUIU | EXPORTOU
    "entidade": "produtos",                      // módulo afetado (ou "sistema")
    "descricao": "Marcou como entregue o produto \"Planta piloto de dessalinização\""
  }
]
```

- Somente leitura: `POST`, `PUT` e `DELETE` respondem `405`.
- O backend já tem `GET /logs`; basta adaptar a rota (ou um alias) a este formato, ou ajustar o Front ao formato dele.
- **Banco:** tabela (ou a `logs` atual) com `id`, `ocorrido_em` (índice), `usuario_id` (FK, índice), `acao`, `entidade`,
  `descricao`; sugestão: `entidade_id`, para abrir o registro a partir do log.
- **Gravar** uma linha em cada criação, edição, inativação, exclusão e exportação. `ENTROU` só com autenticação.

---

## 2. Dashboard e Painel de Risco

Especificação completa, com exemplos e regras de cálculo, em `docs/PROPOSTA_ROTAS_GRAFICOS.md`. Resumo:

### `GET /dashboard?instituicao=`

**Front envia:** `instituicao` opcional (`ITCBIO` ou `UFPE`; sem ela, todos os projetos ativos).

**Front espera:** `{ kpis: { saldoGlobal, totalExecutado, totalOrcado }, distribuicaoFinanciadores: [{ nome, valor }],
execucaoPorProjeto: [{ projetoId, projeto, orcado, executado }], … }` (formato completo na proposta). Hoje o Front
tenta esta rota e, no 404, calcula tudo em `api/dashboard.js`.

### Painel de Risco (aba Visão Geral do projeto)

Recomendação da proposta: dois campos calculados a mais em cada item de `GET /limiares` e `GET /limiares/{id}`
(progresso do elemento e dados para a barra), em vez de rota nova. Pendente de decisão: o que mede o caráter
`PAGAMENTO`.

---

## 3. Financeiro: rotas que o Front chama e o Backend ainda não tem

### `POST /rubricas-etapa/{id}/devolver-saldo-negativo`

**Front envia:** corpo vazio. **Front espera:** a fatia atualizada (com `sobra_recebida`, `orcado`, `deduzido`, `saldo`).
Devolve à etapa de origem o saldo negativo herdado e zera a `sobra_recebida` negativa da fatia. `400` se a fatia não
tem saldo negativo herdado. Hoje o botão só funciona no backend falso.

### `POST /projetos/{id}/redistribuir-rubricas`

**Front envia:** corpo vazio (ou `{ "rubrica_id": "…" }` para uma rubrica só). **Front espera:** `200` com a lista de
fatias do projeto recalculadas. Atômico: `valor_base = valor_total × valor_distribuido ÷ Σ valor_distribuido`, em
centavos, com a diferença na última etapa; não mexe em fatias `ajustado_manualmente = true`. Hoje o Front calcula e
grava uma fatia por vez (`src/api/sincronizacao.js`).

### Sincronizar as etapas do projeto numa chamada

**Front envia:** a lista final de etapas `[{ id?, numero, data_inicio, data_fim, valor_distribuido }]`.
**Front espera:** as etapas gravadas, `422` se `Σ valor_distribuido ≠ projeto.valor_orcado`. Substitui as várias
chamadas de hoje a `/etapas-financeiro`.

### Filtros que faltam nas listas

| Rota | Filtros pedidos |
|---|---|
| `GET /deducoes` | `conta_id`, `etapa_financeiro_id`, `projeto_id` (hoje o Front filtra no cliente) |
| `GET /rubricas-etapa` | `projeto_id`; e `DELETE /rubricas-etapa/{id}` |
| `GET /notificacoes` | `projeto_id`, `carater`, `data_inicio`, `data_fim` (o histórico do sino já os envia) |

### Ajustes de comportamento já listados em `FINANCEIRO.md` (seção 5)

`encerrar` validar a soma da distribuição (`400`), calcular `saldo_final` e exigir ordem; `deduzido` e `saldo` da fatia
virem calculados; validar a soma dos `itens` da dedução (`422`).

---

## 4. Exportações em planilha

### `GET {recurso}/exportar?formato=xlsx[&filtros da tela]`

Recursos: `usuarios`, `financiadores`, `projetos`, `contas`, `rubricas`, `deducoes`, `produtos`.

**Front envia:** `formato=xlsx` mais a query string dos filtros da tela (mesmos nomes das listas).

**Front espera:** o arquivo `.xlsx` como anexo (`Content-Type` de planilha e
`Content-Disposition: attachment; filename="usuarios.xlsx"`); `4xx` com `{ "detail": … }` em erro. Se a rota não existir,
o Front gera a planilha localmente (`useExportarPlanilha`). Só `/usuarios/exportar` foi desenhado em detalhe; as demais
seguem o mesmo padrão. Se a exportação for gravada no histórico, usar `acao = EXPORTOU`.

---

## 5. Pendências de dados

- Migração dos dados antigos: uma Etapa Única por projeto, uma fatia por rubrica e as deduções ligadas às fatias (as
  migrações atuais só criam as estruturas).
- Consumo, saldo e semáforo (BACK-04): as telas mostram "—" até existirem.
