# Rotas necessárias: Responsáveis e Configurações

> Proposta para o **backend** (`SIGPRO---Backend`). Hoje as duas telas (`/responsaveis` e `/configuracoes`) funcionam só no navegador (`localStorage`), porque o backend não tem o que elas precisam. Este documento lista o que o front **espera receber** e o que **devolve** em cada rota, para o dia em que forem implementadas.
>
> Nada aqui foi alterado no backend. As convenções abaixo seguem o que já existe nele (`destinatario_email_router.py`, `etapa_schema.py`, `usuario_schema.py`).

## 1. Convenções (iguais às do backend atual)

- JSON em `snake_case` (o front converte de/para camelCase).
- Edição por **`PUT`** com corpo parcial. Exclusão responde **`204`** sem corpo.
- Listas são **arrays** paginados por `?skip=0&limit=100` (máximo 500).
- Erros: `422` por campo (`{"detail":[{"loc":["body","campo"],"msg":"texto"}]}`), `400` para duplicado, `404` para inexistente, `409` para trava (`{"detail":"texto"}`).
- Respostas de registros trazem `id` (UUID), `criado_em` e `atualizado_em`.

## 2. O que existe hoje e por que não basta

| Necessidade das telas | Situação atual no backend |
|---|---|
| Cadastro **global** de pessoas (nome + e-mail) | A tabela `responsaveis` tem `etapa_id` **obrigatório**: cada pessoa existe só dentro de uma etapa, e é recriada a cada `PUT /etapas/{id}`. |
| Escolher o **coordenador** do projeto a partir desse cadastro | `projetos.coordenador` é um texto livre de até 150 caracteres. |
| Guardar a **validade do token JWT** | Só existe `ACCESS_TOKEN_EXPIRE_MINUTES` (540) no `.env`, fixo. Também não há rota de login (`UsuarioLogin` e `TokenResponse` existem só como schemas). |
| Guardar o **tema** (claro/escuro) | Não existe. |

---

## 3. Parte A: Responsáveis

### 3.1 Modelo esperado

A tabela `responsaveis` passa a ser o **cadastro global de pessoas**, sem `etapa_id`:

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | gerado pelo backend |
| `nome` | string, 2–150 | obrigatório, sem espaços nas pontas |
| `email` | string, até 255, e-mail válido | opcional; **único** (sem diferenciar maiúsculas) quando informado |
| `ativo` | boolean | padrão `true` |
| `criado_em`, `atualizado_em` | datetime | |

Duas ligações novas:

- **Etapa ↔ responsáveis:** N–N (tabela de associação `etapa_responsaveis`: `etapa_id`, `responsavel_id`).
- **Projeto → coordenador:** `projetos.coordenador_id` (UUID, opcional, `ON DELETE SET NULL`). A coluna de texto `projetos.coordenador` continua existindo e é preenchida pelo backend com o `nome` da pessoa escolhida, para telas e planilhas que só leem o texto não quebrarem.

Duas pessoas sem e-mail com o mesmo nome também contam como duplicadas (o front já valida isso; o backend deve confirmar).

### 3.2 Rotas do cadastro

Prefixo sugerido: `/responsaveis` (tag "Responsáveis").

#### `GET /responsaveis`

Lista as pessoas, ordenadas por `nome`.

- **Espera (query):** `skip` (padrão 0), `limit` (padrão 100, máx. 500), `ativo` (boolean, opcional; sem ele devolve só as ativas), `q` (texto opcional; busca em nome e e-mail, sem acento nem maiúsculas).
- **Devolve `200`:**

```json
[
  { "id": "…", "nome": "Marina Albuquerque", "email": "marina@itcbio.org", "ativo": true,
    "criado_em": "…", "atualizado_em": "…" }
]
```

#### `POST /responsaveis`

- **Espera:** `{ "nome": "Ana Souza", "email": "ana@ufpe.br" }` (`email` opcional; pode vir `null`).
- **Devolve `201`:** o registro criado (mesmo formato acima).
- **Erros:** `422` (nome curto/longo, e-mail inválido); `400` se o e-mail (ou o nome, quando sem e-mail) já existir: `{"detail":"O e-mail 'ana@ufpe.br' já está cadastrado."}`.

#### `GET /responsaveis/{id}`

- **Devolve `200`:** o registro. **Erro:** `404`.

#### `PUT /responsaveis/{id}`

