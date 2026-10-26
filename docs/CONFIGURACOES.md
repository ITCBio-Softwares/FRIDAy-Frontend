# Responsáveis, configurações e preferências: rotas do Backend em uso

Campos em `snake_case` (o front converte). Todas exigem o token do login. Lido no Backend em `d6d4963`
(`src/routers/responsaveis_router.py`, `configuracoes_sistema_router.py`, `usuarios_router.py`, `etapas_router.py`).

## Responsáveis (cadastro global)

| Rota | Uso no front |
|---|---|
| `GET /responsaveis?skip=&limit=&ativo=&q=&projeto_id=` | Tabela de `/responsaveis` e opções de Coordenador e de Responsáveis da etapa. Sem `ativo`, só as ativas; `ativo=false` traz as inativas ("Mostrar inativos"). |
| `POST /responsaveis` `{ nome, email? }` | "Adicionar". `201`; `400` se o e-mail (ou o nome, sem e-mail) já existe; `422` por campo. |
| `GET /responsaveis/{id}` | Reservado. |
| `PUT /responsaveis/{id}` `{ nome?, email?, ativo? }` | Editar na linha e Inativar/Reativar. Mudar o `nome` atualiza o `coordenador` dos projetos dele. |
| `DELETE /responsaveis/{id}` | "Remover" (com confirmação). `204`. Apaga o registro e desfaz as ligações (etapas e coordenação); para só esconder a pessoa, Inativar. |

Resposta: `{ id, nome, email, ativo, criado_em, atualizado_em }`.

## Ligações

- **Etapa** (`POST`/`PUT /etapas`): `responsaveis_ids: [uuid]` (no `PUT` substitui o lote; `[]` tira todos; omitir não mexe).
  A leitura traz `responsaveis` com os objetos completos. `422` se algum id não existe ou está inativo.
- `GET /etapas/{id}/responsaveis` e `PUT /etapas/{id}/responsaveis` `{ responsaveis_ids }` (sincroniza o lote, devolve a lista).
  Não há mais `POST`/`DELETE` de um responsável por etapa.
- **Projeto** (`POST`/`PUT /projetos`): `coordenador_id` (uuid ou `null`). O Backend copia o nome para `coordenador`; `null`
  limpa os dois. `422` se o id não existe. O front só manda `coordenador_id` quando a pessoa escolhe alguém no campo.

## Configuração do sistema

`GET /configuracoes/sistema` → `{ token_validade_horas, atualizado_em }`.
`PUT /configuracoes/sistema` `{ token_validade_horas }` (inteiro de 1 a 168; `422` fora disso). Vale para os tokens emitidos depois.
No front: campo **Horas de sessão** do menu do usuário.

## Preferências do usuário

`GET /usuarios/me/preferencias` → `{ tema: "claro" | "escuro", atualizado_em }` (sem registro, `claro`).
`PUT /usuarios/me/preferencias` `{ tema }` (`422` para outro valor ou campo extra). No front: botão de tema do menu do usuário;
ao entrar, o tema guardado no Backend vale.

## Para o Backend olhar

- A documentação do `DELETE /responsaveis/{id}` fala em inativar quando há vínculos, mas o serviço apaga o registro (o teste
  do Backend espera a exclusão). O front trata como exclusão e oferece **Inativar** à parte.
- `GET /responsaveis` não tem `limit` acima de 500 nem contagem total; o front lê tudo em páginas de 100, como nas outras listas.
