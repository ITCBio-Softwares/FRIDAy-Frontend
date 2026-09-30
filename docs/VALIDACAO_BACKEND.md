# Validação do front contra o repositório do backend

Data da validação: 29/09/2026. Backend lido: `SIGPRO---Backend` (branch `main`), **somente leitura, nada foi alterado lá**.

## 

## Problemas do backend (não alterados)

1. **`ProdutoCreate.projeto\_id` é obrigatório no schema, mas o modelo `Produto` e o DBML não têm essa coluna** (o produto liga a `meta\_id`, obrigatório no modelo e opcional no schema). Criar produto pela API vai falhar ao gravar. O front segue o modelo/DBML (meta obrigatória, etapa opcional) e **não envia `projeto\_id`**. Sugestão: tirar `projeto\_id` de `ProdutoBase` e tornar `meta\_id` obrigatório.
2. **`MetaCreate.numero` e `EtapaCreate.numero` são obrigatórios**, mas `ESPECIFICACAO\_REGRAS\_DE\_SERVICO.md` diz que o serviço numera sozinho quando vem vazio. Devem ser opcionais. Enquanto isso o formulário mostra o campo "Número" e o 422 aparece embaixo dele.
3. **Não há routers nem services.** Todos os caminhos do front são suposições (`/projetos`, `/metas`... e `PATCH` para editar). Confirmar ou ajustar em `src/api/servicos.js`.
4. **Faltam no `ProjetoResponse`** os números que as telas de gestão pedem: consumo (%), saldo, executado, semáforo por rubrica. A especificação diz que são calculados na camada de serviço; falta o schema/endpoint que os entregue. Sem eles o front mostra "—".
5. **Schemas de dashboard e de alertas incompletos.** `dashboard\_schema.py` (listado na arquitetura) não existe; o front aceita o formato proposto em `PADROES\_DE\_PROJETO.md` (KPIs, distribuição por financiador, curva S). `AlertaResponse` não traz `entidade`/`entidade\_id`, necessários para `POST` de leitura (`AlertaLeituraCreate`). Por isso o "lido" ainda é guardado no navegador, e não por usuário no servidor.
6. **CORS:** `main.py` não expõe `Content-Disposition` (`expose\_headers`). Sem isso o nome do arquivo baixado cai no padrão do front.
7. **Exportação de usuários** e **trilha de auditoria** (Tela 7 do mapa de telas): não há endpoint nem schema (`auditoria\_schema.py` não existe). A exportação usa reserva local se a rota responder 404/405/501.
8. **Padrão de dedução:** schema usa `PAGO`, o DBML diz `A\_PAGAR`. O front não assume padrão (o campo é obrigatório).
9. **Divergência entre `MAPA\_DE\_TELAS\_E\_PROTOTIPOS.md` e os schemas.** O mapa cita campos que os schemas não têm: código/sigla e objeto/fundamentação legal do projeto, CNPJ e tipo do financiador, termos aditivos, favorecido e comprovante da dedução, datas da meta, código e parecer do produto, e status de projeto/produto com nomes diferentes (`PLANEJAMENTO`, `PENDENTE`, `APROVADO`...). O front seguiu **schemas e DBML**. Vale decidir qual documento é o correto.
10. **Documentação:** `ARQUITETURA\_E\_TECNOLOGIAS.md` cita `passlib` e `python-jose`, mas o código usa `bcrypt` e `PyJWT`; o mapa de telas pede senha de 8 caracteres e o schema aceita 6 (o front usa 6).
11. **Soft delete (`ativo`):** as listagens deveriam aceitar filtro (`?ativo=true`); hoje o front mostra tudo o que vier.

## 

## Propostas do front que dependem do backend (`ADIANTADOS` no validador)

Estas não são erros: o front se adiantou e degrada sem elas.

1. **Escopos do Dashboard no banco.** As abas UFPE / INTERNO ITCBIO não têm tabela nem campo no backend. Proposta: tabela `escopos` (`id`, `nome`, `descricao`, `ativo`), `GET/POST /escopos` e `GET/PATCH/DELETE /escopos/{id}`, `escopo\_id` opcional em `projetos` (`ON DELETE SET NULL`) e `GET /dashboard?escopo\_id=` para os números de uma aba. Sem a rota (404), o front não mostra abas e o resto funciona; o campo "Escopo" do projeto só aparece se a API devolver escopos. Enquanto `escopo\_id` não existir no `ProjetoCreate`, o Pydantic o descartaria em silêncio, então não ative o campo sem antes criá-lo no schema.
2. **Regras de exclusão esperadas.** O front pede confirmação e mostra a mensagem do servidor se ele recusar (`409` com `{ "detail": "texto" }`). Travas (mapa de telas): financiador com projetos; projeto com execução financeira (deduções); rubrica com deduções. Cascatas (modelos do backend): projeto → rubricas, metas, etapas, produtos e limiares; meta → etapas e produtos; etapa → produtos ficam sem etapa. Usuário não é excluído (a conta é inativada). Isso hoje só existe no backend falso.

## 

## Diferenças deliberadas (avisos do validador)

O front é **mais rígido** que o schema nestes campos, por decisão de negócio dos documentos: `valor\_orcado`, `categoria` e `valor\_previsto` da rubrica, `status\_financeiro` da dedução, e `meta\_id` do produto. O campo `numero` de meta/etapa é o caso inverso (ver problema 2).

