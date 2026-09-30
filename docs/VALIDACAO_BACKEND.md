# Validação do front contra o repositório do backend

Última revisão: 30/09/2026. Backend lido: `SIGPRO---Backend` (branch `main`, commit `a02068e`, sem alterações locais), **somente leitura, nada foi alterado lá**. Desde a primeira validação (29/09/2026) o backend **não mudou**: todos os problemas listados abaixo continuam abertos.

## Como foi feito, e o que isso NÃO é

- **Leitura estática** dos arquivos do backend: `src/models/enums.py`, `src/schemas/*.py`, `src/models/*.py`, `src/core/*`, `src/main.py`, `alembic/versions/*`, `docs/diagrams/schema.dbml` e os `.md` de `docs/files/`.
- Não é uma conexão viva: o backend **não foi executado** e não há requisições reais entre os dois.
- O backend **não tem camada de serviço nem routers ainda** (`src/services/` e `src/routers/` não existem; `main.py` só expõe `/` e `/health`, sem `include_router`). Portanto o contrato validado é o dos **schemas e modelos**, não o de endpoints.
- Para repetir a conferência a qualquer momento: `npm run validar-backend` (lê a pasta vizinha `../SIGPRO---Backend`, ou `BACKEND_PATH`). Ele compara enums, campos, obrigatoriedade e limites de cada formulário com os schemas, e aponta inconsistências do próprio backend. Resultado atual: **0 erros no front**, 7 avisos deliberados, 3 problemas no backend e 2 propostas adiantadas no front. Os contratos também são protegidos por testes automatizados (`npm test`: `src/forms/*.test.js`, `src/api/http.test.js`).
- O job `contrato-backend` do CI (`.github/workflows/ci.yml`) roda esse mesmo validador, sem bloquear o merge.

## Urgências para o MVP (entrega na sexta)

O que o front precisa do backend, em ordem de prioridade. O plano de dias e checkpoints está em [`CRONOGRAMA_MVP.md`](./CRONOGRAMA_MVP.md); o prazo combinado para os itens 1 a 3 é **quinta, 12h**.

| # | Pedido | Problema abaixo | Situação |
|---|---|---|---|
| 1 | Routers e services CRUD de financiadores e projetos; depois rubricas, deduções e limiares (metas, etapas, produtos e usuários se der tempo). Confirmar caminhos e `PATCH` | 3 | Aberto |
| 2 | `ProdutoCreate` sem `projeto_id` e com `meta_id` obrigatório | 1 | Aberto |
| 3 | `numero` opcional em `MetaCreate` e `EtapaCreate` | 2 | Aberto |
| 4 | Autenticação (`POST /auth/login`, `GET /auth/me`), se o MVP for publicado | (TODO AUTH-01) | Aberto; sem ela, só rede local/restrita |
| 5 | Consumo, saldo, executado e semáforo por rubrica | 4 | Aberto; sem isso as telas de gestão mostram "—" |
| 6 | `GET /dashboard` e `GET /alertas` com `entidade`/`entidade_id` | 5 | Aberto |
| 7 | CORS expondo `Content-Disposition`; filtro `?ativo=`; exportação de usuários e auditoria | 6, 11, 7 | Aberto |

## O que estava errado no front e foi corrigido