- **Espera (parcial):** qualquer um de `nome`, `email`, `ativo`. Mandar `email: null` apaga o e-mail.
- **Devolve `200`:** o registro atualizado.
- **Efeito colateral importante:** se o `nome` mudar, o backend atualiza `projetos.coordenador` dos projetos cujo `coordenador_id` é essa pessoa, para o texto não ficar velho.
- **Erros:** `422`, `400` (duplicado), `404`.

#### `DELETE /responsaveis/{id}`

- **Devolve `204`.**
- **Regra sugerida:** se a pessoa estiver ligada a alguma etapa ou projeto, **inativa** (`ativo=false`) em vez de apagar, como já ocorre com financiador e projeto; se não estiver ligada a nada, pode apagar de verdade. Em qualquer caso as ligações existentes **não** são desfeitas.
- **Alternativa:** responder `409` com a lista do que depende dela. Escolher uma das duas e avisar o front; a tela de hoje já avisa que "remover não altera projetos e etapas em que a pessoa já foi escolhida", o que combina com a inativação.
- **Erro:** `404`.

### 3.3 Rotas já existentes que mudam

#### `POST /etapas` e `PUT /etapas/{id}`

- **Hoje espera:** `responsaveis: [{ "nome": "...", "email": "..." }]` (cria registros novos dentro da etapa).
- **Passa a esperar:** `responsaveis_ids: ["<uuid>", "<uuid>"]`.
  - No `PUT`, a lista **substitui** a anterior (mandar `[]` tira todos; omitir o campo não mexe).
  - `422` se algum `id` não existir ou estiver inativo e ainda não estiver ligado à etapa.
- **Devolve** (também em `GET /etapas`, `GET /etapas/{id}` e nas listas por meta): a etapa com `responsaveis` como lista de objetos completos:

```json
"responsaveis": [
  { "id": "…", "nome": "Marina Albuquerque", "email": "marina@itcbio.org", "ativo": true }
]
```

- O campo de texto `etapas.responsavel` (singular) **não muda** nesta proposta.

#### `GET /etapas/{id}/responsaveis`

- **Devolve `200`:** a lista de pessoas ligadas (mesmo formato do cadastro).

#### `POST /etapas/{id}/responsaveis`

- **Hoje espera** `{nome, email}` e cria uma pessoa dentro da etapa. **Passa a esperar** `{ "responsavel_id": "<uuid>" }` e só cria a ligação.
- **Devolve `201`:** a pessoa ligada. **Erros:** `404` (etapa ou pessoa), `400` se já estiver ligada.

#### `DELETE /etapas/{id}/responsaveis/{responsavel_id}`

- Passa a **desligar** a pessoa da etapa (não apaga a pessoa do cadastro). `204`; `404` se a ligação não existir.

#### `POST /projetos` e `PUT /projetos/{id}`

- **Passam a aceitar** `coordenador_id` (UUID ou `null`).
  - Com `coordenador_id`, o backend grava `coordenador` = `nome` da pessoa (o `coordenador` enviado, se vier junto, é ignorado).
  - `coordenador_id: null` limpa os dois campos.
  - `422` se o `id` não existir.
- **Compatibilidade:** enquanto o front não migrar, `coordenador` em texto continua aceito (sem `coordenador_id`), como hoje.
- **Devolvem** (também `GET /projetos` e `GET /projetos/{id}`): `coordenador` (texto, como hoje) e `coordenador_id` (UUID ou `null`).

### 3.4 Migração de dados (Alembic)

1. Criar `etapa_responsaveis` e copiar para ela `(etapa_id, id)` de cada linha atual de `responsaveis`.
2. Opcional, recomendado: **unificar duplicatas** (mesmo e-mail, ou mesmo nome sem e-mail) em uma só pessoa, repontando as ligações.
3. Remover `responsaveis.etapa_id`; adicionar `ativo` (padrão `true`) e o índice único do e-mail.
4. Adicionar `projetos.coordenador_id` e, para cada projeto com `coordenador` em texto, **ligar** a uma pessoa existente de mesmo nome ou **criar** uma nova (sem e-mail).

---

## 4. Parte B: Configurações

### 4.1 Validade do token JWT

A validade passa a ser uma configuração do sistema, guardada no banco, em vez do `.env` fixo.

**Modelo:** tabela de linha única (`configuracoes_sistema`) com `token_validade_horas` (inteiro, **1 a 168**, padrão **9**, o equivalente aos 540 minutos de hoje), mais `atualizado_em`.

Prefixo sugerido: `/configuracoes` (o backend já usa esse prefixo em `/configuracoes/destinatarios-email`).

#### `GET /configuracoes/sistema`

- **Devolve `200`:**

```json
{ "token_validade_horas": 9, "atualizado_em": "…" }
```

