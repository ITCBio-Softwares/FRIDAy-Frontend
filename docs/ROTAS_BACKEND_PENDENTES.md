# Rotas do Backend para o Histórico de atividades

Tela `/historico` (branch `activity-history`). Hoje só funciona no backend falso (`VITE_RECURSO_HISTORICO=true` em
`.env.mock`). Estado do Backend conforme `docs/FINANCEIRO.md` (commit `37e630b`, 21/10/2026); não reconferido contra o
código dele nesta sessão.

Convenções: JSON em `snake_case` (o `src/api/client.js` converte de/para `camelCase`); listas em array paginado por
`?skip=&limit=` (máx. 500, o Front pede páginas de 100 até vir uma incompleta); erros `{ "detail": "texto" }`; sem
autenticação por ora (decisão: depois do MVP).

## `GET /atividades?skip=&limit=`

**Front envia:** só a paginação. Os filtros de usuário, ação e período (data inicial e final) são aplicados no
cliente. Se o volume crescer, aceitar também `usuario_id`, `acao`, `data_inicio` e `data_fim` (`AAAA-MM-DD`, inclusivos,
como em `/notificacoes`).

**Front espera:** array, **mais recentes primeiro** (`ocorrido_em` decrescente).

```jsonc
[
  {
    "id": "ativ-28",
    "ocorrido_em": "2026-10-15T16:59:48",       // ISO 8601
    "usuario_id": "u-marcelo",                   // o nome vem de GET /usuarios
    "acao": "EDITOU",                            // ENTROU | CRIOU | EDITOU | INATIVOU | EXCLUIU | EXPORTOU
    "entidade": "produtos",                      // módulo afetado, ou "sistema"
    "descricao": "Marcou como entregue o produto \"Planta piloto de dessalinização\""
  }
]
```

| Campo | Observação |
|---|---|
| `entidade` | `sistema`, `usuarios`, `financiadores`, `projetos`, `rubricas`, `deducoes`, `etapasFinanceiro`, `metas`, `etapas`, `produtos` (valor desconhecido aparece como veio) |
| `usuario_id` | usuário sem cadastro aparece como "Usuário removido" |
| `descricao` | frase pronta, exibida como está |

- Somente leitura: `POST`, `PUT` e `DELETE` respondem `405`.
- O Backend já tem `GET /logs`: basta adaptar a rota (ou criar um alias) a este formato, ou ajustar o Front ao formato dele.

## Rota auxiliar já existente

`GET /usuarios` (já usada pela tela de Usuários): o Front resolve o nome de quem fez a ação por `usuario_id` e monta o
filtro por usuário com ela.

## Banco de dados e gravação

- Tabela (ou a `logs` atual) com `id`, `ocorrido_em` (índice), `usuario_id` (FK para `usuarios`, índice), `acao`,
  `entidade` e `descricao`. Sugestão: `entidade_id`, para abrir o registro a partir do log (o Front ainda não usa).
- Gravar uma linha em cada criação, edição, inativação, exclusão e exportação. `ENTROU` só quando houver autenticação.
- Não apagar usuários fisicamente: excluir usuário já só o marca `INATIVO`, então a FK continua válida.
