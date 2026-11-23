# Intervalo entre avisos por usuário: especificação e guia de implementação

> **Para quem vai implementar (inclusive uma sessão de IA sem memória do projeto):** este documento reúne o que é preciso para construir a funcionalidade sem depender de conversas anteriores: o que **já existe** (com caminhos e nomes de funções), o que **deve ser feito**, as **decisões** (combinadas e a confirmar), os **testes** e as **armadilhas**.
>
> O arquivo é o mesmo nos dois repositórios (`docs/INTERVALO_POR_USUARIO.md`). A funcionalidade mexe nos **dois**: Backend (tabelas, regra de disparo, rotas) e Frontend (pop-up, textos, mock, testes).
>
> Estado: **especificação escrita, nada implementado.** Branch de trabalho: `feat/versao-2.0`.
>
> Convenções do projeto, comandos, regras de arquitetura e armadilhas gerais estão nas **seções 0 e 12 de [`RESUMO_DIARIO_EMAIL.md`](./RESUMO_DIARIO_EMAIL.md)** e valem aqui também; a seção 0 deste arquivo traz o essencial.

## Resposta curta: isso precisa de perfis?

**Não.** O intervalo por usuário é uma **preferência pessoal**: cada pessoa só altera o **próprio** intervalo, e o Backend identifica quem é pelo token de login, no mesmo padrão de rotas que já existe (`PUT /usuarios/me/preferencias` e `PUT /projetos/{id}/alertas/me`). Não há nada a restringir entre papéis para que isso funcione.

**Onde perfis passariam a importar (e por isso ficam fora desta funcionalidade):**
- **Quem pode mudar o intervalo padrão do alerta**, que é compartilhado por todos (hoje qualquer usuário logado consegue, via `PUT /notificacoes/{id}`). Com perfis, daria para limitar isso a administradores. Até lá, esta especificação **mantém** o comportamento atual da rota global e só tira o botão do padrão da tela (ver D1).
- Impor um **intervalo mínimo** definido por um administrador.
- Ver ou gerir os intervalos de **outras** pessoas.

