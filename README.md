# INTEGRABIO (Front-end)

Front-end do INTEGRABIO, sistema de gestão física e financeira de convênios/TEDs de pesquisa. Construído com React + Vite + Tailwind CSS + TanStack Query; testado com Vitest e Testing Library.

Novo no projeto? Veja [ESTRUTURA.md](./ESTRUTURA.md) para um guia de cada pasta e arquivo do repositório.

## Rodando localmente

```bash
npm install
cp .env.example .env   # no Windows: copy .env.example .env
npm run dev
```

Abre em `http://localhost:3000`. Com `VITE_USE_MOCKS=true` (o padrão do `.env.example`) o app roda **sem backend**, com dados fictícios em memória; não há login: o app abre direto na tela inicial (autenticação será implementada depois; veja [`docs/TODO.md`](./docs/TODO.md)).

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `VITE_API_URL` | URL base da API. Em dev, sem ela, usa `http://localhost:8080`. **Em produção é obrigatória** (definida no momento do `npm run build`). |
| `VITE_USE_MOCKS` | `true` usa os dados fictícios de `src/api/mock`; `false` (ou ausente) fala com a API de verdade. |
| `VITE_API_CASE` | `snake` (padrão) ou `camel`: formato das chaves JSON da API. O front usa camelCase e converte sozinho. |
| `VITE_RECURSO_GANTT` | `true` reativa a página Cronograma Gantt, que está **escondida por enquanto** (some do menu e `/cronograma` redireciona para o início). Precisa de novo build. |
| `VITE_PERMITIR_MOCKS_EM_PRODUCAO` | `npm run build` **falha** se `VITE_USE_MOCKS=true`, para não publicar dados fictícios sem querer. Defina `true` só para uma demonstração de propósito. |
| `VITE_MOCK_LATENCIA_MS` | Só para o backend falso: atraso simulado das respostas (padrão 300 ms). |

## Conectando ao backend

1. Coloque `VITE_USE_MOCKS=false` e a `VITE_API_URL` da API no `.env`.
2. Rode `npm run validar-backend`: ele lê o repositório do backend (pasta vizinha `../SIGPRO---Backend`, ou `BACKEND_PATH`) e confere enums, campos, obrigatoriedade e limites de cada formulário contra os schemas Pydantic. Deve dar **0 erros**.
3. Confira as rotas em [`src/api/servicos.js`](./src/api/servicos.js), o único arquivo que conhece as URLs. O que o backend **já define** (schemas e modelos): `GET /health` e os campos/enums de cada recurso. O que ainda é **suposição** (o backend não tem routers): as coleções `financiadores`, `projetos`, `rubricas`, `deducoes`, `metas`, `etapas`, `produtos`, `usuarios` e `limiares` (`GET/POST /x`, `GET/PATCH/DELETE /x/{id}`), `GET /alertas`, `GET /dashboard` e `GET /usuarios/exportar?formato=csv`. Listas podem vir em array ou paginadas (`items/pages`). Os escopos (abas do Dashboard) são **estáticos**: o front só lê `GET /escopos` (não há tela para criar, editar ou excluir), com `escopo_id` no projeto e `GET /dashboard?escopo_id=`; sem a rota, ele só não mostra as abas.
4. Erros de validação no formato do FastAPI (`422` com `detail: [{ loc, msg }]`) aparecem sob o campo certo do formulário; recusas de exclusão (`409`) aparecem no diálogo de confirmação.
5. O CORS do backend precisa liberar a origem do front (o `.env.example` dele já libera `localhost:3000`, `5173` e `8080`; ao publicar, inclua a origem de produção) e expor o header `Content-Disposition` para o download de arquivos.
6. O que o backend precisa ajustar ou entregar, e o que o front já corrigiu: [`docs/VALIDACAO_BACKEND.md`](./docs/VALIDACAO_BACKEND.md).
7. Enquanto a autenticação não volta, o backend não pode exigir token nas rotas usadas pelo front, e a API fica aberta a quem a alcançar: não publique assim (veja [`docs/TODO.md`](./docs/TODO.md)).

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
