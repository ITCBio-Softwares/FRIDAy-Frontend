# Histórico de atividades: `GET /logs`

Tela `/historico`. O Backend já tem a rota (`src/routers/logs_router.py`, conferida no commit `89271cf`); o Front usa
`GET /logs` e o backend falso (`src/api/mock`) imita o mesmo formato. Campos em `snake_case`.

## 1. Listar logs

`GET /logs?skip=&limit=` (exige token; `limit` máx. 500; o Front pede páginas de 100 até vir uma incompleta)

**Recebe:** só a paginação. Usuário, ação e período são filtrados no Front. A rota aceita `usuario_id`, `entidade`,
`entidade_id` e `acao`, mas o Front ainda não os envia.

**Devolve** `200`: a lista, dos mais recentes para os mais antigos (`ocorrido_em` decrescente).

```json
[
  {
    "id": "uuid",
    "usuario_id": "uuid",
    "usuario_nome": "Coordenadora de Projetos",
    "acao": "EDITOU",
    "entidade": "etapasFinanceiro",
    "entidade_id": "uuid",
    "descricao": "Encerrou etapa financeira",
    "ip_origem": "10.0.0.15",
    "ocorrido_em": "2026-10-15T08:22:37-03:00"
  }
]
```

Como o Front trata cada campo:

- `usuario_nome`: é o nome mostrado (fica guardado no log). Sem ele, usa o cadastro de `GET /usuarios` pelo `usuario_id`;
  sem `usuario_id`, mostra "Sistema" (ex.: alerta disparado).
- `acao`: `ENTROU`, `CRIOU`, `EDITOU`, `INATIVOU`, `EXCLUIU`, `EXPORTOU` ou `DISPARAR_ALERTA`.
- `entidade`: nome do módulo (`usuarios`, `financiadores`, `projetos`, `rubricas`, `deducoes`, `etapasFinanceiro`, `metas`,
  `etapas`, `produtos`, `sistema`) ou `NOTIFICACAO`. Valor desconhecido aparece como veio.
- `ocorrido_em`: com fuso; o Front mostra e filtra no horário local.
- `entidade_id` e `ip_origem`: ainda não aparecem na tela.

## 2. Diferenças entre o Front e o Backend

- **Frase da descrição:** o decorator `registrar_log` monta `f"{str(acao).capitalize()} {entidade}: {nome}"` com o enum,
  e `str()` de um enum devolve `AcaoAuditoria.CRIOU`; a frase sai como `Acaoauditoria.criou projetos: X`. O Front
  troca por "Criou projetos: X" (`descricaoDe`, em `Historico.jsx`). Correção sugerida no Backend: usar `acao.value`.
- **`RESOLVER_ALERTA`:** `notificacoes.py` grava essa ação, que **não existe** no enum `AcaoAuditoria`; o `criar_log`
  tenta `AcaoAuditoria("RESOLVER_ALERTA")` e dá `ValueError`. Incluir no enum.
- **Filtro por período:** a rota não tem `data_inicio` e `data_fim`; o Front filtra por data no cliente.
- **Ações que ninguém grava:** `EXPORTOU` está no enum mas nenhum service a registra (não há rotas de exportação).
- **Módulos sem log:** contas, limiares, fatias (`rubricas-etapa`) e responsáveis não têm `@registrar_log`.
- **`ENTROU`:** vem do login (`autenticacao_service`, descrição "Acessou o sistema").

## 3. O que o Front não faz mais

A rota `/atividades` que existia só no mock foi trocada por `/logs`; o hook é `useLogs`.
