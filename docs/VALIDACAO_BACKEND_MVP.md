# Validação front × backend: versão para o MVP (entrega na sexta)

Escrito para a equipe (front e backend). Versão completa, com o histórico de correções: [`VALIDACAO_BACKEND.md`](./VALIDACAO_BACKEND.md). Plano de dias: [`CRONOGRAMA_MVP.md`](./CRONOGRAMA_MVP.md). Campos de cada formulário: [`CONTRATO_API.md`](./CONTRATO_API.md). Como construir a camada de serviço: [`GUIA_CAMADA_DE_SERVICO.md`](./GUIA_CAMADA_DE_SERVICO.md).

**Situação em 30/09/2026.** O front está pronto e testado contra um backend falso. O backend (`SIGPRO---Backend`, commit `a02068e`) tem modelos, enums, schemas e migração, mas **não tem routers nem services**: `main.py` só expõe `/` e `/health`. Sem CRUDs no ar, não há MVP integrado. **Prazo para o backend: quinta, 12h** (checkpoint 1); corte final quinta 16h.

## 1. O que entra no MVP

| Prioridade | Recursos | Observação |
|---|---|---|
| **P0** (sem isso não há MVP) | `financiadores`, `projetos`, `rubricas`, `deducoes`, `limiares` | Criar, listar, editar e excluir. Entregar nesta ordem. |
| **P1** (se der tempo) | `metas`, `etapas`, `produtos`, `usuarios` | O front já tem as telas; sem eles, as abas de metas/produtos ficam vazias. |
| **Fora do MVP** | Gantt (escondido), auditoria, exportação de usuários por API (há reserva local), escopos do Dashboard, marcar alerta como lido no servidor | Não pedir ao backend agora. |

## 2. Correções obrigatórias no backend (bloqueiam o P0/P1)

1. **Routers + services** dos recursos acima. Caminhos que o front chama (único lugar para mudar: `src/api/servicos.js`):
   `GET/POST /{recurso}` e `GET/PATCH/DELETE /{recurso}/{id}`, com `recurso` em `financiadores`, `projetos`, `rubricas`, `deducoes`, `limiares`, `metas`, `etapas`, `produtos` e `usuarios` (usuários sem `DELETE`). Se o backend preferir outros caminhos ou `PUT`, avisar **hoje**: o front ajusta em minutos, mas precisa saber antes de quinta.
2. **`GET /projetos/{id}`** deve devolver também o `financiador` (objeto) e a lista de `limiares` (`ProjetoDetalhadoResponse`). A tela do projeto usa os dois.
3. **`ProdutoCreate`**: tirar `projeto_id` (o modelo não tem a coluna; hoje criar produto falha ao gravar) e tornar `meta_id` obrigatório. O front não envia `projeto_id`. *(P1)*
4. **`MetaCreate.numero` e `EtapaCreate.numero` opcionais** (a especificação diz que o serviço numera sozinho). Hoje o schema dá 422 se vier vazio. *(P1)*
5. **CORS**: o `.env.example` do backend já libera `localhost:3000` (o front em desenvolvimento), `5173` e `8080`; falta incluir a origem onde o MVP será mostrado, se não for local. `expose_headers=["Content-Disposition"]` é desejável, não bloqueia.

## 3. Regras de resposta que o front espera

| Situação | Resposta esperada |
|---|---|
| Criar / editar | Qualquer `2xx` com o registro completo (o front recarrega as listas) |
| Excluir | `204`. Se houver trava: `409` com `{ "detail": "texto legível" }` (o texto aparece no diálogo) |
| Validação | `422` no formato padrão do FastAPI (`detail: [{ loc: ["body","campo"], msg }]`); a mensagem aparece sob o campo |
| Outros erros | `{ "detail": "texto" }` |
| Listas | Array simples ou `{ items, total, page, size, pages }`; o front pede `?page=N&size=100` até acabar |
| Edição | `PATCH` com corpo parcial; campos opcionais apagados chegam como `null` |
| Datas e valores | Datas `AAAA-MM-DD` na entrada (aceita `DD/MM/AAAA` na saída); `Decimal` como texto é aceito |

Travas de exclusão desejadas (se não houver tempo, o `DELETE` simples funciona): financiador com projetos, projeto com deduções, rubrica com deduções.

## 4. Pontos de atenção por recurso (P0)

