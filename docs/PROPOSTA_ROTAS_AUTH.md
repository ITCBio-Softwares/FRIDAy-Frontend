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
- **A primeira tela é o login e as rotas do app exigem sessão** (`ExigeLogin`): sem ela, qualquer URL, inclusive as desconhecidas, leva a `/login`, e depois de entrar a pessoa volta à tela que pediu (`state.de`). É só uma guarda de interface: o Backend ainda não valida token, então a API continua aberta a quem a chamar direto. O menu do usuário oferece "Editar informações" e "Sair".
- "Sair" apaga a sessão e o cache de consultas e leva ao login.
- "Editar informações" usa `PUT /usuarios/{id}` (rota que já existe de verdade) pra nome, e-mail e senha, e valida no front com as mesmas regras do formulário de usuário (`FORM_SPECS.usuario`): a senha precisa de 8+ caracteres, maiúscula, minúscula e número, e a mensagem diz tudo o que falta de uma vez.
- "Esqueci a senha" não chama nada: a regra de negócio não foi definida, o botão só mostra um aviso.

## Estado do Backend (clone em `d291dcd`)

Conferido de novo ao continuar a branch: `UsuarioLogin` e `TokenResponse` seguem sem router, e nenhum
`login`/`auth` existe em `src/routers`. O resto do Backend andou (Conta, lixeira, numeração automática), mas
nada disso muda esta proposta.

## Checklist para o Backend

- [ ] `POST /login` (corpo `UsuarioLogin`, resposta `TokenResponse`): 401 para e-mail ou senha errados (mesma
      mensagem), 403 para usuário inativo só depois de a senha conferir.
- [ ] `PUT /usuarios/{id}` já cobre "Editar informações" (nome, e-mail e senha); confirmar que o e-mail
      duplicado devolve 400 e a senha inválida 422, como o front espera.
- [ ] `Depends(usuario_atual)` nas demais rotas, para a API também exigir o token (hoje só o front esconde as telas) e,
      se for preciso revalidar a sessão ao abrir o app (usuário inativado depois de entrar), `GET /usuarios/me`.
- [ ] "Esqueci a senha": definir a regra de negócio (hoje o front só mostra "REGRA DE NEGÓCIO NÃO ESPECIFICADA").

## Checklist de conformidade

Como nas outras propostas (`PROPOSTA_ROTAS_FINANCEIRO.md`, `PROPOSTA_ROTAS_GRAFICOS.md`): quando `POST
/login` existir de verdade, `npm run validar-backend` e `npm run contrato` continuam valendo pros
formulários existentes (login e editar perfil não passam por `FORM_SPECS`/`PaginaFormulario.jsx` — são
telas próprias, fora desse mecanismo).
