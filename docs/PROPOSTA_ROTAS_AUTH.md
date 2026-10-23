# Proposta de rotas — login, sessão e autorização

O front ganhou uma página de login, um menu do usuário (editar informações, sair) no topo e uma guarda que
exige sessão em todas as telas — ver branch `auth-login`. **Nenhuma rota de autenticação existe no backend
ainda**: hoje tudo roda só contra o backend falso (`src/api/mock/handler.js`).

Este documento lista, rota por rota, **o que o front envia** (requisição) e **o que espera receber**
(resposta), mais o que o Backend já tem pronto e o que o front já faz.

Convenções (iguais ao resto da API): JSON; nomes em `snake_case` na API (o `src/api/client.js` converte
de/para `camelCase`); erros com `{"detail": "..."}` e, no 422, `detail` por campo.

## O que o Backend já tem (não precisa criar)

- `src/schemas/usuario_schema.py`: os schemas `UsuarioLogin` (`email`, `senha`) e `TokenResponse`
  (`access_token`, `token_type`, `usuario`) **já existem**, mas nenhum router os usa.
- `src/core/security.py`: `hash_password`/`verify_password` (bcrypt) e criação/decodificação de JWT **já
  existem** — falta só o router e o service que os ligam.
- `UsuarioUpdate.senha` já existe e já valida o formato (`validar_formato_senha`): a troca de senha do
  "Editar informações" já funciona contra `PUT /usuarios/{id}` sem rota nova.
- Conferido em `d291dcd`: nenhum `login`/`auth` em `src/routers`.

## Resumo

| # | Rota | Auth | Para quê | Situação no Backend |
|---|------|------|----------|---------------------|
| 1 | `POST /login` | pública | entrar com e-mail e senha | **falta** (schemas e JWT já existem) |
| 2 | `PUT /usuarios/{id}` | Bearer | "Editar informações" (nome, e-mail, senha) | existe |
| 3 | `GET /usuarios/me` | Bearer | revalidar a sessão ao abrir o app | **falta** (opcional) |
| 4 | `Depends(usuario_atual)` nas demais rotas | Bearer | autorização: só quem tem token válido usa a API | **falta** (depois do MVP) |
| — | `GET /health` | pública | verificação de saúde | existe |

"Sair" não tem rota: o front apaga a sessão local (JWT sem estado). "Esqueci a senha" ainda não tem regra
de negócio definida e **não chama nenhuma rota**.

---

## 1. `POST /login`

Autentica e abre a sessão. É a **única rota (além de `/health`) que deve continuar pública**.

**O que o front envia**

```json
{ "email": "gabriela@exemplo.org", "senha": "Senha123" }
```

(`UsuarioLogin` do Backend.) O front já tira os espaços do e-mail antes de enviar. O backend deve comparar
o e-mail sem diferenciar maiúsculas de minúsculas.

