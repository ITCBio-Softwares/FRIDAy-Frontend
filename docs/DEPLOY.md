# Deploy no Render

O Frontend é um site estático (Vite). O Backend (FastAPI) e o banco (PostgreSQL) ficam no repositório do Backend. O `render.yaml` da raiz deste repositório declara só o Frontend.

```
Navegador ──► friday-frontend (Static Site)  ──► friday-backend (Web Service) ──► PostgreSQL
              este repositório                     repositório do Backend
```

## 1. Publicar o Frontend
1. No Render: **New → Blueprint** e escolha este repositório (branch com o `render.yaml`).
2. Quando pedir `VITE_API_URL`, informe o endereço do Backend, **sem barra no final**, por exemplo `https://friday-backend.onrender.com`.
3. Confirme. O Render roda `npm ci && npm run build` e publica a pasta `dist`.

O endereço do site sai como `https://friday-frontend.onrender.com` (se o nome estiver livre; senão o Render acrescenta um sufixo). **Copie esse endereço**: o Backend precisa dele (item 3).

## 2. Variáveis do Frontend
| Variável | Valor | Observação |
|---|---|---|
| `VITE_API_URL` | endereço do Backend | Lida **na hora do build**. Mudou? Faça um novo deploy (**Manual Deploy → Clear build cache & deploy**). |
| `VITE_USE_MOCKS` | `false` | Já definida no `render.yaml`. O build recusa `true`. |
| `NODE_VERSION` | (vem do `.nvmrc`) | O projeto exige Node ≥ 22.22.2; o Render lê o `.nvmrc`. |

As demais variáveis (`VITE_API_CASE`, recursos escondidos) vêm do `.env` versionado.

## 3. O que o Backend precisa (repassar ao responsável)
O Frontend só funciona se o Backend aceitar as chamadas dele:
1. **CORS:** `CORS_ORIGINS` deve conter o endereço do Frontend, no formato de lista JSON: `["https://friday-frontend.onrender.com"]`. Sem isto o navegador bloqueia todas as requisições.
2. **`FRONTEND_URL`:** o endereço do Frontend (usado nos links de redefinição de senha).
3. **Banco:** `DATABASE_URL` do PostgreSQL do Render e `alembic upgrade head` a cada deploy.
4. **`SECRET_KEY`** forte e **`MAIL_ENABLED=False`** em ambiente de treinamento (evita e-mails reais).
5. **Servidor:** `uvicorn src.main:app --host 0.0.0.0 --port $PORT`.

## 4. Conferir
1. Abra o endereço do Frontend: deve aparecer a tela de **login** (e não uma página em branco).
2. Entre com o usuário do Backend. Se aparecer "erro de conexão" ou falha de CORS no console do navegador, volte ao item 3.1.
3. Recarregue uma página interna (por exemplo `/projetos`): deve abrir normalmente (a regra de reescrita do `render.yaml` faz isso).

## 5. Cuidados
- **Plano gratuito:** o Backend "dorme" sem uso e a primeira chamada demora cerca de um minuto. Acorde-o antes de uma apresentação.
- **Dados:** use um banco só de treinamento. Nunca aponte para o banco de produção.
- **Senha do administrador:** troque a senha inicial do seed logo após o deploy.