| Tema | Antes (suposição do front) | Backend real | Correção |
|---|---|---|---|
| Valores dos enums | derivados dos rótulos (`PRESTACAO_DE_CONTAS_PARCIAL`, `AGUARDANDO_NOTA_FISCAL`, `MATERIAL_DE_CONSUMO`, `SERVICO_DE_TERCEIRO`, `CONSUMIVEIS_DE_EXPEDIENTE`...) | `PRESTACAO_CONTAS_PARCIAL`, `AGUARDANDO_NF`, `MATERIAL_CONSUMO`, `SERVICO_TERCEIRO`, `CONSUMIVEIS_EXPEDIENTE`, `ALIMENTACAO_CAPACITACAO`... | Listas explícitas em `src/data/dados.js`, conferidas pelo validador. Sem a correção, várias criações davam 422. |
| Login | `{ login, senha }` | `UsuarioLogin { email, senha }` → `TokenResponse { access_token, token_type, usuario }` | Foi ajustado para e-mail e, depois, **toda a autenticação foi retirada do front** (ver `TODO.md`). O contrato acima continua valendo para quando ela voltar. |
| Perfis | `/usuarios` só para `admin` | "Sem RBAC": todo usuário ativo acessa tudo; login não traz papel | Sem perfis no front; ao reimplementar a autenticação, não criar papéis. |
| Usuário | `ativo` (booleano) | `status: "ATIVO" \| "INATIVO"`; senha 6 a 100 caracteres | Tela, PATCH e CSV usam `status`. |
| Projeto | `data_conclusao`; 4 limiares fixos; `escopo`, `consumo`, `saldo` | `data_fim`; limiares são **outro recurso** (`limiares_projeto`, 1:N); `escopo`/`consumo`/`saldo` não existem | Campo `dataFim`; novo formulário **Limiar de alerta** e painel na tela do projeto; as abas de escopo vêm de uma lista estática proposta (ver "Propostas do front que dependem do backend"). |
| Meta | `nome`, datas de início/fim, "limiares personalizados" | `titulo`, `objetivo`, `numero`, `status`; **sem datas** | Formulário refeito; o período da meta (usado no Gantt, hoje escondido) é o das suas etapas. |
| Etapa | `nome`, `dataConclusao*` | `titulo`, `data_fim_prevista`, `data_fim_real`, `acoes`, `justificativa_atraso` | Formulário refeito. |
| Produto | `nome`, "do projeto ou da meta", `descricao`, `dataConclusao*` | `titulo`, `meta_id` (obrigatório) + `etapa_id`, `data_entrega_*`, `link_pasta`, sem `descricao` | Formulário refeito; o projeto do produto vem da meta. |
| Rubrica | `natureza`, `descricao` | `natureza_despesa`, `observacao` | Renomeados. |
| Dedução | `status`, `natureza`, `numeroNotaFiscal` (inteiro), `descricao`, competência como data | `status_financeiro`, **sem natureza**, `nota_fiscal` (texto ≤ 100), `observacao`, `competencia` `AAAA-MM` (≤ 7) | Formulário refeito, com campo de mês e `data_lancamento`. |
| Campo `ativo` | ausente | "Switch (soft delete)" no dicionário do DBML | Novo campo booleano nos formulários que o têm. |
| Limites | sem limites | `max_length`, `min_length`, `ge`, `gt`, `le` nos schemas | Copiados para as specs; o campo já limita a digitação. |
| Datas da resposta | assumia ISO | `DD/MM/AAAA` e `DD/MM/AAAA HH:MM:SS` | O cliente converte para ISO (senão `<input type="date">` fica vazio e a comparação de datas falha). |
| Valores em R$ | número | `Decimal` serializa como **texto** (`"1500000.00"`) | Formatadores e somas usam `Number()`. |
| Listas | array | pode vir paginado (`fastapi-pagination`: `items/total/page/size/pages`, máx. 100 por página) | O cliente junta todas as páginas. |
| Editar | `PUT` | os `*Update` são parciais (todos opcionais) | Edição usa `PATCH`. |
| Limite de tentativas | sem tratamento | `slowapi` devolve 429 (previsto para o login) | Mensagem própria de 429 no cliente HTTP. |
| Alertas | `{ grupo, contexto, pct }` | `{ tipo, nivel, titulo, mensagem, criado_em }` | Agrupamento pelo `tipo`, cor pelo `nivel`, sem barra de %. |
| Saldo a alocar | vinha pronto do servidor | fórmula de `MODULOS_E_FUNCIONALIDADES.md`: orçado − Σ previsões das rubricas | Calculado no front com essa fórmula. |
| Rotas aninhadas | `/projetos/{id}/rubricas`, `/cronograma` | inexistentes | Rubricas, metas e etapas vêm das coleções e são filtradas no cliente. |

## Problemas do backend (não alterados)

