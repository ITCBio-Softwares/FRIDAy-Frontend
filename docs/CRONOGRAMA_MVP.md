# Cronograma do MVP integrado (quinta e sexta)

Atualizado em 01/10/2026 (quinta). Entrega do MVP na **sexta**, com o front falando com a API real. A Gabriela cuida do front; um colega, do backend.

## Onde estamos

- **Backend (`8185786`):** já tem routers, services e repositórios de usuários, financiadores, projetos, rubricas, deduções, metas, etapas, produtos, alertas e logs. O front foi alinhado a eles (`PUT`, `skip`/`limit`, inativação, instituição do projeto, produto com projeto, senha). Detalhes em [`VALIDACAO_BACKEND.md`](./VALIDACAO_BACKEND.md).
- **Front:** 180 testes passando; `npm run validar-backend` com 0 erros. **Ainda não foi testado contra a API rodando**: o roteiro de aceite de `VALIDACAO_BACKEND.md` é o que falta.
- **Fora do ar no backend:** `/limiares`, `GET /dashboard`, `GET /usuarios/exportar`, números calculados (consumo, saldo, semáforo) e autenticação. O front tem reserva para o dashboard e o CSV; limiares ficam escondidos.

## Corte do MVP

- **Entra:** financiadores, projetos (com instituição), rubricas, deduções, metas, etapas, produtos e usuários (criar, listar, editar e excluir/inativar), troca de status de produto e de usuário, alertas (leitura), dashboard calculado no front.
- **Entra só em leitura:** limiares (os 4 padrão do projeto aparecem na tela do projeto).
- **Fica de fora:** Gantt (escondido), auditoria (`/logs` existe, falta a tela), marcar alerta como lido no servidor (precisa de autenticação), exportação por API (o front gera o CSV), relatórios em Excel.
- **Autenticação:** não existe nos dois lados. O MVP só pode ser mostrado em rede local ou restrita, **nunca publicado**.

## Quinta (hoje)

| Quando | Quem | O quê |
|---|---|---|
| Manhã | Gabriela | Subir o backend (`uv run alembic upgrade head`, seed opcional, `uv run uvicorn src.main:app --reload --port 8080`), ligar o front (`VITE_USE_MOCKS=false`, `VITE_API_URL=http://localhost:8080`) e rodar o **roteiro de aceite** de `VALIDACAO_BACKEND.md`. Anotar o que falhar. |
| Manhã | Colega | Fazer o **router de limiares** (BACK-12, os schemas e o repositório já existem) e o `numero` opcional em meta e etapa (BACK-03). |
| 12h | Ambos | **Checkpoint 1:** o roteiro de aceite passa? O que falhar vira ajuste no front (se for contrato) ou pedido ao backend (se for regra). |
| Tarde | Colega | Consumo, saldo, executado e semáforo em `RubricaResponse` e `ProjetoResponse` (BACK-04) e a inativação coerente (BACK-13); `GET /dashboard` se sobrar tempo. |
| Tarde | Gabriela | Corrigir divergências achadas no teste real; quando o router de limiares subir, reativar com `VITE_RECURSO_LIMIARES=true` e rodar o teste do formulário; ligar consumo e saldo quando existirem (FE-07). |
| 16h | Ambos | **Checkpoint 2 (corte final):** o que não estiver funcionando fica escondido atrás de flag ou sai do menu. |
| Noite | Gabriela | `npm test`, `npm run lint`, `npm run build` (com `VITE_USE_MOCKS=false`), roteiro de aceite completo. |

## Sexta

1. **Manhã:** demonstração ponta a ponta (financiador → projeto → rubrica → dedução → saldo; meta → etapa → produto) contra a API real; corrigir só bugs bloqueantes, sem funcionalidade nova.
2. **Antes do meio-dia:** `npm run build` de produção, conferir o redirect com F5 numa rota interna e definir a `VITE_API_URL`.
3. **Tarde:** entregar (local ou rede restrita), atualizar `README.md` e `docs/TODO.md` com o que ficou fora, commits em Conventional Commits.
4. **Reserva:** se a integração falhar, entregar o modo demonstração (`VITE_USE_MOCKS=true` e `VITE_PERMITIR_MOCKS_EM_PRODUCAO=true`), avisando que são dados fictícios.

## Riscos e plano B

- **Nenhum teste real ainda:** o backend falso imita o código lido do backend, mas não é o backend. O primeiro teste real pode revelar diferenças de formato; por isso o roteiro roda hoje cedo.
- **Sem autenticação:** a API fica aberta. Mostrar só em rede local ou restrita. Reativar o login (AUTH-02 a AUTH-06) leva cerca de meio dia no front e depende de `POST /auth/login` no backend.
- **Números de gestão ("—"):** sem o resumo de consumo e saldo, as telas de projeto mostram traço. Aceitável no MVP, se avisado na demonstração.
- **Inativação:** um financiador com projeto "excluído" fica preso (BACK-13) e o nome de um projeto excluído não pode ser reutilizado. Avisar quem for usar.
