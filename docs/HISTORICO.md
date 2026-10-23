# Rotas do histórico de atividades

Tela `/historico`. Campos em `snake_case`. Hoje só funciona no backend falso (`VITE_RECURSO_HISTORICO=true` em
`.env.mock`).

## 1. Listar atividades

`GET /atividades?skip=&limit=` (o Backend já tem `GET /logs`: adaptar a rota, ou criar um alias, a este formato)

**Recebe:** só a paginação. Usuário, ação e período são filtrados no Front. Se o volume crescer, aceitar também
`usuario_id`, `acao`, `data_inicio` e `data_fim` (`AAAA-MM-DD`, inclusivos).

```json
{
  "skip": 0,
  "limit": 100
}
```

**Devolve** `200`: a lista, das mais recentes para as mais antigas (`ocorrido_em` decrescente).

```json
[
  {
    "id": "uuid",
    "ocorrido_em": "2026-10-15T16:59:48",
    "usuario_id": "uuid",
    "acao": "EDITOU",
    "entidade": "produtos",
    "descricao": "Marcou como entregue o produto \"Planta piloto\""
  }
]
```

- `acao`: `ENTROU`, `CRIOU`, `EDITOU`, `INATIVOU`, `EXCLUIU` ou `EXPORTOU`.
- `entidade`: o módulo afetado (`sistema`, `usuarios`, `financiadores`, `projetos`, `rubricas`, `deducoes`,
  `etapasFinanceiro`, `metas`, `etapas`, `produtos`).
- `usuario_id`: o nome vem de `GET /usuarios` (já existe). Usuário sem cadastro aparece como "Usuário removido".
- Somente leitura: `POST`, `PUT` e `DELETE` respondem `405`.

## 2. Gravar as atividades

Não é rota: os services gravam uma linha a cada criação, edição, inativação, exclusão e exportação.

Faltam no Backend hoje:

- tabela (ou a `logs` atual) com `id`, `ocorrido_em` (índice), `usuario_id` (FK, índice), `acao`, `entidade` e
  `descricao`;
- gravar a linha nos services dos recursos acima;
- `ENTROU` só quando houver autenticação;
- sugestão: `entidade_id`, para abrir o registro a partir do log (o Front ainda não usa).