Se a linha ainda não existir, devolve o padrão (9) sem erro.

#### `PUT /configuracoes/sistema`

- **Espera (parcial):** `{ "token_validade_horas": 24 }`.
- **Devolve `200`:** o mesmo formato do `GET`.
- **Erros:** `422` se não for inteiro entre 1 e 168 (mensagem sugerida: "Informe um número inteiro de horas entre 1 e 168").
- **Efeito:** vale para os tokens **emitidos depois** da mudança; tokens já emitidos mantêm o prazo com que nasceram.
- **Quem pode:** quando a autenticação existir, só administrador.

#### Uso no login

`create_access_token` (`src/core/security.py`) passa a ler `token_validade_horas` quando não receber `expires_delta`, no lugar de `settings.ACCESS_TOKEN_EXPIRE_MINUTES` (que fica só como valor padrão da primeira criação).

> **Dependência:** o backend ainda **não tem rota de login** (`POST /auth/login` com `UsuarioLogin` → `TokenResponse`). A configuração pode ser criada antes, mas só terá efeito quando o login existir. A decisão do `CLAUDE.md` é discutir autenticação **depois do MVP**.

### 4.2 Tema (claro/escuro)

- **Hoje e nesta proposta:** o tema fica **só no navegador** (`localStorage`). Ele é uma preferência de cada pessoa e de cada máquina, e não precisa de rota para funcionar.
- **Opcional, só depois do login:** para o tema acompanhar a pessoa entre dispositivos:
  - `GET /usuarios/me/preferencias` → `200` `{ "tema": "claro" }`
  - `PUT /usuarios/me/preferencias` → espera `{ "tema": "claro" | "escuro" }`, devolve `200` com o mesmo formato; `422` para outro valor.
  - Exige usuário autenticado (`me`), por isso depende do login.

---

## 5. Resumo das rotas

| Rota | Situação | Para quê |
|---|---|---|
| `GET /responsaveis` | **nova** | tabela de Responsáveis e opções de Coordenador e de etapa |
| `POST /responsaveis` | **nova** | adicionar pessoa |
| `GET /responsaveis/{id}` | **nova** | detalhe |
| `PUT /responsaveis/{id}` | **nova** | editar nome/e-mail na linha |
| `DELETE /responsaveis/{id}` | **nova** | remover (inativa se estiver em uso) |
| `POST/PUT /etapas` | muda | recebe `responsaveis_ids` |
| `GET /etapas`, `GET /etapas/{id}` | muda | devolve `responsaveis` completos |
| `GET/POST /etapas/{id}/responsaveis`, `DELETE …/{responsavel_id}` | muda | ligar e desligar pessoa já cadastrada |
| `POST/PUT /projetos` | muda | recebe `coordenador_id` |
| `GET /projetos`, `GET /projetos/{id}` | muda | devolve `coordenador_id` junto de `coordenador` |
| `GET /configuracoes/sistema` | **nova** | tela Configurações: validade do token |
| `PUT /configuracoes/sistema` | **nova** | salvar a validade do token |
| `GET/PUT /usuarios/me/preferencias` | nova, **opcional** | tema por usuário (depende do login) |
| `POST /auth/login` | **fora do escopo** | necessário para a validade do token ter efeito |

## 6. O que muda no front quando isso existir

- `PreferenciasContext` deixa de ler/gravar `responsaveis` e `horasToken` no `localStorage` e passa a usar React Query (`useResponsaveis`, `useConfiguracaoSistema`), com `servicos.responsaveis` e `servicos.configuracoes` em `src/api/servicos.js`. O mock (`src/api/mock/`) ganha as mesmas rotas.
- O campo **Coordenador** do projeto envia `coordenador_id` (hoje envia o nome em `coordenador`).
- O campo **Responsáveis** da etapa envia `responsaveis_ids` (hoje envia `{nome, email}`).
- O tema continua local, a menos que se implemente o item opcional de 4.2.
- Depois disso, `npm run contrato` e `npm run validar-backend` passam a conferir esses campos contra os schemas.

## 7. Pontos para decidir

1. **Remover pessoa em uso:** inativar (recomendado, igual a financiador e projeto) ou recusar com `409`?
2. **Mudar o nome de uma pessoa:** propagar para `projetos.coordenador` (proposto) ou manter o nome antigo nos projetos já gravados (comportamento de hoje no front)?
3. **Unificar duplicatas na migração** (3.4, passo 2) ou migrar cada linha como uma pessoa separada?
4. **Quem edita o cadastro e a validade do token** quando houver autenticação: qualquer usuário ativo ou só administrador?