- **Projeto:** `status` é uma **lista** de enums (`EM_PROCESSO`, `EM_EXECUCAO`, ... ver `CONTRATO_API.md`). `valor_orcado` é obrigatório no front (opcional no schema, deliberado). `escopo_id` **não** é enviado enquanto não existir no schema.
- **Rubrica:** `projeto_id` obrigatório e travado na edição; `categoria` e `valor_previsto` obrigatórios no front (opcionais no schema, deliberado).
- **Dedução:** `rubrica_id` obrigatório e travado; `status_financeiro` obrigatório (o schema tem padrão `PAGO`, o DBML `A_PAGAR`: o front não assume padrão); `competencia` no formato `AAAA-MM`; `nota_fiscal` é texto.
- **Limiar:** `projeto_id` travado; `porcentagem` (0 a 100) ou `dias_antecedencia` conforme o `tipo` (`ORCAMENTO` ou `CRONOGRAMA`).
- **Financiador:** só `nome` é obrigatório.

## 5. O que fica em branco no MVP (aceito, avisar na demonstração)

- Consumo (%), saldo, executado e semáforo por rubrica aparecem como "—" até existir o resumo (`ProjetoResponse` não traz esses números). É o principal efeito visível do MVP sem esse pedido; se o backend conseguir entregar um endpoint de resumo na quinta à tarde, o front usa.
- `GET /alertas` e `GET /dashboard` não têm schema no backend. Se as rotas não existirem, essas áreas ficam vazias ou com erro: **conferir na quinta** o comportamento de cada tela e, se necessário, esconder a área antes de sexta.
- Alertas marcados como "lidos" ficam só no navegador.

## 6. Autenticação (decisão até quarta à noite)

O front não tem login (foi retirado; ver `TODO.md`, AUTH-01..13). Recomendação: **mostrar o MVP em rede local ou restrita, sem publicar na internet**, porque a API fica aberta. Se for publicar, o backend precisa entregar `POST /auth/login` e `GET /auth/me` na quinta e o front leva cerca de meio dia para reativar o login: isso compete com os CRUDs, então só com a equipe de acordo.

## 7. Como conferir (front)

```bash
# com o backend rodando e .env: VITE_USE_MOCKS=false  VITE_API_URL=http://localhost:8080
npm run validar-backend   # enums, campos e limites contra os schemas (hoje: 0 erros, 7 avisos, 3 problemas do backend)
npm test && npm run lint  # 150 testes (backend falso)
npm run build             # falha se VITE_USE_MOCKS=true, salvo VITE_PERMITIR_MOCKS_EM_PRODUCAO=true
```

O validador lê os schemas, não os endpoints: a prova de que as rotas funcionam é o roteiro manual abaixo.

## 8. Roteiro de aceite (sexta de manhã, contra a API real)

Marque cada item ao passar. Se algum do P0 falhar, corrigir só o bloqueante.

- [ ] Criar **financiador**; aparece na lista e na busca.
- [ ] Criar **projeto** com esse financiador; aparece na lista e no filtro por financiador.
- [ ] Abrir o projeto: mostra o financiador e os limiares.
- [ ] Criar **rubrica** no projeto e **dedução** na rubrica.
- [ ] Criar **limiar** de alerta no projeto.
- [ ] **Editar** um registro de cada recurso (o formulário abre preenchido; campos travados não mudam).
- [ ] Provocar um **422** (ex.: nome de 1 letra): a mensagem aparece sob o campo.
- [ ] **Excluir** um financiador com projeto: recusado com mensagem (`409`), ou excluído se não houver trava combinada.
- [ ] Atualizar a página (F5) numa rota interna, como `/projetos`: carrega sem 404.
- [ ] (P1) Metas, etapas e produtos: criar e listar.

## 9. Plano B

Se na **quinta às 12h** nenhum recurso do P0 estiver no ar, entregar a demonstração com dados fictícios (`VITE_USE_MOCKS=true` e `VITE_PERMITIR_MOCKS_EM_PRODUCAO=true`), dizendo claramente que não é a API real, e seguir a integração depois. Se só parte do P0 estiver no ar, o MVP cobre esses recursos e o restante sai do menu (corte final quinta 16h).

## 10. Decisões que destravam o trabalho (quarta)

| Decisão | Por que agora | Padrão do front se ninguém decidir |
|---|---|---|
| Edição por `PATCH` (D2) | Define o código de `servicos.js` | `PATCH` |
| Exclusão física ou `ativo=false` (D5) | Define o `DELETE` e as travas | `DELETE` físico com `409` nas travas |
| Autenticação no MVP (seção 6) | Define se há login na sexta | Sem login, rede restrita |
| Onde o MVP será mostrado (D7) | Define a origem do CORS e o `VITE_API_URL` | Local |