## Sumário
0. [Ponto de partida](#0-ponto-de-partida)
1. [Objetivo](#1-objetivo)
2. [O que já existe](#2-o-que-já-existe)
3. [Decisões](#3-decisões)
4. [Desenho](#4-desenho)
5. [API](#5-api)
6. [Frontend](#6-frontend)
7. [Migração do banco](#7-migração-do-banco)
8. [Casos de borda](#8-casos-de-borda)
9. [Plano de testes](#9-plano-de-testes)
10. [Critérios de aceite](#10-critérios-de-aceite)
11. [Ordem de implementação](#11-ordem-de-implementação)
12. [Relação com o resumo diário por e-mail](#12-relação-com-o-resumo-diário-por-e-mail)
13. [Fora do escopo](#13-fora-do-escopo)

---

## 0. Ponto de partida

| | Backend | Frontend |
|---|---|---|
| GitHub | `ITCBio-Softwares/Friday-Backend` (antes `SIGPRO---Backend`) | `ITCBio-Softwares/FRIDAy-Frontend` |
| Branch | `feat/versao-2.0` (a partir da `feat/versao-1.1`) | idem |

Essencial (detalhes na seção 0 de `RESUMO_DIARIO_EMAIL.md`):
- Tudo em **português** (código, comentários, commits `tipo(escopo): resumo`, textos de tela, docs). Commits no nome do responsável, **sem `Co-Authored-By`**. Push só na branch da funcionalidade; PR só se pedirem.
- Backend: `uv sync --extra dev`, `.env` com `DATABASE_URL` e `SECRET_KEY` (**não** deixe `MAIL_ENABLED=False` ao rodar a suíte), `uv run pytest` (hoje 298 testes). Frontend: `npm install`, `npm test` (hoje 649), `npm run test:integracao`, `npm run validar-backend`, `npm run lint`.
- Leia antes: `docs/VERSAO_1.1.md` (seção 1.4 explica os intervalos atuais) e, no Frontend, `docs/ESTRUTURA.md`.

---

## 1. Objetivo

Hoje o **intervalo entre os avisos** (de quantos em quantos dias o alerta se repete) é **do alerta**: vale para **todo mundo** que o recebe. Se uma pessoa muda de 3 para 1 dia, muda para todos.

**Objetivo:** cada usuário poder ter o **seu próprio intervalo** para cada alerta, sem afetar os outros. Quem não definir nada continua com o intervalo padrão do alerta (3 dias para prazo e pagamento, 7 para orçamento). O intervalo pessoal vale para os **dois canais** (e-mail e sistema).

Exemplo: o alerta "Urgência de Término (15 dias)" tem padrão de 3 dias. A pessoa A quer ser lembrada **todo dia** (1) e a pessoa B só **uma vez por semana** (7). Cada uma recebe no seu ritmo, pelo canal que escolheu.

---

## 2. O que já existe

### 2.1 Como o intervalo funciona hoje
```
Notificacao (tabela notificacoes): UMA por limiar
   intervalo_notificacao  (padrão 3 para prazo/pagamento, 7 para orçamento; criada no 1º disparo)
   ultimo_envio           (um só, global)

Monitor (cronograma | pagamento | financeiro):
   condição atingida  E  NotificacoesMonitoramentoService.pode_notificar(notificacao, agora)
        pode_notificar = ultimo_envio is None  OU  (hoje - ultimo_envio.date()).days >= intervalo_notificacao   # dias de calendário
        │
        ▼
   _despachar_alerta_*:  registrar_disparo(...)  →  grava ultimo_envio + log DISPARAR_ALERTA   (UMA vez, vale para todos)
                         obter_destinatarios_ativos(projeto_id) → e-mails → envia o MESMO e-mail para todos (fire-and-forget)
```
- O disparo é **um evento único para todos**; não existe estado de entrega por pessoa.
- **Sino (canal sistema):** `GET /notificacoes` lista as notificações com `ultimo_envio`. A "ciência" de cada pessoa **não** está no Backend: fica no navegador (`localStorage`, chaves `integrabio_notificacoes_vistas` e `integrabio_notificacoes_adiadas`, em `src/data/notificacoes.js`). Quem decide se um alerta **reaparece** na janela-resumo ao entrar é o Frontend: `deveMostrar(notificacao, vistas)` reaparece quando o sistema disparou de novo depois da ciência (`envio > vista`) **ou** quando `agora - vista >= intervaloNotificacao` dias.
- **Edição:** `PUT /notificacoes/{id}` com `intervalo_notificacao` (maior que zero) altera o intervalo **global**. O Frontend o chama de dois lugares: o botão **"Mudar intervalo"** dos cards da central de alertas (`AlertasModal.jsx`, `CartaoAlerta`) e do resumo ao entrar (`NotificacoesAoEntrar.jsx`), e o link do e-mail (`IntervaloPorLink.jsx`, `/dashboard?intervalo=<id>`), todos abrindo o pop-up `MudancaDeIntervalo.jsx`.

### 2.2 Arquivos (Backend, `src/`)
| Arquivo | O que tem |
|---|---|
| `models/notificacao.py` | `Notificacao`: `limiar_id`, `intervalo_notificacao`, `ultimo_envio`, `criado_em`, `atualizado_em`. **Não tem coluna "resolvida"** (o campo `resolvido` que aparece no mock do Frontend não existe no Backend real). |
| `services/monitoramento/notificacoes.py` | `NotificacoesMonitoramentoService`: `obter_ou_criar(limiar, intervalo_padrao)`, `pode_notificar` (estático), `registrar_disparo`, `obter_destinatarios_ativos(projeto_id)`, `despachar_email_seguro`, `link_do_projeto`, `link_do_intervalo(notificacao_id)` |
| `services/monitoramento/cronograma.py`, `pagamento.py`, `financeiro.py` | Cada um: avalia a condição, chama `obter_ou_criar(..., intervalo_padrao=3 ou 7)` e `pode_notificar`, depois `_despachar_*`. |
| `services/notificacao_service.py`, `repositories/notificacao_repository.py`, `routers/notificacoes_router.py`, `schemas/notificacao_schema.py` | CRUD de notificações; `listar` aceita `usuario_id` e filtra por canal sistema e projetos do usuário (`AlertasUsuarioService.filtro_sistema`); `NotificacaoResponse` (`id`, `limiar_id`, `intervalo_notificacao`, `ultimo_envio`, `criado_em`, `atualizado_em`). |
| `models/destinatario_email.py`, `repositories/destinatario_email_repository.py` | `DestinatarioEmail` (`nome`, `email`, `ativo`, `usuario_id` opcional); `listar_ativos(skip=0, limit=100, projeto_id=None)`. |
| `models/usuario_preferencia.py`, `services/alertas_usuario_service.py` | Canais e projetos por usuário (`alertas_sistema`, `todos_os_projetos`, tabela `usuario_projetos_alertas`). Modelo do padrão "rota `/me`". |
| `services/rotina_agendada_service.py`, `core/agendador.py` | Rotina diária (07:00, `America/Sao_Paulo`); chama os monitores. |
| `.architecture.json` | Regras de arquitetura (ver seção 12 de `RESUMO_DIARIO_EMAIL.md`): atualizar `repo_boundary` ao criar repositório. |

### 2.3 Arquivos (Frontend, `src/`)
| Arquivo | O que tem |
|---|---|
| `components/MudancaDeIntervalo.jsx` | Pop-up "Mudança de Intervalo": mostra "Intervalo atual: N dias" e pede o novo (inteiro >= 1). Recebe `alerta` (`{ id, cor, intervalo, limiar, ... }`), `aoSalvar(dias)`, `aoCancelar`. |
| `components/AlertasModal.jsx` | Central de alertas; `CartaoAlerta` tem o botão "Mudar intervalo" (só em alerta não resolvido) e o texto "O intervalo entre as notificações foi definido para N dias". |
| `components/NotificacoesAoEntrar.jsx` | Resumo ao entrar; `ResumoDeAlertas` e `CartaoDoResumo` com "Mudar intervalo" e "Novo aviso a cada N dias". |
| `components/IntervaloPorLink.jsx` | Lê `?intervalo=<id>` (botão dos e-mails) e abre `MudancaDeIntervalo`; busca `servicos.notificacoes.obter(id)` e `servicos.limiares.obter(...)`. |
| `data/notificacoes.js` | `deveMostrar`, `montarAlerta` (monta o objeto do alerta com `intervalo: Number(notificacao.intervaloNotificacao)`), `rotuloIntervalo`. |
| `api/servicos.js` | `servicos.notificacoes` (`listar`, `listarEntregues`, `obter`, `atualizar` via CRUD genérico, `statusDaRotina`). |
| `api/mock/` (`handler.js`, `crud.js`, `alertas.js`, `fixtures.js`) | Backend falso. Fixtures: `n1` (limiar `l2`, intervalo 7, orçamento), `n2` (`l5`, intervalo 3, prazo), `n3` (resolvida), `n4` (nunca disparada). |
| `testes/alertas/alertas.test.jsx`, `testes/alertas/ler-depois.test.jsx`, `testes/telas/intervalo-por-link.test.jsx` | Testes que cobrem o intervalo hoje; vários precisarão de ajuste. |

---

## 3. Decisões

### 3.1 Já combinadas
- O intervalo pessoal vale para o **canal e-mail e o canal sistema**.
- Sem alteração do padrão atual: quem não personalizar tem o comportamento de hoje (3 dias prazo/pagamento, 7 orçamento).
- **Não depende de perfis** (ver resposta no topo). Cada pessoa altera só o próprio intervalo.
- Pertence à **2.0**.

### 3.2 Recomendadas, **a confirmar com o responsável antes de implementar**
| # | Pergunta | Recomendação | Por quê |
|---|---|---|---|
| D1 | O que faz o botão **"Mudar intervalo"** depois da funcionalidade? | Passa a mudar **só o meu intervalo** (rótulo "Mudar meu intervalo"). A rota que muda o padrão global (`PUT /notificacoes/{id}`) **permanece** na API, mas **sai da tela**. | Evita que alguém mude o padrão de todos sem querer. Quando houver perfis, um administrador ganha "Alterar o padrão do alerta". |
| D2 | Existe "voltar ao padrão"? | **Sim**: botão "Usar o padrão (N dias)" no pop-up, que apaga o intervalo pessoal. | Sem isso a pessoa não consegue desfazer. |
| D3 | Limite do intervalo pessoal | `1` a `365` dias. | Hoje só há `> 0`; sem teto, um valor absurdo pararia os avisos para sempre. |
| D4 | Pessoa nova na lista de e-mail recebe o alerta vigente na hora? | **Não**: quem ainda não recebeu aquele alerta **acompanha o próximo disparo padrão** (ver 4.3). | Mantém o comportamento de hoje; evita e-mail surpresa. |
| D5 | O intervalo pessoal só pode ser definido **depois do primeiro disparo**? | **Sim**, como hoje (a notificação só existe a partir do 1º disparo). Definir antes fica fora do escopo (seção 13). | Evita mudar quando a `Notificacao` é criada. |
| D6 | O disparo "só pessoal" (intervalo menor que o padrão) atualiza o `ultimo_envio` global? | **Não.** Só os disparos do padrão atualizam `notificacoes.ultimo_envio`. Os pessoais gravam a entrega da pessoa e um log `DISPARAR_ALERTA` com a descrição "intervalo personalizado". | O `ultimo_envio` global continua significando "o último disparo padrão" (o sino e o Histórico dependem disso). |

> Se o responsável decidir diferente, **atualize esta seção antes de implementar**.

---

## 4. Desenho

### 4.1 Modelo de dados (duas tabelas novas)

**`intervalos_notificacao_usuario`** (modelo `IntervaloNotificacaoUsuario`, `models/intervalo_notificacao_usuario.py`): o intervalo pessoal.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | UUID PK | |
| `usuario_id` | UUID FK `usuarios.id` `ON DELETE CASCADE`, índice | Chave por **usuário** (precisa existir também para quem só usa o sino, sem destinatário de e-mail). |
| `notificacao_id` | UUID FK `notificacoes.id` `ON DELETE CASCADE`, índice | |
| `intervalo_notificacao` | `Integer`, `NOT NULL` | 1 a 365 (D3). |
| `atualizado_em` | `DateTime` | |
| | `UNIQUE (usuario_id, notificacao_id)` | |

**`entregas_email_notificacao`** (modelo `EntregaEmailNotificacao`, `models/entrega_email_notificacao.py`): quando o e-mail foi enviado **para aquele destinatário**.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | UUID PK | |
| `destinatario_id` | UUID FK `destinatarios_email.id` `ON DELETE CASCADE`, índice | Chave por **destinatário** (cobre usuário e avulso). |
| `notificacao_id` | UUID FK `notificacoes.id` `ON DELETE CASCADE`, índice | |
| `ultimo_envio` | `DateTime`, `NOT NULL` | Último e-mail enviado (ou enfileirado, ver seção 12) a este destinatário por este alerta. |
| | `UNIQUE (destinatario_id, notificacao_id)` | |

- **Avulsos** (`usuario_id` nulo) não têm login, então **não** têm intervalo pessoal: ficam sempre no padrão do alerta. Mas têm linha em `entregas_email_notificacao` (para o cálculo valer por destinatário).
- Exportar os modelos em `models/__init__.py`. Seguir o padrão das tabelas `usuario_projetos_alertas` e `execucoes_rotina`.

### 4.2 Intervalo efetivo
```
intervalo_efetivo(usuario, notificacao) =
    IntervaloNotificacaoUsuario(usuario, notificacao).intervalo_notificacao   # se existir
    senão notificacao.intervalo_notificacao                                    # padrão do alerta
```
Para destinatário avulso: sempre o padrão.

### 4.3 Regra de disparo (o coração da mudança)
Hoje (`pode_notificar`) decide **uma vez** para todos. Passa a decidir **por destinatário de e-mail**, mantendo o evento padrão:

```
evento_padrao = pode_notificar(notificacao, agora)        # regra de hoje, com o intervalo PADRÃO; calcular ANTES de registrar_disparo
destinatarios = DestinatarioEmailRepository.listar_ativos(projeto_id=...)    # já filtra projeto, usuário inativo etc. (paginar!)

para cada destinatário d:
    entrega = EntregaEmailNotificacao(d, notificacao)
    se entrega é None:                     # ainda não recebeu este alerta
        devido = evento_padrao             # acompanha o disparo padrão (D4)
    senão:
        intervalo = intervalo_efetivo(d.usuario, notificacao)       # padrão se avulso
        devido = (agora.date() - entrega.ultimo_envio.date()).days >= intervalo

se evento_padrao:   registrar_disparo(...)            # grava notificacoes.ultimo_envio + log, como hoje
se há devidos:      enviar o e-mail só para eles  (ou enfileirar no resumo, ver seção 12)
                    upsert entrega.ultimo_envio = agora para cada um
                    se NÃO houve evento_padrao: registrar log DISPARAR_ALERTA com descrição "intervalo personalizado" (D6)
se não evento_padrao e não há devidos: não faz nada
```
Pontos de atenção:
- **Calcule `evento_padrao` antes de `registrar_disparo`**: ele atualiza `ultimo_envio`, e a decisão do primeiro envio (`entrega is None`) depende do valor anterior.
- Usuário sem personalização e com entrega gravada: cadência = padrão a partir do **próprio** último e-mail. Em regime, equivale a hoje.
- Contagem em **dias de calendário** (`.date()`), como já corrigido em `pode_notificar`: nunca volte a 24 h corridas (a rotina diária tem segundos de variação no horário).
- **Implemente uma vez**, em `NotificacoesMonitoramentoService` (por exemplo `distribuir_alerta(...)`), e faça os três monitores chamarem. Não copie a lógica três vezes.
- O **intervalo padrão por tipo** continua vindo dos monitores (`obter_ou_criar(limiar, intervalo_padrao=3|7)`).
- Orçamento: também dispara ao salvar um lançamento (`DeducaoService`); a regra acima vale igual (o `agora` é o do disparo).

### 4.4 Sino (canal sistema)
- O Frontend decide o reaparecimento (`deveMostrar`) com o `intervaloNotificacao` da notificação. Passa a usar o **intervalo efetivo do usuário logado** (4.6/5.1). Assim, quem personalizou o intervalo vê o alerta reaparecer no ritmo dele **sem** precisar de novo disparo do Backend.
- O Backend **não** grava entrega por usuário para o sino: a ciência continua no navegador. Isso é uma limitação conhecida (seção 13).

### 4.5 E-mail
- Em cada e-mail de alerta, o botão **"Mudar o intervalo destes avisos"** (hoje: `link_intervalo`, abre `/dashboard?intervalo=<id>`) passa a dizer **"Mudar o meu intervalo"**, e a frase de apoio muda de "O intervalo vale para todos que recebem este alerta." para "O intervalo vale só para você." (templates `alerta_cronograma.html`, `alerta_financeiro.html`, `alerta_pagamento.html`). O link não muda.
- O e-mail pode mostrar o intervalo **da pessoa** ("Você recebe este aviso a cada N dias"); opcional. Como o envio hoje é um e-mail para vários destinatários no mesmo `To`, **mostrar valores por pessoa exige um e-mail por destinatário**. Se não for implementado junto do resumo diário (seção 12), **não** inclua o valor por pessoa agora.

### 4.6 Respostas do Backend para o usuário logado
`NotificacaoResponse` ganha campos (sem remover nada, para não quebrar o que existe):
- `intervalo_notificacao`: **continua sendo o padrão do alerta** (compatibilidade).
- `intervalo_efetivo` (novo): o intervalo que vale **para quem está pedindo** (o pessoal, se existir; senão o padrão).
- `intervalo_personalizado` (novo, booleano): `true` se há intervalo pessoal.

Em rotas chamadas sem usuário (chamadas diretas de teste, como `listar_notificacoes(db=...)`), devolva `intervalo_efetivo == intervalo_notificacao` e `intervalo_personalizado == false`. Siga o padrão de `listar_notificacoes` em `routers/notificacoes_router.py`, que já trata o `usuario_atual` possivelmente ausente.

---

## 5. API

| Rota | Mudança |
|---|---|
| `GET /notificacoes` e `GET /notificacoes/{id}` | Respostas ganham `intervalo_efetivo` e `intervalo_personalizado` (4.6). |
| `PUT /notificacoes/{id}/intervalo/me` | **Nova.** Corpo `{ "intervalo_notificacao": 1 }`. Cria ou atualiza o intervalo pessoal do usuário do token. Valida 1 a 365 (`422` fora disso) e `404` se a notificação não existe. Devolve a `NotificacaoResponse` já com os campos efetivos. |
| `DELETE /notificacoes/{id}/intervalo/me` | **Nova.** Apaga o intervalo pessoal (volta ao padrão). Idempotente (`204`, mesmo sem intervalo pessoal). |
| `PUT /notificacoes/{id}` | **Não muda** (continua alterando o padrão global; sai da tela, D1). |

Sempre atuam no **usuário do token** (`obter_usuario_atual`); nenhuma delas aceita `usuario_id` no corpo.

Registre na auditoria? Recomendado, no mesmo estilo das ações existentes (`registrar_log` com `AcaoAuditoria.EDITOU`, entidade `notificacoes`).

---

## 6. Frontend

### 6.1 Serviços (`src/api/servicos.js`)
Em `servicos.notificacoes`:
```js
definirMeuIntervalo: (id, dias) => gravando(api.put(`/notificacoes/${id}/intervalo/me`, { intervaloNotificacao: dias }), '/notificacoes'),
usarIntervaloPadrao: (id) => gravando(api.del(`/notificacoes/${id}/intervalo/me`), '/notificacoes'),
```
(O `client.js` converte camelCase e snake_case.) Invalidar as consultas de notificações (`invalidarRecurso(cliente, 'notificacoes')`) depois de gravar.

### 6.2 Pop-up `MudancaDeIntervalo.jsx`
- Título "Meu intervalo" (hoje "Mudança de Intervalo").
- Mostra **dois valores**: "Padrão do alerta: N dias" e "Seu intervalo: N dias" (quando personalizado; senão "Você usa o padrão").
- Campo "Novo intervalo (dias)" (inteiro de 1 a 365; mensagem "Informe um número inteiro de dias, de 1 a 365.").
- Botão **"Usar o padrão (N dias)"**, só visível quando há intervalo pessoal (D2).
- O objeto `alerta` recebido precisa trazer `intervalo` (efetivo), `intervaloPadrao` e `personalizado` (preencher em `montarAlerta`, `data/notificacoes.js`, a partir de `intervaloEfetivo`, `intervaloNotificacao` e `intervaloPersonalizado` da API).

### 6.3 Onde usar o intervalo efetivo
- `data/notificacoes.js`: `montarAlerta` usa `intervalo = Number(notificacao.intervaloEfetivo ?? notificacao.intervaloNotificacao)`; `deveMostrar` usa o **efetivo** (`notificacao.intervaloEfetivo ?? notificacao.intervaloNotificacao`).
- Textos: "Novo aviso a cada N dias" (resumo ao entrar) e "O intervalo entre as notificações foi definido para N dias" (central) passam a mostrar o efetivo; para quem personalizou, vale deixar claro ("seu intervalo").
- Botões "Mudar intervalo" (central e resumo) viram **"Mudar meu intervalo"**; `NotificacoesAoEntrar.jsx`, `AlertasModal.jsx` e `IntervaloPorLink.jsx` passam a chamar `definirMeuIntervalo`/`usarIntervaloPadrao` (e **não** mais `useSalvarRegistro` com `recurso: 'notificacoes'`).
- `IntervaloPorLink.jsx`: o `alerta` que monta para o pop-up usa os campos efetivos de `servicos.notificacoes.obter(id)`.

### 6.4 Mock (`src/api/mock/`)
- Guardar o intervalo pessoal no usuário logado do mock (como já se faz com `receberAlertasEmail`): por exemplo `logado.intervalosAlerta = { [notificacaoId]: dias }`, e **remover esse campo** na função `ler()` de `crud.js` (lista de campos internos ocultados).
- Rotas: `PUT`/`DELETE /notificacoes/:id/intervalo/me` (validar 1 a 365 → `422`; `404` se a notificação não existe) em `handler.js`.
- Leituras de `/notificacoes` (lista e por id) devolvem `intervaloEfetivo` e `intervaloPersonalizado` calculados para o `logado`.
- `GET /notificacoes` já passa por `filtrarNotificacoes` (`api/mock/alertas.js`); acrescente o cálculo do efetivo aí ou em um passo próximo.

### 6.5 Documentação do Frontend
`README.md` (bloco "Repetição dos avisos"), `docs/ESTRUTURA.md` (linhas de `MudancaDeIntervalo.jsx`, `AlertasModal.jsx`, `NotificacoesAoEntrar.jsx`, `IntervaloPorLink.jsx`).

---

## 7. Migração do banco
Uma migração Alembic nova, **depois da última existente** (hoje `e1f2a3b4c5d6`; **confira** com `ls alembic/versions` e `grep down_revision`, porque o resumo diário pode ter criado outra antes). Cria as duas tabelas da seção 4.1 com chaves únicas, índices e FKs `ON DELETE CASCADE`; escreva o `downgrade()`.

- Nenhum dado a copiar: **todos começam sem intervalo pessoal**, então o comportamento de hoje não muda.
- As migrações do projeto **não rodam inteiras em SQLite**; os testes criam as tabelas pelos modelos. Verifique a migração em **Postgres** (`uv run alembic upgrade head`) ou **diga no PR que não foi possível**.
- Padrão de teste de migração isolada: `tests/test_migracao_canais.py`.

---

## 8. Casos de borda
| Situação | Comportamento esperado |
|---|---|
| Usuário sem intervalo pessoal | Padrão do alerta, exatamente como hoje. |
| Intervalo pessoal **menor** que o padrão (ex.: 1 × 3) | O e-mail e o reaparecimento no sino ocorrem no ritmo da pessoa; o `ultimo_envio` global **não** muda nos disparos só pessoais (D6). |
| Intervalo pessoal **maior** que o padrão (ex.: 7 × 3) | A pessoa recebe e-mail a cada 7 dias; os outros continuam a cada 3. No sino, o alerta só reaparece depois de 7 dias da ciência. |
| Pessoa muda o intervalo para um valor **menor** do que os dias já decorridos desde o último e-mail | Fica devido na **próxima** execução da rotina (não dispara na hora). |
| Pessoa volta ao padrão | Apaga a linha; vale o padrão a partir da próxima avaliação, contando do último e-mail dela. |
| Destinatário avulso | Sempre o padrão; não tem intervalo pessoal. |
| Usuário inativado ou canal e-mail desligado | Não recebe e-mail (filtros de `listar_ativos`); o intervalo pessoal é **mantido** para quando voltar. |
| Usuário excluído, notificação ou destinatário excluídos | `ON DELETE CASCADE` apaga as linhas. |
| Destinatário novo (sem entrega gravada) | Acompanha o próximo disparo padrão (D4). |
| Alerta resolvido (etapa concluída etc.) | Os monitores param de disparar; nada a fazer nas tabelas novas. |
| Muitos destinatários | `listar_ativos` tem `limit=100` por padrão: **paginar** (loop com `skip`), senão destinatários ficam de fora. |
| `PUT /notificacoes/{id}` global muda o padrão | Quem tem intervalo pessoal **não é afetado**; quem não tem passa a usar o novo padrão. |
| Notificação nunca disparada | Não há o que personalizar (D5); a rota `intervalo/me` pode recusar com `404`/`409` ou aceitar (escolha uma regra e teste). |

---

## 9. Plano de testes
Padrões: **Backend** com `unittest` + SQLite em memória (`StaticPool`) + `TestClient` com `dependency_overrides` (`get_db`, `obter_usuario_atual`), como em `tests/test_alertas_por_projeto.py` e `tests/test_agendador.py` (há ali `_EnvioQueGuarda`, um fake de e-mail que guarda os pedidos).

### 9.1 Backend (`tests/test_intervalo_por_usuario.py`)
**API**
- `test_define_e_le_o_meu_intervalo_sem_afetar_o_padrao_nem_outros_usuarios`.
- `test_valida_1_a_365_e_notificacao_inexistente`.
- `test_voltar_ao_padrao_apaga_e_e_idempotente`.
- `test_respostas_trazem_intervalo_efetivo_e_personalizado_por_usuario` (dois usuários veem valores diferentes na mesma notificação).
- `test_rotas_atuam_so_no_usuario_do_token`.

**Regra de disparo** (usar a rotina/monitores com datas controladas, como `TestIntervaloEntreEnvios` em `tests/test_agendador.py`)
- `test_sem_personalizacao_repete_a_cada_intervalo_padrao` (nada muda: regressão).
- `test_intervalo_menor_recebe_mais_vezes_sem_mexer_no_ultimo_envio_global`.
- `test_intervalo_maior_recebe_menos_vezes_enquanto_os_outros_seguem_o_padrao`.
- `test_novo_destinatario_acompanha_o_proximo_disparo_padrao`.
- `test_avulso_sempre_no_padrao`.
- `test_mudar_o_intervalo_para_menor_dispara_na_proxima_execucao`.
- `test_dias_de_calendario_com_segundos_de_diferenca` (envio 07:00:03, execução do dia seguinte 07:00:01).
- `test_disparo_so_pessoal_registra_log_com_descricao_de_intervalo_personalizado`.
- Um teste **por monitor** (prazo, pagamento, orçamento) confirmando o uso da regra por destinatário.
- `test_usuario_inativo_ou_sem_canal_email_nao_recebe_mas_mantem_o_intervalo`.
- `test_paginacao_de_destinatarios_acima_de_100` (opcional).

**Sino**
- `GET /notificacoes` do usuário com intervalo pessoal traz `intervalo_efetivo` pessoal.

### 9.2 Frontend
- `data/notificacoes`: `deveMostrar` e `montarAlerta` com intervalo efetivo (teste de unidade, `// @vitest-environment node`, como `testes/formularios/divisao-rubrica.test.js`).
- **Tela:** "Mudar meu intervalo" na central e no resumo; o pop-up mostra padrão e valor pessoal; salvar chama a rota nova; "Usar o padrão" some quando não há intervalo pessoal e restaura quando há; validação 1 a 365; erro do servidor no `role="alert"`; o link do e-mail (`IntervaloPorLink`) usa a rota pessoal.
- **Atualizar** os testes existentes que assumem o intervalo global: `testes/alertas/alertas.test.jsx` (hoje há um que clica "Mudar intervalo" e confere "definido para 2 dias"), `testes/alertas/ler-depois.test.jsx` e `testes/telas/intervalo-por-link.test.jsx` (assertam que `servicos.notificacoes.obter('n1').intervaloNotificacao` muda).
- **Mock:** o intervalo pessoal não vaza em `/usuarios/me`.
- **Integração** (`testes/integracao/`): `PUT`/`DELETE intervalo/me` contra o Backend real; dois logins diferentes não enxergam o intervalo um do outro (se houver dois usuários de teste).
- Rodar `npm test`, `npm run lint`, `npm run validar-backend`, `npm run test:integracao`.

---

## 10. Critérios de aceite
1. Cada pessoa define o **seu** intervalo para cada alerta, sem alterar o de ninguém, e volta ao padrão quando quiser.
2. Quem não personalizar recebe **exatamente como hoje** (nenhum teste antigo muda de resultado, exceto os que dependiam do botão global).
3. O intervalo pessoal vale para **e-mail e sistema**.
4. O `ultimo_envio` global continua significando "último disparo padrão".
5. Dias de calendário em toda a conta.
6. Avulsos continuam funcionando no padrão.
7. Todas as suítes passam e o `validar-backend` não acusa divergência.
8. Migração verificada em Postgres **ou** o PR diz que não foi.
9. Documentação atualizada (esta especificação vira "implementado"; `docs/VERSAO_2.0.md` descreve a entrega).

---

## 11. Ordem de implementação
Um commit por passo, com testes junto:
1. **Backend: modelos e migração** (as duas tabelas) + teste.
2. **Backend: regra de disparo** (`distribuir_alerta` em `NotificacoesMonitoramentoService`, com `intervalo_efetivo`, `entregas`, paginação de destinatários) e os três monitores usando.
3. **Backend: API** (`intervalo/me`, campos efetivos nas respostas) + auditoria.
4. **Backend: e-mails** (textos do botão e da frase).
5. **Frontend: serviços, `data/notificacoes.js`, pop-up, textos e botões** + mock + testes (atualizar os antigos).
6. **Documentação** (README e `docs/ESTRUTURA.md` do Frontend, README do Backend, `docs/VERSAO_2.0.md`), push na `feat/versao-2.0`.

Confirme D1 a D6 com o responsável **antes do passo 1**.

---

## 12. Relação com o resumo diário por e-mail
As duas funcionalidades mexem no **mesmo ponto**: o despacho dos três monitores (`NotificacoesMonitoramentoService`). A especificação do resumo ([`RESUMO_DIARIO_EMAIL.md`](./RESUMO_DIARIO_EMAIL.md), seções 4.2 e 11) propõe uma função única que separa destinatários "na hora" × "resumo" (`distribuir_alerta`).

- **Se o resumo for implementado primeiro:** acrescente a regra por destinatário (4.3 deste documento) **dentro** dessa função: o filtro "quem está devido" vem antes da separação "na hora × resumo". O intervalo pessoal vale igual para os dois modos: **o item entra na fila do resumo quando a pessoa está devida**, e a `EntregaEmailNotificacao.ultimo_envio` registra o momento do **enfileiramento** (não do envio do resumo), para a cadência não depender do horário do resumo.
- **Se este vier primeiro:** crie `distribuir_alerta` já com a regra por destinatário; o resumo depois só troca "envia na hora" por "enfileira" para quem escolheu resumo.
- Em qualquer ordem: **um só lugar** decide quem recebe e quando; nenhum monitor tem lógica própria de destinatário.
- Se os dois forem feitos juntos, há uma migração só (as três tabelas novas) e o e-mail individual passa a poder mostrar o intervalo de cada pessoa (um e-mail por destinatário, como o resumo já exige).

---

## 13. Fora do escopo
- **Perfis e permissões**, inclusive "alterar o padrão do alerta" só para administradores e intervalo mínimo imposto.
- **Definir o intervalo antes do primeiro disparo** (ao criar o limiar). Exigiria criar a `Notificacao` junto com o limiar ou ligar o intervalo pessoal ao limiar.
- **Ciência por usuário no Backend** (hoje no navegador): fica como está.
- **Horário do envio por usuário** e **frequência semanal**: assunto da especificação do resumo/horário, não desta.
- **Intervalo por projeto ou por tipo de alerta** (um valor para vários alertas de uma vez): hoje o intervalo é por alerta individual.
- Mostrar o intervalo **da pessoa dentro do e-mail** (exige e-mail por destinatário; ver 4.5 e seção 12).
