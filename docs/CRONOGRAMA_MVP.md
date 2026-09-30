# Cronograma do MVP integrado (quarta a sexta)

## Context
Entrega do MVP na **sexta**, com o front falando com a API real. Você cuida do front; um colega cuida do backend. Hoje é quarta. O backend ainda não tem `routers/` nem `services/` (HEAD a02068e: só modelos, schemas e `core/`), então **tudo depende de o colega entregar os CRUDs até quinta ao meio-dia**. O front já está pronto para receber a API (service layer, 10 formulários, testes, CI, build que bloqueia mocks), falta só o backend existir e a troca de `VITE_USE_MOCKS`.

## Corte do MVP (o que entra)
- **Entra (P0):** financiadores, projetos, rubricas, deduções (criar/listar/editar/excluir) e limiares.
- **Entra se der tempo (P1):** metas, etapas e produtos, usuários, dashboard com números reais.
- **Fica de fora:** Gantt (continua escondido), auditoria, exportação por API (usa a reserva local), escopos do Dashboard, marcar alerta como lido no servidor.
- **Autenticação:** decisão até quarta à noite (ver riscos). Sem ela, o MVP só pode ser mostrado em rede restrita/local, nunca publicado.

## Quarta (hoje): alinhar contrato e preparar a troca
**Você (front):**
1. Mandar ao colega `docs/CONTRATO_API.md` e `docs/VALIDACAO_BACKEND.md`, com a lista de pedidos da ordem abaixo (prazo: quinta 12h).
2. Fechar com ele os caminhos e o `PATCH`: D2. Anotar o que mudar em `src/api/servicos.js`.
3. Combinar o mínimo por rota: lista (paginada ou array), `GET /{id}`, `POST`, `PATCH`, `DELETE`, `422` no formato do FastAPI e `409` para exclusão recusada.
4. Preparar o ambiente local: backend rodando (banco + `alembic upgrade head`), `.env` com `VITE_USE_MOCKS=false` e `VITE_API_URL`.
5. Proxy de dev no Vite (QUAL-09) se o CORS atrapalhar; manter `npm test` verde.
6. Decidir a hospedagem do MVP (D7) e se a entrega será local/rede restrita ou publicada.

**Colega (backend), ordem de prioridade:**
1. CRUD de **financiadores** e **projetos** (routers + services).
2. Corrigir `ProdutoCreate` (tirar `projeto_id`, `meta_id` obrigatório) e `numero` opcional em Meta/Etapa.
3. CRUD de **rubricas**, **deduções** e **limiares**.
4. CORS expondo `Content-Disposition`; seed com dados de exemplo.

## Quinta: integrar
| Horário | Quem | O quê |
|---|---|---|
| Manhã | Colega | Entregar financiadores e projetos (primeiro marco) e avisar assim que subir |
| Manhã | Você | Com cada recurso que subir: ajustar `servicos.js`, rodar `npm run validar-backend`, testar na tela (criar, listar, editar, excluir) |
| 12h | Ambos | **Checkpoint 1:** rubricas, deduções e limiares no ar? Se só financiadores/projetos: MVP reduzido a eles |
| Tarde | Colega | Metas, etapas, produtos, usuários; resumo de consumo/saldo e `GET /dashboard` se houver tempo |
| Tarde | Você | Corrigir divergências de contrato, mensagens de erro 422/409 nas telas, estados vazios e de erro; ajustar testes que assumem mocks |
| 16h | Ambos | **Checkpoint 2 (corte final):** o que não estiver funcionando fica escondido atrás de flag ou sai do menu |
| Noite | Você | Rodar contra a API: `npm test`, `npm run lint`, `npm run build` (com `VITE_USE_MOCKS=false`), roteiro manual completo |

## Sexta: fechar e entregar
1. **Manhã:** roteiro de demonstração ponta a ponta (financiador → projeto → rubrica → dedução → saldo) contra a API real; corrigir só bugs bloqueantes, sem funcionalidade nova.
2. **Antes do meio-dia:** `npm run build` de produção, conferir o redirect com F5 numa rota interna, definir `VITE_API_URL` de produção.
3. **Tarde:** publicar (ou entregar local), atualizar `README.md` e `docs/TODO.md` com o que ficou fora, e commits em Conventional Commits.
4. **Reserva:** se a integração falhar, entregar o modo demonstração (`VITE_PERMITIR_MOCKS_EM_PRODUCAO=true`) avisando que são dados fictícios.

## Riscos e plano B
- **Backend atrasar (maior risco):** os routers existem só no papel hoje. Se às **quinta 12h** nenhum recurso tiver subido, ativar o plano B: demo com mocks (já funciona) e integração parcial depois. Decidir isso na quinta ao meio-dia, não na sexta.
- **Sem autenticação:** a API fica aberta. Opções: (a) MVP só em rede local/restrita; (b) colega entrega `POST /auth/login` mínimo na quinta e você reativa o login (AUTH-02..06, cerca de meio dia). Recomendo (a), porque (b) compete com os CRUDs.
- **Divergências de contrato:** cada uma vira um 422 ou um campo vazio. Mitigação: `validar-backend` a cada recurso novo.
- **Números de gestão ("—"):** sem o resumo de consumo/saldo, as telas de projeto mostram traço. Aceitável no MVP, se avisado na demonstração.

## Arquivos críticos
`src/api/servicos.js` (único lugar com as URLs), `src/api/client.js` (formato snake/camel, paginação, erros), `src/forms/formSpecs.js` (campos e limites), `.env` (`VITE_USE_MOCKS`, `VITE_API_URL`), `scripts/validar-backend.mjs`, `docs/CONTRATO_API.md`.

## Verificação
`npm test` (150 testes), `npm run lint`, `npm run build` com `VITE_USE_MOCKS=false`, `npm run validar-backend` (meta: 0 erros), e o roteiro manual contra a API real: criar, listar, editar e excluir cada recurso do corte, com um erro 422 e uma exclusão recusada (409) conferidos na tela.
