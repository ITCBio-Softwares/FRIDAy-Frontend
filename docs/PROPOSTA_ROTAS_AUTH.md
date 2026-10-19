# Proposta de rotas — login e sessão

O front ganhou uma página de login, um menu do usuário (editar informações, trocar senha, sair) no topo —
ver branch `auth-login`. **Nenhuma rota de autenticação existe no backend ainda**: hoje roda só contra o
backend falso (`src/api/mock/handler.js`). Nomes em `snake_case` na API (o `src/api/client.js` converte
de/para `camelCase`).

## O que o backend já tem (achado ao investigar, não precisa criar)

- `src/schemas/usuario_schema.py`: os schemas `UsuarioLogin` (`email`, `senha`) e `TokenResponse`
  (`access_token`, `token_type`, `usuario`) **já existem**, mas não são usados por nenhum router.
- `src/core/security.py`: `hash_password`/`verify_password` (bcrypt) e `criar`/`decodificar` de JWT **já
  existem**, prontos pra usar — é só faltar o router e o service que os ligam.
- `UsuarioUpdate.senha` já existe e já valida o formato (`validar_formato_senha`): a troca de senha do
  "Editar informações" já funciona contra `PUT /usuarios/{id}` sem precisar de rota nova.

## O que falta

### `POST /login`
Corpo: `UsuarioLogin` (`email`, `senha`). Busca o usuário pelo e-mail, confere a senha com
`verify_password`, confere `status == ATIVO`, e devolve `TokenResponse` (chama `criar_token` de
`security.py`). Erros: **401** e-mail ou senha incorretos (mesma mensagem pros dois casos, pra não revelar
se o e-mail existe); **403** usuário com `status != ATIVO` (só depois de confirmar a senha certa).

### Autenticação nas demais rotas
Hoje todas as rotas são abertas (sem `Depends` de autenticação) — decisão já registrada no front
(`CLAUDE.md`: "autenticação será discutida depois do MVP"). Quando for a hora, um
`Depends(usuario_atual)` que decodifica o JWT do header `Authorization: Bearer` dá pra reaproveitar o
`decodificar_token` que já existe em `security.py`.

### `GET /usuarios/me` (opcional, mais simples que decodificar o token no front)
Devolve o `UsuarioResponse` do usuário do token atual — hoje o front guarda o `usuario` que o `/login`
devolveu e usa ele direto; essa rota só passa a fazer falta se o token puder expirar enquanto a pessoa
usa o app e for preciso revalidar.

## O que o front já faz (mock)

- `servicos.auth.login(email, senha)` → `POST /login`.
- `AuthContext` (`src/context/AuthContext.jsx`) guarda `{ token, usuario }` no `localStorage`, expõe
  `login`/`logout`/`atualizarUsuario`.
- Rotas de dentro do app (`AppLayout`) exigem sessão — sem ela, redireciona pra `/login`.
- "Editar informações" usa `PUT /usuarios/{id}` (rota que já existe de verdade) pra nome, e-mail e senha.
- "Esqueci a senha" não chama nada: a regra de negócio não foi definida, o botão só mostra um aviso.

## Checklist de conformidade

Como nas outras propostas (`PROPOSTA_ROTAS_FINANCEIRO.md`, `PROPOSTA_ROTAS_GRAFICOS.md`): quando `POST
/login` existir de verdade, `npm run validar-backend` e `npm run contrato` continuam valendo pros
formulários existentes (login e editar perfil não passam por `FORM_SPECS`/`PaginaFormulario.jsx` — são
telas próprias, fora desse mecanismo).
