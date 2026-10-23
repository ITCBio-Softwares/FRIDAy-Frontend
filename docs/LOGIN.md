# Rotas pedidas ao Backend — login e autorização

Campos em `snake_case`. O Backend já tem os schemas `UsuarioLogin` e `TokenResponse` e as funções de
bcrypt/JWT em `src/core/security.py`, mas nenhum router os usa. Hoje o front roda só contra o mock.

## 1. Entrar

`POST /login` (rota pública, junto com `GET /health`)

**Recebe:**

```json
{
  "email": "gabriela@exemplo.org",
  "senha": "Senha123"
}
```

**Devolve** `200`: o token e o usuário, sem senha nem hash.

```json
{
  "access_token": "jwt",
  "token_type": "bearer",
  "usuario": {
    "id": "uuid",
    "nome": "Gabriela Lima",
    "email": "gabriela@exemplo.org",
    "status": "ATIVO"
  }
}
```

Erros (`detail` em português, o front mostra o texto na tela):

- `401` e-mail inexistente **ou** senha errada, com a mesma mensagem: `E-mail ou senha incorretos.`;
- `403` senha certa, mas `status` diferente de `ATIVO`: `Este usuário está inativo. Fale com um administrador.`
  (só depois de conferir a senha; usuário desativado nunca recebe token);
- `422` corpo inválido.

O e-mail não diferencia maiúsculas de minúsculas. O JWT leva o id do usuário (`sub`) e a expiração (`exp`).

## 2. Editar informações

`PUT /usuarios/{id}` (a rota já existe; aqui a pessoa edita o próprio cadastro)

**Recebe:** corpo parcial, só o que mudou.

```json
{
  "nome": "Gabriela Lima",
  "email": "novo@exemplo.org",
  "senha": "NovaSenha1"
}
```

**Devolve** `200`: o usuário atualizado, sem senha (o front atualiza nome e e-mail do menu com isso).

```json
{
  "id": "uuid",
  "nome": "Gabriela Lima",
  "email": "novo@exemplo.org",
  "status": "ATIVO"
}
```

Erros: `400` e-mail já usado por outro usuário; `404` usuário não existe; `422` campo inválido ou senha fora da
regra (8+ caracteres, maiúscula, minúscula e número).

## 3. Dados do usuário logado

`GET /usuarios/me` (opcional)

**Recebe:** só o cabeçalho `Authorization: Bearer <access_token>`.

**Devolve** `200`: o usuário dono do token.

```json
{
  "id": "uuid",
  "nome": "Gabriela Lima",
  "email": "gabriela@exemplo.org",
  "status": "ATIVO"
}
```

Erros: `401` token ausente, inválido ou expirado; `403` usuário desativado depois de entrar.

Serve para revalidar a sessão ao abrir o app e derrubar quem foi desativado depois do login, o que o
`POST /login` sozinho não cobre.

## 4. Exigir o token nas demais rotas

Todas as rotas, exceto `POST /login` e `GET /health`.

**Recebe:** em toda requisição, o cabeçalho:

```
Authorization: Bearer <access_token>
```

**Devolve:** o mesmo de hoje quando o token vale. Sem ele:

- `401` sem token, token inválido ou expirado (o front apaga a sessão e volta ao login);
- `403` usuário desativado, ou sem permissão para a ação (o front mostra o `detail`).

Faltam no Backend hoje:

- uma dependência `usuario_atual` (decodifica o JWT, busca o usuário e exige `status = ATIVO`) aplicada nos
  routers;
- só o próprio usuário (ou um administrador) editar `/usuarios/{id}`;
- perfis: o usuário só tem `nome`, `email`, `status` e senha. Sem campo de perfil, a autorização é "autenticado
  e ATIVO". Se for preciso admin/leitor, é preciso definir o campo e as regras por rota.

## No front

- "Sair" não tem rota: o front apaga a sessão e o cache.
- "Esqueci a senha" não chama nada (regra de negócio não definida).
- Hoje o mock devolve `{ token, usuario }`; ao ligar no Backend real, o front passa a ler `access_token`.
- O `client.js` ainda não envia `Authorization`; passa a enviar quando o item 4 existir.