1. **`ProdutoCreate.projeto_id` é obrigatório no schema, mas o modelo `Produto` e o DBML não têm essa coluna** (o produto liga a `meta_id`, obrigatório no modelo e opcional no schema). Criar produto pela API vai falhar ao gravar. O front segue o modelo/DBML (meta obrigatória, etapa opcional) e **não envia `projeto_id`**. Sugestão: tirar `projeto_id` de `ProdutoBase` e tornar `meta_id` obrigatório.
2. **`MetaCreate.numero` e `EtapaCreate.numero` são obrigatórios**, mas `ESPECIFICACAO_REGRAS_DE_SERVICO.md` diz que o serviço numera sozinho quando vem vazio. Devem ser opcionais (nos `*Update` já são). Enquanto isso o formulário mostra o campo "Número" e o 422 aparece embaixo dele.
3. **Não há routers nem services.** Todos os caminhos do front são suposições (`/projetos`, `/metas`... e `PATCH` para editar). Confirmar ou ajustar em `src/api/servicos.js`.
4. **Faltam no `ProjetoResponse`** os números que as telas de gestão pedem: consumo (%), saldo, executado, semáforo por rubrica. A especificação diz que são calculados na camada de serviço; falta o schema/endpoint que os entregue. Sem eles o front mostra "—".
5. **Schemas de dashboard e de alertas incompletos.** `dashboard_schema.py` (listado na arquitetura) não existe; o front aceita o formato proposto em `PADROES_DE_PROJETO.md` (KPIs, distribuição por financiador, curva S). `AlertaResponse` não traz `entidade`/`entidade_id`, necessários para `POST` de leitura (`AlertaLeituraCreate`). Por isso o "lido" ainda é guardado no navegador, e não por usuário no servidor.
6. **CORS:** `main.py` não expõe `Content-Disposition` (`expose_headers`). Sem isso o nome do arquivo baixado cai no padrão do front.
7. **Exportação de usuários** e **trilha de auditoria** (Tela 7 do mapa de telas): não há endpoint nem schema (`auditoria_schema.py` não existe). A exportação usa reserva local se a rota responder 404/405/501.
8. **Padrão de dedução:** o schema usa `PAGO`, o DBML diz `A_PAGAR`. O front não assume padrão (o campo é obrigatório).
9. **Divergência entre `MAPA_DE_TELAS_E_PROTOTIPOS.md` e os schemas.** O mapa cita campos que os schemas não têm: código/sigla e objeto/fundamentação legal do projeto, CNPJ e tipo do financiador, termos aditivos, favorecido e comprovante da dedução, datas da meta, código e parecer do produto, e status de projeto/produto com nomes diferentes (`PLANEJAMENTO`, `PENDENTE`, `APROVADO`...). O front seguiu **schemas e DBML**. Vale decidir qual documento é o correto.
10. **Documentação:** `ARQUITETURA_E_TECNOLOGIAS.md` cita `passlib` e `python-jose`, mas o código (`src/core/security.py`) usa `bcrypt` e `PyJWT`; o mapa de telas pede senha de 8 caracteres e o schema aceita 6 (o front usa 6).
11. **Soft delete (`ativo`):** as listagens deveriam aceitar filtro (`?ativo=true`); hoje o front mostra tudo o que vier.

## Propostas do front que dependem do backend (`ADIANTADOS` no validador)

Estas não são erros: o front se adiantou e degrada sem elas. **Ficam fora do MVP.**

1. **Escopos do Dashboard no banco.** As abas UFPE / INTERNO ITCBIO não têm tabela nem campo no backend. Proposta: tabela `escopos` (`id`, `nome`, `descricao`, `ativo`), `GET /escopos` (só leitura: o front não cria, edita nem exclui escopos), `escopo_id` opcional em `projetos` (`ON DELETE SET NULL`) e `GET /dashboard?escopo_id=` para os números de uma aba. Sem a rota (404), o front não mostra abas e o resto funciona; o campo "Escopo" do projeto só aparece se a API devolver escopos. Enquanto `escopo_id` não existir no `ProjetoCreate`, o Pydantic o descartaria em silêncio, então não ative o campo sem antes criá-lo no schema.
2. **Regras de exclusão esperadas.** O front pede confirmação e mostra a mensagem do servidor se ele recusar (`409` com `{ "detail": "texto" }`). Travas (mapa de telas): financiador com projetos; projeto com execução financeira (deduções); rubrica com deduções. Cascatas (modelos do backend): projeto → rubricas, metas, etapas, produtos e limiares; meta → etapas e produtos; etapa → produtos ficam sem etapa. Usuário não é excluído (a conta é inativada). Isso hoje só existe no backend falso. Para o MVP basta o `DELETE` funcionar e devolver `409` com `detail` quando recusar.

## Diferenças deliberadas (avisos do validador)

O front é **mais rígido** que o schema nestes campos, por decisão de negócio dos documentos: `valor_orcado` do projeto, `categoria` e `valor_previsto` da rubrica, `status_financeiro` da dedução, e `meta_id` do produto. O campo `numero` de meta/etapa é o caso inverso (ver problema 2).

## O que continua pendente no front

O que já existe (e não é mais pendência): botões de editar e de excluir em todas as telas de formulário, edição de meta, etapa e dedução a partir do projeto, confirmação de trocas de status, testes automatizados, CI e bloqueio de mocks em build de produção. O que falta:

- **Confirmar com o backend** as regras de exclusão (travas e cascatas propostas acima) e se a exclusão é física ou soft delete (`ativo`): decisão D5 no `TODO.md`.
- Tela de **Auditoria** (aguarda endpoint) e **marcar alerta como lido no servidor** (aguarda os dados do item 5 dos problemas).
- Listagens próprias de etapas e de deduções.
- **Testar contra o backend rodando**, assim que houver routers (plano em [`CRONOGRAMA_MVP.md`](./CRONOGRAMA_MVP.md)). Os testes atuais usam servidor HTTP de mentira e o backend falso, e rodam em jsdom, não em navegador.
- Repetir `npm run validar-backend` a cada recurso novo do backend e atualizar esta página com o resultado.
