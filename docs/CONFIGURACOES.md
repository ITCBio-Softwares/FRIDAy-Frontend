# Rotas pedidas ao Backend: Responsáveis e Configurações

Campos em `snake_case`. Hoje as telas `/responsaveis` e `/configuracoes` guardam tudo no navegador: a tabela `responsaveis` do Backend é por etapa (`etapa_id` obrigatório) e não há onde guardar a validade do token. Todo registro devolvido traz `id`, `criado_em` e `atualizado_em`.

## 1. Cadastro de responsáveis

A tabela `responsaveis` passa a ser global (sem `etapa_id`): `nome` (2 a 150), `email` (opcional, até 255, único sem diferenciar maiúsculas) e `ativo` (padrão `true`).

### Listar

`GET /responsaveis?skip=&limit=&ativo=&q=`

**Recebe:** todos os parâmetros de query são opcionais. `q` busca em nome e e-mail; sem `ativo`, só vêm as ativas.

**Devolve** `200`: a lista, ordenada por `nome`.

```json
[
  {
    "id": "uuid",
    "nome": "Marina Albuquerque",
    "email": "marina@itcbio.org",
    "ativo": true,
    "criado_em": "2026-10-20T12:00:00",
    "atualizado_em": "2026-10-20T12:00:00"
  }
]
```

### Criar

`POST /responsaveis`

**Recebe:**

```json
{ "nome": "Ana Souza", "email": "ana@ufpe.br" }
```

**Devolve** `201`: o responsável criado (mesmo formato da listagem).

Erros: `422` (nome curto ou longo, e-mail inválido); `400` se o e-mail (ou o nome, quando não há e-mail) já existe.

### Buscar

`GET /responsaveis/{id}`

**Devolve** `200`: o responsável. Erro: `404`.

### Editar

`PUT /responsaveis/{id}`

**Recebe:** qualquer um dos campos; `email: null` apaga o e-mail.

```json
{ "nome": "Ana Souza Lima", "email": "ana.lima@ufpe.br", "ativo": true }
```

**Devolve** `200`: o responsável atualizado. Se o `nome` mudar, o Backend atualiza `projetos.coordenador` dos projetos que têm essa pessoa como coordenadora.

Erros: `422`; `400` se duplicado; `404`.

### Remover

`DELETE /responsaveis/{id}`

**Recebe:** nada além do `id` na URL.

**Devolve** `204`: sem corpo. Se a pessoa estiver ligada a uma etapa ou projeto, é **inativada** (`ativo=false`) em vez de apagada, e as ligações continuam. Erro: `404`.

## 2. Responsáveis da etapa

Etapa e responsável passam a ser N–N (tabela `etapa_responsaveis`).

### Criar e editar etapa

`POST /etapas` e `PUT /etapas/{id}` (as rotas já existem; muda o campo)

**Recebe:** `responsaveis_ids` no lugar de `responsaveis: [{nome, email}]`. No `PUT`, a lista substitui a anterior (`[]` tira todos; omitir não mexe).

```json
{ "responsaveis_ids": ["uuid", "uuid"] }
```

**Devolve** `200` (também em `GET /etapas` e `GET /etapas/{id}`): a etapa, com os responsáveis completos.

```json
{
  "id": "uuid",
  "titulo": "Expedições de coleta",
  "responsaveis": [{ "id": "uuid", "nome": "Marina Albuquerque", "email": "marina@itcbio.org", "ativo": true }]
}
```

Erro: `422` se algum `id` não existe.

### Ligar e desligar

`GET /etapas/{id}/responsaveis` devolve `200` com a lista de responsáveis da etapa (formato da seção 1).

`POST /etapas/{id}/responsaveis` (já existe; muda o corpo)

**Recebe:**

```json
{ "responsavel_id": "uuid" }
```

**Devolve** `201`: o responsável ligado. Erros: `404` (etapa ou responsável); `400` se já está ligado.

`DELETE /etapas/{id}/responsaveis/{responsavel_id}` (já existe) devolve `204` e passa a só **desligar** a pessoa da etapa, sem apagá-la do cadastro. Erro: `404`.

## 3. Coordenador do projeto

`POST /projetos` e `PUT /projetos/{id}` (as rotas já existem; entra um campo)

**Recebe:** `coordenador_id`, opcional. `null` limpa o coordenador.

```json
{ "coordenador_id": "uuid" }
```

**Devolve** `200`/`201` (também em `GET /projetos` e `GET /projetos/{id}`): o projeto com os dois campos.

```json
{
  "id": "uuid",
  "coordenador": "Marina Albuquerque",
  "coordenador_id": "uuid"
}
```

Com `coordenador_id`, o Backend grava `coordenador` com o nome da pessoa. Sem ele, `coordenador` em texto continua aceito, como hoje. Erro: `422` se o `id` não existe.

## 4. Validade do token JWT

`GET /configuracoes/sistema`

**Recebe:** nada.

**Devolve** `200`: a configuração. Sem registro salvo, devolve o padrão de 9 horas (os 540 minutos de hoje).

```json
{ "token_validade_horas": 9, "atualizado_em": "2026-10-20T12:00:00" }
```

`PUT /configuracoes/sistema`

**Recebe:**

```json
{ "token_validade_horas": 24 }
```

**Devolve** `200`: o mesmo formato do `GET`. Vale só para tokens emitidos depois da mudança.

Erro: `422` se não for inteiro entre 1 e 168.

O Backend ainda não tem `POST /auth/login`; sem ele a configuração é gravada mas não tem efeito. `create_access_token` passa a ler esse valor no lugar de `ACCESS_TOKEN_EXPIRE_MINUTES`.

## 5. Tema (opcional)

O tema (claro ou escuro) segue no navegador. Só vale uma rota se ele for acompanhar a pessoa entre dispositivos, e isso depende do login:

`GET /usuarios/me/preferencias` devolve `200` `{ "tema": "claro" }`.

`PUT /usuarios/me/preferencias`

**Recebe:**

```json
{ "tema": "escuro" }
```

**Devolve** `200`: o mesmo formato do `GET`. Erro: `422` para valor diferente de `claro` e `escuro`.

## Migração

- Copiar cada linha atual de `responsaveis` para `etapa_responsaveis` e remover `etapa_id`.
- Unificar duplicatas (mesmo e-mail, ou mesmo nome sem e-mail) em uma só pessoa.
- Para cada projeto com `coordenador` em texto, ligar a uma pessoa de mesmo nome ou criar uma nova.