**O que o front espera receber — `200`**

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "usuario": {
    "id": "…",
    "nome": "Gabriela Lima",
    "email": "gabriela@exemplo.org",
    "status": "ATIVO"
  }
}
```

(`TokenResponse` do Backend; `usuario` no formato de `UsuarioResponse`, **sem senha nem hash**.)

**Erros**

| Código | Quando | `detail` sugerido |
|--------|--------|-------------------|
| `401` | e-mail inexistente **ou** senha errada (mesma mensagem nos dois casos, para não revelar se o e-mail existe) | `E-mail ou senha incorretos.` |
| `403` | senha certa, mas `status != ATIVO` (usuário desativado). Só avaliar **depois** de conferir a senha | `Este usuário está inativo. Fale com um administrador.` |
| `422` | corpo inválido (e-mail mal formado, campo faltando) | padrão do FastAPI |

O front mostra o `detail` recebido num alerta na tela de login; por isso o texto deve estar em português e
pronto para o usuário ler.

**Regras para o Backend**
- Conferir a senha com `verify_password` (bcrypt) e gerar o token com o `criar_token` de `src/core/security.py`.
- Usuário **desativado nunca recebe token** (403), mesmo com a senha correta.
- O JWT deve carregar, no mínimo, o id do usuário (`sub`) e a expiração (`exp`).

> **Ajuste no front (pendente):** hoje o mock devolve `{ token, usuario }`, mas o Backend devolve
> `access_token`. Ao ligar no backend real, `AuthContext.login` deve guardar `resposta.accessToken`
> (o client converte para camelCase) como `token`.

---

## 2. `PUT /usuarios/{id}` — "Editar informações"

Rota **que já existe** e é a mesma da tela de Usuários; aqui a pessoa edita o próprio cadastro.

**O que o front envia** (corpo parcial; só vai o que mudou)

```json
{ "nome": "Gabriela Lima", "email": "novo@exemplo.org", "senha": "NovaSenha1" }
```

**O que o front espera receber — `200`**: o `UsuarioResponse` atualizado (sem senha). O front usa a resposta
para atualizar nome e e-mail do menu do usuário sem exigir novo login.

**Erros que o front trata**

| Código | Quando |
|--------|--------|
| `400` | e-mail já usado por outro usuário |
| `404` | usuário não existe |
| `422` | campo inválido; senha fora da regra (8+ caracteres, maiúscula, minúscula e número) |

**Regra de autorização desejada (junto com o item 4):** só o próprio usuário (ou um administrador, se
vier a existir esse papel) pode editar `/usuarios/{id}`. Hoje, sem autenticação, qualquer um pode.

---

## 3. `GET /usuarios/me` (opcional)

Devolve o usuário dono do token enviado.

**O que o front envia:** apenas o cabeçalho `Authorization: Bearer <access_token>`, sem corpo.

**O que o front espera receber — `200`:** `UsuarioResponse` do usuário atual.

**Erros:** `401` token ausente, inválido ou expirado; `403` usuário passou a `INATIVO` depois de entrar.

**Para que serve:** hoje o front guarda o `usuario` devolvido pelo `/login` e não revalida. Com esta rota,
ao abrir o app (F5) o front confirma que a sessão ainda vale — e **derruba quem foi desativado depois de
entrar**, o que o `/login` sozinho não cobre.

---

## 4. Autorização nas demais rotas

Hoje todas as rotas (financiadores, projetos, rubricas, deduções, metas, etapas, produtos, usuários,
limiares, logs…) são abertas: o front só **esconde** as telas sem sessão, a API continua aceitando quem a
chamar direto. Para a proteção valer de verdade:

**O que o front passará a enviar em toda requisição (exceto `/login` e `/health`)**

```
Authorization: Bearer <access_token>
```

**O que o Backend deve fazer**
- Criar uma dependência `usuario_atual` que lê o cabeçalho, valida o JWT (`decodificar_token`), busca o
  usuário e exige `status == ATIVO`.
- Aplicá-la nos routers (ou como dependência global, liberando só `/login` e `/health`).

**Respostas esperadas pelo front**

| Código | Quando | O que o front faz |
|--------|--------|-------------------|
| `401` | sem token, token inválido ou expirado | apaga a sessão e leva ao `/login` (a implementar) |
| `403` | token válido, mas usuário inativo (ou sem permissão para aquela ação) | mostra o `detail` |

**Papéis/permissões:** o modelo de usuário atual só tem `nome`, `email`, `status` e senha — **não há perfil
(admin/leitor) no Backend**. A autorização, por ora, é "autenticado e ATIVO". Se o negócio exigir perfis
(por exemplo, só administrador cria/inativa usuários), é preciso definir o campo `perfil` e as regras por
rota antes de implementar; o front hoje não distingue papéis.

> **Ajustes no front (pendentes, após o item 4 existir):**
> 1. `src/api/client.js` enviar `Authorization: Bearer` quando houver sessão (hoje nenhuma chamada envia).
> 2. Tratar `401` fora do `/login`: limpar a sessão e redirecionar ao login, guardando a tela de origem.
> 3. Opcionalmente, chamar `GET /usuarios/me` ao carregar o app.

---

## Fluxo completo esperado

1. Usuário abre qualquer URL sem sessão → o front redireciona a `/login` (já feito).
2. `POST /login` → recebe `access_token` + `usuario`; o front guarda em `localStorage` e volta à tela pedida.
3. Telas fazem as chamadas normais com `Authorization: Bearer …` (item 4).
4. "Editar informações" → `PUT /usuarios/{id}` com o token.
5. "Sair" → o front apaga a sessão e o cache; não há chamada ao Backend.
6. Se o token expirar ou o usuário for desativado → `401`/`403` → o front derruba a sessão e volta ao login.

## Checklist para o Backend

- [ ] `POST /login` (`UsuarioLogin` → `TokenResponse`): 401 credenciais erradas, 403 usuário inativo.
- [ ] Confirmar `PUT /usuarios/{id}`: 400 e-mail duplicado, 422 senha inválida, resposta sem senha.
- [ ] `Depends(usuario_atual)` nas rotas (exceto `/login` e `/health`), com 401/403 conforme a tabela acima.
- [ ] (Opcional) `GET /usuarios/me`.
- [ ] Definir expiração do token (e se haverá refresh) — o front hoje não renova a sessão.
- [ ] Decidir se existirão perfis/permissões e, se sim, quais rotas cada um acessa.
- [ ] "Esqueci a senha": definir a regra de negócio (o front hoje só mostra um aviso).

## O que o front já faz (mock)

- `servicos.auth.login(email, senha)` → `POST /login`.
- `AuthContext` (`src/context/AuthContext.jsx`) guarda `{ token, usuario }` no `localStorage` e expõe
  `login`/`logout`/`atualizarUsuario`.
- **A primeira tela é o login e as rotas do app exigem sessão** (`ExigeLogin`): sem ela, qualquer URL,
  inclusive as desconhecidas, leva a `/login`, e depois de entrar a pessoa volta à tela que pediu
  (`state.de`). É só uma guarda de interface: o Backend ainda não valida token, então a API continua aberta
  a quem a chamar direto.
- "Sair" apaga a sessão e o cache de consultas e leva ao login.
- "Editar informações" usa `PUT /usuarios/{id}` para nome, e-mail e senha, validando no front com as regras
  do formulário de usuário (`FORM_SPECS.usuario`); a mensagem diz tudo o que falta da senha de uma vez.
- "Esqueci a senha" não chama nada: a regra de negócio não foi definida, o botão só mostra um aviso.
- `npm run validar-backend` e `npm run contrato` seguem valendo para os formulários existentes; login e
  editar perfil são telas próprias, fora de `FORM_SPECS`/`PaginaFormulario.jsx`.
