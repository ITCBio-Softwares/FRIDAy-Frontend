# INTEGRABIO (Front-end)

Front-end do INTEGRABIO, sistema de gestão física e financeira de convênios/TEDs de pesquisa. Construído com React + Vite + Tailwind CSS + TanStack Query; testado com Vitest e Testing Library.

Novo no projeto? Veja [ESTRUTURA.md](./ESTRUTURA.md) para um guia de cada pasta e arquivo do repositório.

## Rodando localmente

```bash
npm install
npm run dev:mock   # sem backend, com dados fictícios (usa o .env.mock)
# ou, com o backend de pé em http://localhost:8080 (o .env já aponta para ele):
npm run dev
```

Abre em `http://localhost:3000`. O `.env` é versionado (sem segredos); ajustes só da sua máquina vão em `.env.local`, que o Git ignora. Com `npm run dev:mock` (ou `VITE_USE_MOCKS=true`) o app roda **sem backend**, com dados fictícios em memória; não há login: o app abre direto na tela inicial (autenticação será implementada depois; veja [`docs/TODO.md`](./docs/TODO.md)).

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `VITE_API_URL` | URL base da API. Em dev, sem ela, usa `http://localhost:8080`. **Em produção é obrigatória** (definida no momento do `npm run build`). |
| `VITE_USE_MOCKS` | `true` usa os dados fictícios de `src/api/mock`; `false` (ou ausente) fala com a API de verdade. |
| `VITE_API_CASE` | `snake` (padrão) ou `camel`: formato das chaves JSON da API. O front usa camelCase e converte sozinho. |
| `VITE_RECURSO_LIMIARES` | `true` reativa os formulários de limiar de alerta (criar e editar), **escondidos** porque o backend ainda não tem o router de limiares. Precisa de novo build. |
| `VITE_RECURSO_GANTT` | `true` reativa a página Cronograma Gantt, que está **escondida por enquanto** (some do menu e `/cronograma` redireciona para o início). Precisa de novo build. |
| `VITE_PERMITIR_MOCKS_EM_PRODUCAO` | `npm run build` **falha** se `VITE_USE_MOCKS=true`, para não publicar dados fictícios sem querer. Defina `true` só para uma demonstração de propósito. |
| `VITE_MOCK_LATENCIA_MS` | Só para o backend falso: atraso simulado das respostas (padrão 300 ms). |

## Conectando ao backend

1. Coloque `VITE_USE_MOCKS=false` e a `VITE_API_URL` da API no `.env`.
2. Suba o backend (`uv run alembic upgrade head` e `uv run uvicorn src.main:app --reload --port 8080`) e rode `npm run validar-backend`: ele lê o repositório do backend (pasta vizinha `../SIGPRO---Backend`, ou `BACKEND_PATH`) e confere enums, campos, obrigatoriedade e limites de cada formulário contra os schemas Pydantic. Deve dar **0 erros**.
3. Confira as rotas em [`src/api/servicos.js`](./src/api/servicos.js), o único arquivo que conhece as URLs. O backend **já tem** routers para `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios`, `alertas` e `logs` (`GET/POST /x`, `GET/PUT/DELETE /x/{id}`; as listas são arrays com `?skip=&limit=`; excluir **inativa** projetos, financiadores, rubricas, deduções e produtos). **Ainda não existem**: `/limiares` (as telas de limiar ficam escondidas), `GET /dashboard` (o front calcula os números) e `GET /usuarios/exportar` (o front gera o CSV). As abas do Dashboard são a **instituição** do projeto (`ITCBIO` ou `UFPE`).
4. Erros de validação no formato do FastAPI (`422` com `detail: [{ loc, msg }]`) aparecem sob o campo certo do formulário; recusas de exclusão (`409`) aparecem no diálogo de confirmação.
5. O CORS do backend precisa liberar a origem do front (o `.env.example` dele já libera `localhost:3000`, `5173` e `8080`; ao publicar, inclua a origem de produção) e expor o header `Content-Disposition` para o download de arquivos.
6. O que o backend ainda precisa entregar (em ordem de urgência) e o roteiro de aceite contra a API rodando: [`docs/TODO.md`](./docs/TODO.md), seções 2 e 7.
7. A guarda de login do front só controla o que a tela mostra. Enquanto o Backend não exigir token nas rotas, o backend não pode exigir token nas rotas usadas pelo front, e a API fica aberta a quem a alcançar: não publique assim (veja [`docs/TODO.md`](./docs/TODO.md)).

## Deploy

O app é uma **SPA**: uma única página (`index.html`) e as rotas (`/dashboard`, `/projetos/p1`, `/financiadores/novo`...) são resolvidas no navegador pelo React Router. Por isso a hospedagem precisa **devolver o `index.html` para qualquer caminho que não seja um arquivo**; sem isso, dar F5 numa rota devolve 404.

A configuração de redirect já está pronta para as hospedagens mais comuns:

| Hospedagem | Arquivo | Observação |
|---|---|---|
| Netlify, Cloudflare Pages | [`public/_redirects`](./public/_redirects) | Copiado para o `dist/` pelo build. |
| Apache, **Hostgator**, cPanel | [`public/.htaccess`](./public/.htaccess) | Copiado para o `dist/`; precisa estar na pasta pública do site e o `mod_rewrite` ativo. |
| Vercel | [`vercel.json`](./vercel.json) | Na raiz do projeto. |
| Nginx, VPS, Docker | [`deploy/nginx.conf.example`](./deploy/nginx.conf.example) | Exemplo para copiar e ajustar (`server_name`, `root`); também define o cache dos assets. |

Passos: `npm run build` (com `VITE_API_URL` da API de produção e `VITE_USE_MOCKS` desligado) e publicar o **conteúdo** da pasta `dist/`. O app espera ficar na **raiz** do domínio (`/`); publicar em uma subpasta ainda não é suportado (veja `docs/TODO.md`, QUAL-10). Depois de publicar, abra uma rota interna (ex.: `/projetos`) e dê F5 para conferir o redirect.

## O que falta

Veja [`docs/TODO.md`](./docs/TODO.md) (funcionalidades a adicionar ou modificar, com dependências) e [`docs/DIAGNOSTICO.md`](./docs/DIAGNOSTICO.md) (estado atual).

## Outros comandos

- `npm run build` — gera a versão de produção em `dist/`
- `npm run preview` — serve a versão de produção localmente, para conferir antes de publicar
- `npm run lint` — roda o linter (`oxlint`)
- `npm test` — roda os testes automatizados (Vitest + Testing Library); `npm run test:watch` roda em modo contínuo. Usam o backend falso e não precisam de rede nem do backend.
- `npm run validar-backend` — confere o front contra os enums, schemas e modelos do repositório do backend (só leitura) e lista o que diverge
- `npm run contrato` — regenera [`docs/CONTRATO_API.md`](./docs/CONTRATO_API.md), com o que cada formulário envia ao backend (campos, tipos, obrigatoriedade, valores de enum). Entregue esse arquivo à equipe do backend e rode de novo sempre que mudar um formulário.
