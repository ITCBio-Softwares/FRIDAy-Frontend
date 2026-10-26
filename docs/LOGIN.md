# Login e autorização — rotas do Backend usadas pelo Front

Campos em `snake_case` (o `src/api/client.js` converte). Tudo abaixo **já existe no Backend**
(`autenticacao_router.py`, `usuarios_router.py` e `obter_usuario_atual` em `core/security.py`) e o Front usa
em `servicos.auth` (`src/api/servicos.js`). Sem `VITE_USE_MOCKS`, nada é simulado: a sessão é a do Backend.

## Rotas

| Rota | Auth | Tela / uso no Front |
|---|---|---|
| `POST /login` | pública | Login (`pages/Login.jsx`) |
| `GET /usuarios/me` | Bearer | Revalida a sessão ao abrir o app (`context/AuthContext.jsx`) |
| `POST /auth/esqueci-senha` | pública | "Esqueci a senha" (`EsqueciSenhaModal.jsx`) |
| `POST /auth/redefinir-senha` | pública | `/redefinir-senha?token=` (`pages/RedefinirSenha.jsx`) |
| `POST /auth/primeiro-acesso` | Bearer | `/primeiro-acesso` (`pages/PrimeiroAcesso.jsx`) |
| `PUT /usuarios/{id}` | Bearer | "Editar informações" (`PerfilModal.jsx`) |
| demais rotas (exceto `/health`) | Bearer | `client.js` envia `Authorization: Bearer <token>` |

## Como o Front se comporta

- **Login:** envia `{ email, senha }`; guarda `token` (o JWT também vem em `access_token`) e `usuario` em
  `localStorage` (`sigpro_sessao`) e volta à tela que a pessoa pediu. `401` mostra "E-mail ou senha
  incorretos."; `403` mostra "Este usuário está inativo…" (usuário desativado nunca recebe token).
- **Token:** vai em toda chamada. Um `401` fora de `/login` e `/auth/esqueci-senha`/`/auth/redefinir-senha`
  significa sessão expirada: o Front apaga a sessão e leva ao login. Usuário desativado depois de entrar
  recebe `403` em `GET /usuarios/me` e perde a sessão.
- **Primeiro acesso:** o Backend deixa `ultimo_login_em` vazio até a pessoa definir a senha pessoal. Com ele
  vazio, qualquer tela leva a `/primeiro-acesso` (senha nova + confirmação, regra de senha do Backend: 8+,
  maiúscula, minúscula e número); depois volta à tela pedida.
- **Esqueci a senha:** o modal pede o e-mail e mostra a mensagem genérica do Backend (a mesma exista a conta
  ou não). O e-mail leva a `{FRONTEND_URL}/redefinir-senha?token=…`; `FRONTEND_URL` do Backend precisa ser a
  URL do Front (`http://localhost:3000` em desenvolvimento; o padrão do Backend é `:5173`).
- **Sair:** sem rota; o Front apaga a sessão e o cache de consultas.

## Atenção ao configurar

- CORS: o Backend libera `localhost`/`127.0.0.1` nas portas 3000, 5173 e 8080 (`CORS_ORIGINS`).
- `.env` do Front: `VITE_USE_MOCKS=false` e `VITE_API_URL` apontando para o Backend.
- Não existem perfis (admin/leitor): o usuário só tem `nome`, `email`, `status` e senha, então a autorização é
  "autenticado e ATIVO". Perfis dependem de uma decisão de negócio e de um campo novo no Backend.
- O e-mail só sai se `MAIL_ENABLED` e o SMTP estiverem configurados no Backend.

## Mock (só para testes e `npm run dev:mock`)

O backend falso (`src/api/mock/handler.js`) imita estas rotas, com o token `mock-token-<id>`, para a suíte de
testes rodar sem Backend. Contas e senhas: `docs/SENHAS_MOCK.md`.
