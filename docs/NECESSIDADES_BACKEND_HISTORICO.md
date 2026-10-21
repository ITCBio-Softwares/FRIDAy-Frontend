# O que o backend precisa para o front (histórico de atividades e financeiro)

Levantamento feito a partir do front (`src/api/servicos.js`, `src/api/mock/handler.js`), de
`docs/PROPOSTA_ROTAS_FINANCEIRO.md` e do `CLAUDE.md`. **Não foi conferido contra o código do backend**
(o repositório dele não estava disponível): onde há dúvida, isso está dito. Nomes em `snake_case` na API; o
`src/api/client.js` converte de/para `camelCase`.

## 1. Página "Histórico de atividades" (branch `activity-history`)

Hoje só existe no backend falso (`VITE_RECURSO_HISTORICO=true` em `.env.mock`). Para funcionar de verdade:

### Rota

`GET /atividades?skip=&limit=` (máx. 500), resposta em array, **mais recentes primeiro**.
O backend já tem `GET /logs`: o caminho mais curto é adaptar essa rota ou expor um alias.
Os filtros por usuário e por ação hoje são feitos no cliente; se o volume crescer, aceitar
`?usuario_id=` e `?acao=`.

Campos de cada item:

| Campo | Observação |
|---|---|
| `id` | |
| `ocorrido_em` | ISO 8601 |
| `usuario_id` | o nome é resolvido pelo front a partir de `GET /usuarios` |
| `acao` | `ENTROU`, `CRIOU`, `EDITOU`, `INATIVOU`, `EXCLUIU` ou `EXPORTOU` |
| `entidade` | módulo afetado: `sistema`, `usuarios`, `financiadores`, `projetos`, `rubricas`, `deducoes`, `etapasFinanceiro`, `metas`, `etapas`, `produtos` |
| `descricao` | frase pronta para exibir |

### Registro das ações

Alguém precisa gravar essas entradas nos services (criar, editar, inativar, excluir e exportar).
`ENTROU` só faz sentido quando houver autenticação (decidida para depois do MVP).

### Banco de dados

Uma tabela nova, ou a adaptação de `logs` (que já existe, pois `GET /logs` existe):

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | PK | |
| `ocorrido_em` | timestamp | índice (a lista é ordenada por ela) |
| `usuario_id` | FK → `usuarios` | índice (filtro por usuário); nulo se houver ação do sistema |
| `acao` | enum/texto | valores acima |
| `entidade` | texto | |
| `descricao` | texto | |

Sugestões: guardar também `entidade_id` (para abrir o registro a partir do log; o front ainda não usa) e
não apagar usuários fisicamente (excluir usuário já só o marca `INATIVO`, então a FK continua válida).
Se a `logs` atual já tiver usuário, data, ação e descrição, talvez baste uma migration pequena.

## 2. Rotas que o front usa e o backend não tem

Ver detalhes, corpos e regras de erro em `docs/PROPOSTA_ROTAS_FINANCEIRO.md`.

- **Contas:** `GET/POST /contas`, `GET/PUT/DELETE /contas/{id}` (excluir inativa).
- **Etapas financeiras:** `GET/POST /etapas-financeiro` (filtro `projeto_id`), `GET/PUT/DELETE /etapas-financeiro/{id}`
  (`DELETE` dá 409 se há deduções), `POST /etapas-financeiro/{id}/encerrar` e `POST /etapas-financeiro/{id}/reabrir`.
- **Fatias de rubrica:** `GET/POST /rubricas-etapa`, `GET/PUT/DELETE /rubricas-etapa/{id}` (filtros `rubrica_id`,
  `etapa_financeiro_id`). Sugestão: `POST /projetos/{id}/redistribuir-rubricas` para redistribuir de forma atômica.
- **Exportações em XLSX:** `GET /usuarios/exportar?formato=xlsx`; mesmo padrão para financiadores, projetos, contas,
  rubricas, deduções e produtos. Hoje o front gera as planilhas sozinho.
- **`GET /dashboard`:** hoje o front calcula os números em `api/dashboard.js`.
- **Consumo, saldo e semáforo (BACK-04):** as telas mostram "—".

## 3. Mudanças no banco para o financeiro

**Tabelas novas**

- `contas`: `financiador_id`, `nome`, `identificador`, `ativo`.
- `etapas_financeiro`: `projeto_id`, `numero`, `data_inicio`, `data_fim`, `valor_distribuido`, `status`
  (`aberta` | `encerrada`), `sobra_repassada`, `saldo_final`, `encerrada_em`, `encerrada_por` e o `repasse`
  (JSON ou tabela filha, para poder desfazer). `UNIQUE (projeto_id, numero)`.
- `rubricas_etapa`: `rubrica_id`, `etapa_financeiro_id`, `valor_base`, `sobra_recebida`, `ajustado_manualmente`.

**Colunas novas**

- `projetos.conta_id` (obrigatório).
- `rubricas.conta_id` (opcional; nulo herda a do projeto).
- `deducoes.rubrica_etapa_id`, no lugar de `rubrica_id`.
- `deducoes.itens`: lista de `{ tipo: produto | beneficiario, descricao, valor }` (JSON ou tabela `deducao_itens`);
  `valor` = soma dos itens.

**Migração dos dados existentes**

Cada projeto antigo precisa de uma "Etapa Única" (100%, vigência do projeto) e de uma fatia por rubrica; as deduções
atuais passam a apontar para essas fatias.

## 3.1 A conferir no backend

- `GET /rubricas/{id}/dados-financeiros` e `GET /projetos/{id}/dados-financeiros` (o front as chama).
- Filtros `?projeto_id=`, `?resolvido=`, `?instituicao=` nas listas (o mock os aceita).
- Formato real de `GET /logs` frente ao descrito na seção 1.
