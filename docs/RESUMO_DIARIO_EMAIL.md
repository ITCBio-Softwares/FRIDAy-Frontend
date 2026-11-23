# Resumo diário por e-mail: especificação e guia de implementação

> **Para quem vai implementar (inclusive uma sessão de IA sem memória do projeto):** este documento reúne tudo o que é preciso para construir a funcionalidade sem depender de conversas anteriores. Ele descreve o que **já existe** (com caminhos de arquivo e nomes de funções), o que **deve ser feito**, as **decisões** (o que já foi combinado e o que ainda precisa de confirmação), os **testes** esperados e as **armadilhas** do repositório.
>
> O arquivo é o mesmo nos dois repositórios (`docs/RESUMO_DIARIO_EMAIL.md`). A funcionalidade mexe nos **dois**: Backend (fila, serviço de resumo, e-mail, migração) e Frontend (seletor no menu do usuário, mock, testes).
>
> Estado deste documento: **especificação escrita e decisões D1 a D7 confirmadas (seção 3.2); nenhuma linha da funcionalidade implementada.** Branch de trabalho: `feat/versao-2.0` (criada a partir da `feat/versao-1.1`).

## Sumário
0. [Ponto de partida e convenções](#0-ponto-de-partida-e-convenções)
1. [Objetivo](#1-objetivo)
2. [O que já existe (mapa do sistema)](#2-o-que-já-existe-mapa-do-sistema)
3. [Decisões](#3-decisões)
4. [Desenho](#4-desenho)
5. [API](#5-api)
6. [Frontend](#6-frontend)
7. [Migração do banco](#7-migração-do-banco)
8. [Casos de borda](#8-casos-de-borda)
9. [Plano de testes](#9-plano-de-testes)
10. [Critérios de aceite](#10-critérios-de-aceite)
11. [Ordem de implementação sugerida](#11-ordem-de-implementação-sugerida)
12. [Armadilhas do repositório](#12-armadilhas-do-repositório)
13. [Fora do escopo](#13-fora-do-escopo)
14. [Glossário](#14-glossário)

---

## 0. Ponto de partida e convenções

### Repositórios e branches
| | Backend | Frontend |
|---|---|---|
| GitHub | `ITCBio-Softwares/Friday-Backend` (antes `SIGPRO---Backend`; o GitHub redireciona) | `ITCBio-Softwares/FRIDAy-Frontend` |
| Pasta local típica | `Friday-Backend` | `FRIDAy-Frontend` |
| Branch desta funcionalidade | `feat/versao-2.0` | `feat/versao-2.0` |
| Base | `feat/versao-1.1` (PR aberto para `main`: Backend #2, Frontend #10) | idem |

A `feat/versao-2.0` contém **todo** o trabalho da 1.1. Se a 1.1 receber commits novos durante a revisão, traga-os para a 2.0 com `git merge feat/versao-1.1`.

### Convenções do projeto
- **Idioma:** código, comentários, mensagens de commit, textos de tela e documentação em **português**. Nomes de variável e função em português (`destinatario`, `notificacao`, `intervalo_notificacao`).
- **Commits:** mensagem no formato `tipo(escopo): resumo em português` (ex.: `feat(alertas): ...`, `fix(alertas): ...`, `docs: ...`). Autor é a pessoa dona do repositório (usar o `git config user.name/user.email` já configurado); **sem linhas `Co-Authored-By`**.
- **Push:** só para a branch da funcionalidade (`feat/versao-2.0` ou uma sub-branch combinada). Não fazer push direto na `main`.
- **PR:** só quando o responsável pedir; texto em português.
- **Comentários no código** explicam o *porquê* e as regras de negócio (o projeto tem muitos comentários assim; mantenha o estilo).

### Comandos
**Backend** (Python 3.11+, gerenciado com `uv`):
```bash
uv sync --extra dev
cp .env.example .env          # preencher DATABASE_URL e SECRET_KEY (ver seção 12)
uv run pytest -q              # toda a suíte (hoje: 298 testes)
uv run uvicorn src.main:app --reload --port 8080
```
**Frontend** (Node >= 22):
```bash
npm install
npm test                      # Vitest (hoje: 649 testes)
npm run test:integracao       # contra o Backend real (INTEGRACAO_API_URL, padrão http://localhost:8080)
npm run contrato              # regenera docs/CONTRATO_API.md a partir das specs de formulário
npm run validar-backend       # confere enums/campos com os schemas do Backend (BACKEND_PATH, padrão ../SIGPRO---Backend)
npm run lint                  # oxlint
npx prettier --check "src/**/*.{js,jsx}"   # há 6 arquivos antigos fora do padrão; não reformate os que não são seus
```
Leia também `docs/VERSAO_1.1.md` (o que a 1.1 entregou) e, no Frontend, `docs/ESTRUTURA.md` (guia de cada pasta e arquivo).

---

## 1. Objetivo

Hoje, cada alerta (prazo, pagamento, orçamento) gera **um e-mail por alerta**. Quem acompanha muitos projetos recebe vários e-mails por dia.

**Resumo diário:** permitir que cada pessoa escolha receber os alertas **agrupados em um único e-mail por dia**, em vez de um e-mail por alerta.

- É uma **opção por destinatário** de e-mail: **"Na hora"** (comportamento atual, continua sendo o padrão) ou **"Resumo diário"**.
- O resumo sai **uma vez por dia**, junto da rotina diária de alertas (horário `ROTINA_HORARIO`, padrão 07:00, fuso `America/Sao_Paulo`).
- Não existe resumo vazio: sem itens pendentes, nada é enviado.
- Só afeta o canal **e-mail**. O canal **sistema** (sino e janela de alertas) não muda.

Exemplo do que o usuário recebe (um e-mail só):

```
Assunto: [Friday] Resumo diário de alertas, 24/11/2026 (5 alertas em 2 projetos)

COMUN-CAIXA                                   [Abrir projeto]
  Prazo       Etapa 2: Oficinas comunitárias  vence em 5 dias (24/11/2026)
  Pagamento   Bolsas de Monitores             R$ 12.000,00 em 2 dias (26/11/2026)
CARCINI-BNB                                   [Abrir projeto]
  Orçamento   Crítico Orçamentário (90%)      92,4% do orçamento consumido
  ...
```

---

## 2. O que já existe (mapa do sistema)

### 2.1 Fluxo atual de um alerta por e-mail
```
Gatilho
  ├─ Rotina diária (agendador)  → RotinaAgendadaService._executar
  │     ├─ MonitoramentoService.executar_rotina_diaria_cronograma  (prazo + pagamento)
  │     └─ MonitoramentoService.monitorar_financeiro_projeto       (orçamento, por projeto)
  └─ Salvar/editar lançamento   → DeducaoService.criar/atualizar → monitorar_financeiro_projeto (só orçamento)

Monitor (cronograma.py | pagamento.py | financeiro.py) decide se dispara:
  condição atingida  E  NotificacoesMonitoramentoService.pode_notificar(notificacao, agora)
        │
        ▼
  _despachar_alerta_*  (um por monitor)
     1. notificacoes.registrar_disparo(...)           → grava notificacoes.ultimo_envio + log DISPARAR_ALERTA
     2. notificacoes.obter_destinatarios_ativos(limiar.projeto_id)   → lista de E-MAILS (strings)
     3. envio_email_service.enviar_alerta_<tipo>(destinatarios=[...], ..., link_projeto, link_intervalo)
     4. notificacoes.despachar_email_seguro(corotina)  → fire-and-forget (engole exceções)
```

### 2.2 Arquivos e funções relevantes (Backend, `src/`)
| Arquivo | O que tem | Por que importa aqui |
|---|---|---|
| `services/monitoramento/notificacoes.py` | `NotificacoesMonitoramentoService`: `obter_ou_criar`, `pode_notificar` (conta **dias de calendário**), `registrar_disparo`, `obter_destinatarios_ativos(projeto_id)`, `despachar_email_seguro`, `link_do_projeto(projeto_id, aba=None)`, `link_do_intervalo(notificacao_id)` | **Ponto de corte:** é aqui que se separa "na hora" de "resumo". |
| `services/monitoramento/cronograma.py`, `pagamento.py`, `financeiro.py` | `_despachar_alerta_cronograma`, `_despachar_lembrete`, `_despachar_alerta_financeiro` | Cada um monta o contexto do e-mail e chama `enviar_alerta_*`. É daí que sairão os **dados do item do resumo**. |
| `services/envio_email_service.py` | `EnvioEmailService`: `renderizar_template`, `enviar_email(destinatarios, assunto, corpo_html) -> bool`, `enviar_alerta_financeiro/cronograma/pagamento`, `enviar_recuperacao_senha` | Onde entra `enviar_resumo_diario`. |
| `templates/emails/` | `base_email.html` (layout, estilos `.btn` e `.btn-secundario`, rodapé), `alerta_cronograma.html`, `alerta_financeiro.html`, `alerta_pagamento.html`, `recuperacao_senha.html` | Novo: `resumo_diario.html`. |
| `services/rotina_agendada_service.py` | `RotinaAgendadaService.executar_se_pendente(data)` e `_executar(data)`; usa `ExecucaoRotina` | **Onde o resumo será enviado** (passo depois dos monitores). |
| `core/agendador.py` | `laco_agendador` (checa a cada 60 s), `rodar_rotina(data)`, `deve_rodar`, `agora_local` | Roda a rotina em thread (`asyncio.to_thread`), sessão própria (`SessionLocal`). Não precisa mudar. |
| `core/config.py` | `Settings`: `ROTINA_HORARIO`, `ROTINA_FUSO`, `AGENDADOR_ATIVO`, `agendador_ligado`, `FRONTEND_URL`, `MAIL_*` | Novas variáveis do resumo entram aqui. |
| `models/destinatario_email.py` | `DestinatarioEmail`: `nome`, `email` (único), `ativo`, `usuario_id` (opcional, único, FK `usuarios`) | Ganha a coluna do modo de envio. |
| `repositories/destinatario_email_repository.py` | `listar_ativos(skip=0, limit=100, projeto_id=None)` (filtra usuário inativo e projetos escolhidos), `buscar_por_usuario`, `buscar_por_email`, `email_existe` | Ponto de partida do filtro de destinatários. **Atenção ao `limit=100`.** |
| `models/usuario_preferencia.py` | `UsuarioPreferencia`: `tema`, `alertas_sistema`, `todos_os_projetos` | Preferências de alerta do usuário (canais e projetos). |
| `services/alertas_usuario_service.py` | `AlertasUsuarioService`: `canais(usuario)`, `definir_canais`, `filtro_sistema`, `estado_do_projeto`, `definir_projeto` | Regras de canais e projetos por usuário. |
| `services/destinatario_email_service.py` | `DestinatarioEmailService`: CRUD + `definir_para_usuario(usuario, receber)` (liga/desliga o canal e-mail de um usuário; o e-mail é o do login) | Onde o modo de envio de usuário será gravado. |
| `services/usuario_preferencia_service.py`, `schemas/usuario_preferencia_schema.py`, `routers/usuarios_router.py` | `PUT/GET /usuarios/me/preferencias` com `receber_alertas_email`, `receber_alertas_sistema`, `todos_os_projetos`, `tema` | Rota onde o novo campo do modo entra. |
| `models/execucao_rotina.py`, `repositories/execucao_rotina_repository.py` | `ExecucaoRotina` (`data` única, `iniciada_em`, `concluida_em`, `alertas_disparados`); `reivindicar`, `concluir`, `liberar` | Garante **uma execução por dia**; reaproveitar. |
| `models/logs.py` | `AcaoAuditoria` (enum: `DISPARAR_ALERTA`, `RESOLVER_ALERTA`, `EXECUTAR_ROTINA`, ...) | Nova ação sugerida: `ENVIAR_RESUMO`. |
| `.architecture.json` | Regras de arquitetura (ver seção 12) | **Atualizar** `repo_boundary` ao criar repositório novo. |

### 2.3 Regras de destinatário que já valem (não quebrar)
- **Destinatário de usuário** (`usuario_id` preenchido): recebe só se `ativo`, usuário `ATIVO`, e (recebe de todos os projetos **ou** marcou o projeto do alerta). Sem `UsuarioPreferencia` gravada = recebe de todos.
- **Destinatário avulso** (`usuario_id` nulo; caixas compartilhadas): recebe **todos** os alertas de **todos** os projetos, sempre.
- O canal e-mail de um usuário liga/desliga em `PUT /usuarios/me/preferencias` (`receber_alertas_email`); o modo "resumo" deve respeitar essa mesma chave e **não** ressuscitar quem desligou o e-mail.

### 2.4 O que o Frontend tem hoje
| Arquivo | O que tem |
|---|---|
| `src/components/PreferenciasDoMenu.jsx` | `AlertasDoUsuario`: grupo "Receber alertas" com interruptores **Por e-mail** e **No sistema** e "Receber de todos os projetos"; usa `Interruptor` (`src/components/Interruptor.jsx`). **É aqui que entra o seletor do modo.** |
| `src/api/servicos.js` | `servicos.preferencias.obter()` / `.atualizar(dados)` (aceita objeto parcial); `servicos.notificacoes.statusDaRotina()` |
| `src/hooks/useDados.js` | `useStatusDaRotina` (horário e última execução) |
| `src/api/mock/alertas.js`, `src/api/mock/handler.js` | Mock das preferências de alerta (`canais`, `definirPreferenciasDeAlertas`) e do status da rotina |
| `src/pages/Historico.jsx` | Rótulos das ações de auditoria (`acoes`) |
| `src/testes/telas/alertas-por-email.test.jsx`, `src/testes/integracao/alertas-por-email.integracao.js` | Modelos de teste de tela e de integração para esta área |
| `docs/ESTRUTURA.md`, `README.md` | Lista de arquivos e regras; atualizar ao final |

---

## 3. Decisões

### 3.1 Já combinadas
- O resumo é **opcional por pessoa**; o padrão continua "na hora" (nada muda para quem não escolher).
- Pertence à **2.0** (não entrou na 1.1) e depende do **agendador diário** da 1.1 (já existe).
- Usa o **horário fixo da rotina diária** (`ROTINA_HORARIO`), igual para todos. **Horário por usuário fica fora do escopo** (ver seção 13).
- **Sem resumo vazio.**
- Só o canal **e-mail**; sistema não muda.

### 3.2 Confirmadas (D1 a D7)
Todas as recomendações abaixo foram **confirmadas** como decisões do projeto.
| # | Pergunta | Decisão (confirmada) | Por quê |
|---|---|---|---|
| D1 | Os alertas de **orçamento** (que disparam na hora, ao salvar um lançamento) entram no resumo de quem escolheu "resumo"? | **Sim.** | Senão a pessoa que pediu "um e-mail por dia" ainda recebe e-mails soltos. |
| D2 | **Endereços avulsos** podem escolher o modo? | **Sim**: o modo fica na linha de `destinatarios_email` (vale para usuário e avulso). | Uma só fonte de verdade; caixas compartilhadas também se beneficiam. Exige expor `modo_envio` nas rotas de `/configuracoes/destinatarios-email` (e, se quiser, uma tela). |
| D3 | O que fazer com itens **pendentes que não conseguiram ser enviados** (SMTP fora)? | **Ficam pendentes** e entram no resumo do dia seguinte; itens com mais de `RESUMO_RETENCAO_DIAS` (padrão **7**) são descartados. | Evita perder alerta e evita fila infinita. |
| D4 | O mesmo alerta dispara de novo antes do resumo sair (ex.: intervalo de 1 dia e SMTP fora por 2 dias): vira duas linhas? | **Não:** fica **uma linha pendente por (destinatário, notificação)**, sempre a mais recente. | O resumo mostra o estado atual, sem repetir. |
| D5 | Nome do modo e valores | `ModoEnvioEmail`: `IMEDIATO` (padrão) e `RESUMO_DIARIO`. Campo da API: `email_modo` (usuário) / `modo_envio` (destinatário). | Ver seção 5. |
| D6 | O usuário muda o modo com o e-mail **desligado**? | **Recusar com 422** ("Ligue o canal e-mail antes"). Na mesma requisição que liga o e-mail, aceitar. O seletor no Frontend só aparece com o e-mail ligado. | Evita estado confuso. A linha do destinatário preserva o modo ao desligar o e-mail. |
| D7 | Quando o usuário **troca de "resumo" para "na hora"** e há itens pendentes? | Os pendentes **ainda saem no próximo resumo** (não se perdem, não saem soltos). | Simples e previsível; documentar na tela. |

> Se uma decisão mudar, ajuste a seção correspondente deste documento **antes** de implementar, para o arquivo continuar sendo a fonte de verdade.

---

## 4. Desenho

### 4.1 Modelo de dados

**1) Coluna nova em `destinatarios_email`:**
- `modo_envio` `String(20)`, `NOT NULL`, `server_default 'IMEDIATO'`. Enum Python `ModoEnvioEmail(str, Enum)` em `models/enums.py`: `IMEDIATO = "IMEDIATO"`, `RESUMO_DIARIO = "RESUMO_DIARIO"`. Seguir o padrão das outras colunas de enum do projeto (`SAEnum(..., native_enum=False, length=...)`, ver `models/logs.py`), para **não** precisar de migração de enum no banco.

**2) Tabela nova `itens_resumo_email`** (modelo `ItemResumoEmail`, em `models/item_resumo_email.py`, exportar em `models/__init__.py`):

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | UUID PK | |
| `destinatario_id` | UUID FK `destinatarios_email.id` `ON DELETE CASCADE`, índice | Uma linha **por destinatário** (fan-out no momento do disparo). |
| `notificacao_id` | UUID FK `notificacoes.id` `ON DELETE CASCADE`, índice | |
| `projeto_id` | UUID FK `projetos.id` `ON DELETE CASCADE`, índice | Para agrupar no e-mail. |
| `carater` | `String(20)` | `CRONOGRAMA`, `FINANCEIRO` ou `PAGAMENTO` (enum `CaracterLimiar`). |
| `dados` | `Text` (JSON) | **Snapshot** do que o e-mail individual mostraria, mais a referência da entidade monitorada (ver 4.3). |
| `criado_em` | `DateTime` | Quando o alerta disparou. |
| `enviado_em` | `DateTime`, nulo | Preenchido quando o resumo que contém o item foi **enviado com sucesso**. |

- **Único parcial** `(destinatario_id, notificacao_id)` enquanto `enviado_em IS NULL` (decisão D4). **Garanta no banco, não só no código:** o alerta de orçamento dispara ao salvar um lançamento e pode concorrer com a rotina das 07:00, criando duas linhas pendentes para o mesmo par. Declare o índice único parcial no modelo e na migração com `Index(..., unique=True, postgresql_where=..., sqlite_where=...)`; o SQLAlchemy aceita os dois dialetos, então os testes em SQLite também exercitam a restrição. No código, continue consultando e atualizando a linha pendente existente (caminho normal) e trate a violação do índice como "já existe": releia e atualize.
- Itens já enviados podem ser apagados depois de alguns dias (limpeza oportunista ao final da rotina) ou mantidos para histórico. Recomendação: **manter 30 dias** e apagar na rotina (`RESUMO_HISTORICO_DIAS`, opcional).

**3) (Opcional) coluna em `execucoes_rotina`:** `resumos_enviados` inteiro, para o rodapé de status e o log de auditoria. Se não criar, registre a contagem só na descrição do log `ENVIAR_RESUMO`.

### 4.2 Fluxo

**Na hora do disparo (os três monitores):** hoje cada `_despachar_*` chama `obter_destinatarios_ativos(projeto_id)` (só e-mails) e envia um e-mail para a lista inteira. Passa a ser:

```
destinatarios = DestinatarioEmailRepository.listar_ativos(projeto_id=...)   # objetos, não só e-mails
imediatos = [d for d in destinatarios if d.modo_envio == IMEDIATO]
resumo    = [d for d in destinatarios if d.modo_envio == RESUMO_DIARIO]

registrar_disparo(...)                                  # como hoje (ultimo_envio + log), UMA vez
para d in resumo: notificacoes.enfileirar_para_resumo(d, notificacao, limiar.projeto_id, carater, dados)
se imediatos: envia o e-mail individual como hoje, SÓ para os imediatos
```
- **O alerta no sistema (sino) e o `ultimo_envio` não mudam**: o disparo continua sendo um evento único; só o e-mail é redirecionado.
- Se `imediatos` e `resumo` estão ambos vazios, o `logger.warning` atual ("nenhum destinatário ativo") continua valendo.
- Refatore **uma vez** (em `NotificacoesMonitoramentoService`) em vez de copiar a lógica nos três monitores: por exemplo `distribuir_alerta(limiar, notificacao, dados_do_item, enviar_imediato)` onde `enviar_imediato(emails)` é a corrotina específica de cada tipo.
- **Refatore antes de mudar o comportamento:** o primeiro commit leva a lógica de destinatários dos três monitores para `distribuir_alerta` **sem alterar nenhum resultado** (todos os destinatários ainda são tratados como imediatos) e com a suíte antiga passando. Só no commit seguinte entra a separação imediatos × resumo e o enfileiramento. Assim o risco de regressão fica isolado e o diff do enfileiramento fica pequeno.

**Na rotina diária** (`RotinaAgendadaService`): depois dos monitores, em `_executar`, chamar o novo passo:
```
disparados = ... (como hoje)
enviados = ResumoDiarioService(db).enviar_pendentes(data)     # NOVO
```
- O passo do resumo **roda sempre**, mesmo quando os monitores não dispararam nada novo hoje: pode haver pendentes de ontem (SMTP fora) ou do orçamento disparado durante o dia.
- **Falha de envio de um destinatário não derruba a rotina:** capture por destinatário, registre com `logger.error`, deixe os itens pendentes e siga. A rotina continua marcada como concluída (os monitores já fizeram seu trabalho).
- Ordem dentro de `_executar`: monitores primeiro, resumo depois.

### 4.3 Conteúdo do item (`dados`)
Guarde exatamente o necessário para montar a linha do resumo **sem reavaliar** nada, porque o estado pode mudar até o envio (etapa concluída, lançamento pago):

| `carater` | Campos de `dados` |
|---|---|
| `CRONOGRAMA` | `limiar_nome`, `item_nome`, `dias_restantes`, `data_limite_fmt` |
| `PAGAMENTO` | `limiar_nome`, `rubrica_nome`, `valor_fmt`, `data_prevista_fmt`, `dias_restantes`, `favorecido`, `nota_fiscal` |
| `FINANCEIRO` | `limiar_nome`, `nome_alvo`, `porcentagem_gasta` (**sem valores em R$**, igual ao e-mail individual, que omite valores de propósito) |

Todos eles já existem como argumentos de `enviar_alerta_*`; reaproveite os mesmos nomes. Datas e valores já formatados em texto (`DD/MM/AAAA`, `R$ 1.234,56`) para o template não calcular nada.

**Antes de enviar, descarte itens obsoletos** (recomendado). Atenção: **a tabela `notificacoes` do Backend não tem coluna de "resolvida"** (o campo `resolvido` que aparece no mock do Frontend não existe no Backend real). Quando uma etapa é concluída, um produto entregue ou um lançamento pago, os monitores simplesmente **param de disparar** (e `registrar_resolucao` só grava um log `RESOLVER_ALERTA`). Portanto, para saber se um item pendente ainda vale, é preciso **revalidar a entidade** no momento do envio. Para isso, guarde também em `dados` a referência da entidade monitorada:

| `carater` | Referência a guardar | Revalidação no envio (descarta se...) |
|---|---|---|
| `CRONOGRAMA` | `escopo` e `escopo_id` do limiar (`PROJETO`, `META`, `ETAPA` ou `PRODUTO`) | etapa `CONCLUIDA` ou inativa; produto `ENTREGUE` ou inativo; meta inativa; projeto inativo |
| `PAGAMENTO` | `deducao_id` | lançamento inativo, `PAGO`, ou projeto/rubrica inativos |
| `FINANCEIRO` | `escopo` e `escopo_id` do limiar (`PROJETO` ou `RUBRICA`) | rubrica ou projeto inativos |

**Implemente em duas etapas, em commits separados:** (1) versão mínima, descartar só quando o **projeto** estiver inativo; (2) revalidação completa da tabela acima, que evita avisar de algo já resolvido. A etapa 2 é a parte mais trabalhosa e sujeita a erro; separá-la mantém o envio revisável e funcional sem ela. Em qualquer caso, registre quantos itens foram descartados no log. Os modelos (`Etapa`, `Produto`, `DeducoesMensais`, `Rubrica`, `Meta`) e os enums (`StatusCronograma.CONCLUIDA`, `StatusProduto.ENTREGUE`, `SituacaoFinanceira.PAGO`) estão em `src/models/`; as consultas devem ficar em repositórios (regras da seção 12).

### 4.4 O e-mail
- **Um e-mail por destinatário** (não uma mensagem com vários destinatários). `EnvioEmailService.enviar_email` hoje coloca **todos** os destinatários no cabeçalho `To`: nos e-mails individuais atuais, isso expõe os endereços entre si. **No resumo, envie individualmente**, uma chamada de `enviar_email([email], ...)` por pessoa.
- Novo método `EnvioEmailService.enviar_resumo_diario(destinatario_email, nome, data_fmt, grupos, link_central) -> bool` e novo template `templates/emails/resumo_diario.html` (estende `base_email.html`, reaproveita `.badge`, `.btn`, `.btn-secundario`).
- **Assunto:** `[Friday] Resumo diário de alertas, DD/MM/AAAA (N alertas em M projetos)`. Em desenvolvimento o prefixo `[TESTE LOCAL]` já é aplicado por `enviar_email`.
- **Estrutura:** saudação com o nome; blocos **por projeto** (ordenar por quantidade/urgência), cada bloco com botão **Abrir projeto** (`link_do_projeto(projeto_id)`); dentro, os itens agrupados por tipo (Prazo, Pagamento, Orçamento) com uma linha por item, **dias restantes em destaque** (vermelho quando ≤ 5 ou vencido, como em `alerta_cronograma.html`); rodapé com o botão **Abrir central de alertas** (`FRONTEND_URL/dashboard`) e uma frase explicando como voltar a receber "na hora" (menu do usuário > Por e-mail).
- **Limite de tamanho:** se houver muitos itens (ex.: > 50), mostrar os mais urgentes e "e mais N alertas no sistema", com link para a central.
- **Escape:** o Jinja do projeto usa `select_autoescape(["html", "xml"])`; não use `|safe` em dados vindos do banco.
- O link "Mudar o intervalo destes avisos" por item é **opcional** no resumo (o intervalo continua editável no sistema); se incluir, use `link_do_intervalo(notificacao_id)`.

### 4.5 Marcar como enviado
Marque `enviado_em` **somente depois** de `enviar_email` devolver `True`. Atenção ao contrato atual de `enviar_email`:
- devolve `False` quando `MAIL_ENABLED=False` ou sem destinatário;
- devolve `True` quando está em modo simulado (sem senha SMTP configurada, apenas loga);
- devolve `False` em falha de SMTP (loga o erro).

Portanto: com `MAIL_ENABLED=False`, **não envie nem marque** (deixe pendente); trate isso como "e-mail desligado" (`logger.info`), e deixe a retenção (D3) limpar o que ficar velho.

Para obter o resultado da corrotina dentro do código síncrono da rotina (que já roda numa thread sem loop), use `asyncio.run(servico.enviar_resumo_diario(...))` e leia o `bool`. **Não** use `despachar_email_seguro` aqui (ele é "dispare e esqueça" e engole o resultado).

**Cuidado com `asyncio.run`:** ele só funciona porque `rodar_rotina` usa `asyncio.to_thread`, ou seja, **sem loop ativo na thread**. Se `_executar` for chamado de dentro de um loop (um teste assíncrono, uma rota `async`), `asyncio.run` levanta `RuntimeError`. Isole a chamada num único ponto (um método auxiliar do `ResumoDiarioService`) e inclua um teste que cubra o caminho da rotina em thread e o caso chamado de fora de qualquer loop.

### 4.6 Idempotência e concorrência
- A rotina inteira já é protegida por `ExecucaoRotina` (uma por dia, `data` única). Reaproveite: o resumo roda **dentro** dessa execução, então não há dois resumos no mesmo dia, mesmo com duas instâncias.
- Mesmo assim, torne o envio **seguro contra repetição**: marque `enviado_em` no mesmo commit em que registra o sucesso, e processe por destinatário (um commit por destinatário), para que uma falha no meio não reenvie quem já recebeu.
- Se a rotina for chamada à mão (`POST /notificacoes/rotina-diaria-cronograma`) mais de uma vez, ela **não** envia resumo (essa rota só roda os monitores de prazo e pagamento, sem o passo novo). Se quiser que o resumo também possa ser disparado à mão, crie uma rota própria (ver seção 5, opcional).

### 4.7 Auditoria
- Nova ação `ENVIAR_RESUMO` em `AcaoAuditoria` (coluna não nativa, sem migração de enum), registrada **uma vez por execução** com a contagem (`"Resumo diário de DD/MM/AAAA: N e-mail(s) enviado(s), M alerta(s)."`) via `LogRepository.criar_log(acao="ENVIAR_RESUMO", entidade="ROTINA", ...)`, no mesmo estilo de `EXECUTAR_ROTINA`.
- Frontend: rótulo "Resumo diário enviado" no `Historico.jsx`.

### 4.8 Configuração (`.env` / `core/config.py` / `.env.example`)
| Variável | Padrão | Uso |
|---|---|---|
| `RESUMO_RETENCAO_DIAS` | `7` | Itens pendentes mais velhos que isso são descartados (D3). |
| `RESUMO_MAX_ITENS_EMAIL` | `50` | Teto de itens listados num e-mail (4.4). |
| (opcional) `RESUMO_HISTORICO_DIAS` | `30` | Quanto tempo manter itens já enviados. |

O horário **não** ganha variável própria: é o `ROTINA_HORARIO` (decisão 3.1).

---

## 5. API

### 5.1 Preferências do usuário logado
`GET` e `PUT /usuarios/me/preferencias` (já existem) ganham `email_modo`:

```jsonc
// GET resposta (acrescentar)
{
  "tema": "claro",
  "receber_alertas_email": true,
  "receber_alertas_sistema": true,
  "todos_os_projetos": true,
  "email_modo": "RESUMO_DIARIO"      // novo: "IMEDIATO" (padrão) | "RESUMO_DIARIO"
}

// PUT corpo (acrescentar, opcional; extra="forbid" continua valendo)
{ "email_modo": "RESUMO_DIARIO" }
```
- `email_modo` reflete `destinatarios_email.modo_envio` do destinatário **ligado ao usuário**. Sem linha de destinatário ainda, devolve `"IMEDIATO"`.
- `PUT` com `email_modo` e o canal e-mail desligado → `422` (D6), **exceto** quando o mesmo corpo traz `receber_alertas_email: true` (aplique primeiro os canais, depois o modo).
- Implementação: `UsuarioPreferenciaService.atualizar_preferencias` → `AlertasUsuarioService` (novo método `definir_modo_email(usuario, modo)` usando `DestinatarioEmailRepository.buscar_por_usuario`). Siga o estilo dos métodos `definir_canais` e `definir_todos_os_projetos`.

### 5.2 Destinatários avulsos (decisão D2)
`/configuracoes/destinatarios-email` (routers/destinatario_email_router.py): acrescentar `modo_envio` (padrão `"IMEDIATO"`) em `DestinatarioEmailCreate`, `DestinatarioEmailUpdate` e `DestinatarioEmailResponse` (`schemas/destinatario_email_schema.py`) e em `DestinatarioEmailService.criar/atualizar`.

### 5.3 Rotas opcionais (não essenciais)
- `POST /notificacoes/resumo-diario/enviar`: dispara o passo do resumo à mão (útil para testar em homologação). Se criar, proteja com os mesmos cuidados da rota da rotina e **registre na auditoria**.
- `GET /notificacoes/rotina-diaria/status`: pode incluir `resumos_enviados` da última execução.

### 5.4 O que **não** muda
`GET /notificacoes`, os filtros de canal sistema e de projetos, o intervalo entre avisos, os e-mails individuais (só deixam de ir para quem escolheu o resumo).

---

## 6. Frontend

### 6.1 Seletor no menu do usuário
Em `AlertasDoUsuario` (`src/components/PreferenciasDoMenu.jsx`), logo **abaixo do interruptor "Por e-mail"**, visível **só com o e-mail ligado**:

```
Por e-mail                      [●━]   admin@sigpro.org
  Como receber:  (•) Na hora   ( ) Resumo diário às 07:00
No sistema                      [●━]
```
- Dois botões de rádio (`role="radiogroup"`, nome acessível "Como receber os e-mails de alerta") com "Na hora" e "Resumo diário às HH:MM". O horário vem de `useStatusDaRotina` (`horario`); se o status não carregar, mostre só "Resumo diário".
- Texto de apoio curto no resumo: "Um e-mail por dia com todos os alertas, em vez de um por alerta."
- Estilo: o mesmo do restante do menu (Tailwind, variáveis `--color-*`); não crie dependência nova.
- Chamada: `servicos.preferencias.atualizar({ emailModo: 'RESUMO_DIARIO' })` (o `client.js` converte camelCase ⇄ snake_case). Reaproveite a mutação já existente no componente (`alterar`), que atualiza o cache `[CHAVES.preferencias, usuario.id]`.
- Erro `422` (ex.: e-mail desligado em outra aba): mostre a mensagem no `role="alert"` que o componente já tem.
- Ao desligar o e-mail, o seletor some; ao religar, volta com o modo salvo.

### 6.2 Mock (`src/api/mock/`)
- `alertas.js`: `canais(u)` passa a devolver também `emailModo: u.emailModo ?? 'IMEDIATO'`; `definirPreferenciasDeAlertas` aceita `emailModo` (validar `IMEDIATO`/`RESUMO_DIARIO` → `422`; recusar com e-mail desligado, como o Backend, exceto no mesmo corpo que liga o e-mail).
- `handler.js`: o bloco de `/usuarios/me/preferencias` precisa aceitar `emailModo` em `aceitos` e devolvê-lo na resposta; o `ler()` de `crud.js` já remove campos internos de usuário do mock (`todosOsProjetos`, `projetosAlertas`, `receberAlertasSistema`): **acrescente `emailModo`** à lista para não vazar em `/usuarios/me`.

### 6.3 Histórico
`src/pages/Historico.jsx`: adicionar `{ valor: 'ENVIAR_RESUMO', rotulo: 'Resumo diário enviado', ... }` em `acoes`.

### 6.4 Documentação do Frontend
Atualizar `README.md` (bloco "Alertas (canais e projetos)") e `docs/ESTRUTURA.md` (linha de `PreferenciasDoMenu.jsx`). Rodar `npm run contrato` só se mudar spec de formulário (esta funcionalidade, por si só, não muda).

---

## 7. Migração do banco

Uma migração Alembic nova, **depois** de `e1f2a3b4c5d6` (a última da 1.1; confira com `ls alembic/versions` e `grep down_revision`):

- `destinatarios_email.modo_envio` (`String(20)`, `NOT NULL`, `server_default 'IMEDIATO'`);
- tabela `itens_resumo_email` (com índices e FKs `ON DELETE CASCADE` da seção 4.1);
- (opcional) `execucoes_rotina.resumos_enviados` inteiro, `server_default 0`.

Escreva `downgrade()`. Use `op.batch_alter_table` ao alterar tabela existente (padrão das migrações do projeto, que facilita SQLite).

**As migrações do projeto não rodam inteiras em SQLite** (uma migração antiga usa `ALTER` de constraint). Por isso:
- para testar localmente com SQLite, crie as tabelas pelos modelos: `uv run python -c "from src.core.database import Base, engine; import src.models; Base.metadata.create_all(engine)"`;
- a migração nova deve ser verificada em **Postgres** (`uv run alembic upgrade head`) antes de ir para produção; se não puder, **diga isso explicitamente no PR**, como foi feito na 1.1. Há um modelo de teste de migração isolada em `tests/test_migracao_canais.py` (carrega o arquivo da migração, monta o esquema antigo à mão e roda `upgrade()` num SQLite em memória); siga o mesmo padrão se a migração tiver cópia de dados (esta, em princípio, não tem).

Dados existentes: todo destinatário atual fica `IMEDIATO` (o `server_default` cobre isso). **Nada muda para quem não escolher o resumo.**

---

## 8. Casos de borda

| Situação | Comportamento esperado |
|---|---|
| Nenhum item pendente | Não envia e-mail, não registra `ENVIAR_RESUMO` com contagem > 0 (pode registrar 0 ou nada; escolha uma regra e teste). |
| Mesmo alerta dispara duas vezes antes do envio | Uma linha pendente por (destinatário, notificação); a segunda atualiza `dados` e `criado_em` (D4). |
| SMTP falha para um destinatário | Itens dele ficam pendentes; os outros destinatários recebem normalmente; rotina conclui. |
| SMTP fora por vários dias | No dia em que voltar, um único resumo com os itens vigentes; os mais velhos que `RESUMO_RETENCAO_DIAS` são descartados. |
| Usuário inativado ou canal e-mail desligado entre o disparo e o envio | Não envia (verificar `ativo` do destinatário e `status` do usuário **no momento do envio**); itens ficam pendentes até a retenção os limpar. |
| Destinatário excluído | `ON DELETE CASCADE` apaga os itens. |
| Projeto inativado entre o disparo e o envio | Descartar o item no envio (4.3). |
| Item resolvido entre o disparo e o envio (etapa concluída, produto entregue, lançamento pago) | Descartar o item no envio, revalidando a entidade (4.3; a tabela `notificacoes` não tem coluna "resolvida"). |
| Usuário muda de "resumo" para "na hora" com itens pendentes | Pendentes saem no **próximo** resumo (D7). Um aviso na tela é opcional. |
| Usuário muda o modo e o e-mail está desligado | `422` (D6). |
| Usuário escolheu só alguns projetos | O filtro de projetos **já** é aplicado em `listar_ativos(projeto_id=...)` na hora do enfileiramento; o resumo não precisa filtrar de novo. |
| Mesmo e-mail em usuário e em avulso | Impossível: `destinatarios_email.email` é único; um avulso com o e-mail do usuário é "adotado" por `definir_para_usuario`. |
| Servidor fora do ar às 07:00 | O agendador recupera o dia ao voltar (já implementado); o resumo sai nessa execução. |
| Mais de 100 destinatários | `listar_ativos` tem `limit=100` por padrão: **faça paginação** (loop com `skip`) ou chame com `limit` maior no passo do resumo; não deixe destinatários de fora silenciosamente (existe um limite semelhante em `obter_destinatarios_ativos`, que é anterior a esta funcionalidade). |
| Fuso horário | A data do resumo é a data local de `agora_local()` (fuso `ROTINA_FUSO`); use a mesma `data` que a rotina recebe em `executar_se_pendente(data)`. |
| Ambiente de desenvolvimento | O agendador fica desligado por padrão (`agendador_ligado`), então o resumo só roda se for acionado à mão ou com `AGENDADOR_ATIVO=true`; `MAIL_ENABLED=False` não envia (4.5). |

---

## 9. Plano de testes

Siga os padrões já usados: **Backend** com `unittest` + SQLite em memória (`StaticPool`) + `TestClient` com `dependency_overrides` (`get_db`, `obter_usuario_atual`), como em `tests/test_alertas_por_projeto.py` e `tests/test_agendador.py` (há ali uma classe `_EnvioQueGuarda` que captura o que seria enviado sem enviar; reaproveite a ideia para o resumo).

### 9.1 Backend (arquivo sugerido: `tests/test_resumo_diario.py`)
**Modelo e preferência**
- `test_modo_padrao_e_imediato` (destinatário novo e usuário sem linha).
- `test_usuario_define_resumo_diario_pelas_preferencias_e_volta_a_imediato`.
- `test_definir_modo_com_email_desligado_da_422` e `test_ligar_email_e_definir_modo_na_mesma_requisicao`.
- `test_modo_sobrevive_a_desligar_e_religar_o_email`.
- `test_avulso_aceita_modo_envio_pela_rota_de_destinatarios`.

**Enfileiramento (monitores)**
- `test_alerta_de_prazo_vai_para_a_fila_de_quem_escolheu_resumo_e_email_na_hora_para_os_demais`.
- O mesmo para **pagamento** e **orçamento** (um teste por tipo).
- `test_disparo_registra_ultimo_envio_e_auditoria_mesmo_so_com_resumo` (o disparo continua um evento único; o sino não muda).
- `test_alerta_repetido_antes_do_envio_atualiza_a_mesma_linha` (D4).
- `test_respeita_escolha_de_projetos` (usuário que só marcou o projeto A não enfileira alerta do projeto B).
- `test_sem_destinatarios_nao_enfileira_e_loga_aviso`.

**Envio do resumo**
- `test_envia_um_email_por_destinatario_com_itens_agrupados_por_projeto` (um `enviar_email([email], ...)` por pessoa; **nunca** vários destinatários no mesmo e-mail).
- `test_marca_enviado_em_so_quando_o_envio_deu_certo`.
- `test_falha_de_um_destinatario_nao_impede_os_outros_e_deixa_pendente`.
- `test_sem_pendentes_nao_envia_nada`.
- `test_mail_desativado_nao_envia_nem_marca`.
- `test_descarta_itens_de_etapa_concluida_produto_entregue_lancamento_pago_e_projeto_inativo` (um caso por tipo).
- `test_descarta_itens_mais_velhos_que_a_retencao`.
- `test_pendentes_de_ontem_entram_no_resumo_de_hoje`.
- `test_nao_envia_para_usuario_inativo_nem_canal_desligado`.
- `test_limita_itens_no_email_e_informa_quantos_ficaram_de_fora`.

**Rotina**
- `test_rotina_diaria_envia_o_resumo_depois_dos_monitores` (e que roda mesmo sem alerta novo).
- `test_rotina_conclui_mesmo_com_falha_de_smtp_no_resumo`.
- `test_duas_execucoes_no_mesmo_dia_nao_enviam_dois_resumos` (idempotência via `ExecucaoRotina`).
- `test_registra_auditoria_enviar_resumo`.

**Template**
- Renderizar `resumo_diario.html` com dados de exemplo: contém nome, data, projetos, os três tipos, links (`link_do_projeto`, central), **não** contém valores em R$ nos itens de orçamento, escapa HTML em nomes de projeto (`<script>`).

### 9.2 Frontend
- **Tela** (`src/testes/telas/resumo-diario-email.test.jsx`, modelo: `alertas-por-email.test.jsx`): o seletor só aparece com o e-mail ligado; "Na hora" vem marcado por padrão; escolher "Resumo diário" grava `emailModo` e persiste; o horário aparece no rótulo (vindo do status); desligar e religar o e-mail preserva o modo; o erro 422 aparece no `role="alert"`.
- **Mock**: `emailModo` validado (422 para valor inválido; 422 com e-mail desligado); não vaza em `GET /usuarios/me`.
- **Histórico**: rótulo "Resumo diário enviado" para `ENVIAR_RESUMO`.
- **Integração** (`src/testes/integracao/`, acrescentar ao arquivo `alertas-por-email.integracao.js` ou criar um novo): mudar `emailModo` contra o Backend real, conferir o `GET`, e o `422` com e-mail desligado.
- **Desempenho:** o teto de GETs de `src/testes/desempenho.test.jsx` não deve mudar (o seletor reaproveita consultas que o menu já faz); se mudar, justifique no comentário do teto.
- Rodar: `npm test`, `npm run lint`, `npm run validar-backend`, `npm run test:integracao`.

---

## 10. Critérios de aceite
1. Quem escolhe "Resumo diário" deixa de receber e-mails soltos de prazo, pagamento e orçamento e recebe **um** e-mail por dia, às `ROTINA_HORARIO`, com todos os itens agrupados por projeto e tipo.
2. Quem não escolhe nada continua recebendo exatamente como hoje (nenhum teste antigo muda de resultado).
3. Sem itens, **nenhum** e-mail de resumo é enviado.
4. Falha de SMTP não perde alertas (ficam para o próximo resumo, dentro da retenção) e não derruba a rotina.
5. O sino (canal sistema), o `ultimo_envio`, o intervalo entre avisos e o filtro de projetos continuam funcionando como antes.
6. Cada execução registra a auditoria `ENVIAR_RESUMO`, visível no Histórico.
7. O menu do usuário mostra o seletor só com o e-mail ligado, com o horário real da rotina.
8. Todas as suítes passam (Backend: `uv run pytest`; Frontend: `npm test`) e o `validar-backend` não acusa divergências.
9. A migração foi verificada em Postgres **ou** o PR diz explicitamente que não foi.
10. Documentação atualizada (esta especificação vira "implementado" e `docs/VERSAO_2.0.md`, se criado, descreve a entrega).

---

## 11. Ordem de implementação sugerida
Um commit por passo (mensagens em português, estilo do projeto), testes junto de cada passo:

1. **Backend: modelo e migração** (`ModoEnvioEmail`, `modo_envio`, `ItemResumoEmail`, migração) + teste da migração/modelo.
2. **Backend: preferência** (`email_modo` em `/usuarios/me/preferencias`, `AlertasUsuarioService.definir_modo_email`, `modo_envio` nas rotas de destinatários).
3. **Backend: enfileiramento**, em dois commits:
   - 3a. **refatoração sem mudança de comportamento:** levar o despacho dos três monitores para `NotificacoesMonitoramentoService.distribuir_alerta`, suíte antiga passando (ver 4.2);
   - 3b. separar imediatos × resumo e `enfileirar_para_resumo` (com o índice único parcial de 4.1).
4. **Backend: e-mail** (`resumo_diario.html`, `EnvioEmailService.enviar_resumo_diario`, teste do template).
5. **Backend: serviço do resumo**, em dois commits:
   - 5a. `ResumoDiarioService.enviar_pendentes` com retenção, paginação de destinatários, commit por destinatário, descarte mínimo (só projeto inativo) e ligação em `RotinaAgendadaService._executar`; auditoria `ENVIAR_RESUMO`; `.architecture.json`;
   - 5b. revalidação completa das entidades (etapa, produto, lançamento, rubrica, meta; ver 4.3).
6. **Frontend: mock + seletor + Histórico + testes**; `npm run validar-backend` e integração contra o Backend desta branch.
7. **Documentação**: README (os dois), `docs/ESTRUTURA.md`, `docs/VERSAO_2.0.md` (changelog desta versão, no modelo de `docs/VERSAO_1.1.md`).
8. Push na `feat/versao-2.0`; abrir PR **só se o responsável pedir**.

As decisões D1 a D7 (seção 3.2) já estão confirmadas; a implementação pode começar pelo passo 1.

---

## 12. Armadilhas do repositório

**Backend**
- **`.env` obrigatório:** `Settings` exige `DATABASE_URL` e `SECRET_KEY`; sem eles, até importar `src.core` falha com `Field required`. Para testes: `DATABASE_URL=sqlite:///./teste.db` e `SECRET_KEY=x`. **Não** deixe `MAIL_ENABLED=False` no `.env` ao rodar a suíte: 9 testes de `tests/test_envio_email_service.py` dependem de `MAIL_ENABLED=True` (o padrão).
- **`.architecture.json`** impõe: `no_inline_imports` (sem import dentro de função; já existe **uma exceção** conhecida, em `src/core/agendador.py::rodar_rotina`, por import circular), `cqs_purity` (separar consulta de comando; métodos de leitura não gravam), `dead_code_repos` (método de repositório sem uso é recusado), `repo_boundary` (cada repositório só pode tocar os modelos listados em `allowed_models_per_repo`: **adicione** `"item_resumo_email_repository.py": ["ItemResumoEmail"]` ao criar o repositório novo, e `Usuario`/`DestinatarioEmail` se o repositório de destinatário passar a consultá-los) e `soc_layer_discipline`.
- **Arquitetura em camadas:** Router → Service → Repository → Model; consultas SQL só em repositórios (herdam `BaseRepository`: `criar`, `atualizar(obj, dict)`, `excluir`, `buscar_por_id`, `listar` — `criar`/`atualizar` já fazem `commit`).
- **Alembic não roda em SQLite** do começo ao fim (ver seção 7).
- **`loguru`:** o logger do projeto usa `{}` para formatar, **não** `%s`. Há linhas antigas com `%s` (ex.: em `despachar_email_seguro`) que não formatam; não copie o padrão.
- **`enviar_email` coloca todos os destinatários no `To`:** no resumo, envie um por pessoa (4.4).
- **`despachar_email_seguro`** é fire-and-forget (cria task ou `asyncio.run` e engole exceções); não serve para o resumo, que precisa do resultado (4.5).
- **Tempo e fuso:** use `agora_local()` (de `core/agendador.py`) / a `data` que a rotina já recebe; `datetime.now()` sem fuso aparece em partes do código (`pode_notificar` compara **datas**, de propósito).
- **Rotina em thread:** `rodar_rotina` usa `asyncio.to_thread` e sessão própria; não compartilhe `Session` entre threads.
- **Paginação de destinatários:** `listar_ativos(limit=100)` (ver seção 8).
- **Testes de e-mail:** não envie e-mail de verdade; use um fake com `async def enviar_alerta_*`/`enviar_resumo_diario` (ver `_EnvioQueGuarda` em `tests/test_agendador.py`).
- **Nomes de Enum:** `StatusProduto` usa `PLANEJADO`/`ENTREGUE`; `CaracterLimiar` tem `FINANCEIRO`, `CRONOGRAMA`, `PAGAMENTO`; `EscopoLimiar` tem `PROJETO`, `RUBRICA`, `META`, `ETAPA`, `PRODUTO`, `DEDUCAO`.

**Frontend**
- **Mock e Backend real precisam andar juntos:** os testes de tela usam o backend falso (`src/api/mock`); quando mudar a API, atualize o mock **e** rode `npm run test:integracao` contra o Backend real para pegar divergência.
- **Camel ⇄ snake:** `src/api/client.js` converte automaticamente; no código do Frontend use `emailModo`, na API é `email_modo`.
- **`Interruptor`** (`src/components/Interruptor.jsx`) é um `<button role="switch">`; o nome acessível vem de `aria-labelledby`/`aria-label`. Siga isso no seletor (testes usam `getByRole('switch', { name: ... })` e `getByRole('radio', ...)`).
- **Teto de requisições** em `src/testes/desempenho.test.jsx`: subir um teto exige justificativa em comentário.
- **Prettier:** 6 arquivos antigos não seguem o padrão (`src/data/formatadores.js`, `src/pages/Usuarios.jsx`, `src/testes/a11y/dialogos.test.jsx`, `src/testes/api/http.test.js`, `src/testes/telas/autenticacao-fluxos.test.jsx`, `src/testes/telas/historico.test.jsx`). Não rode `prettier --write` na árvore toda; formate **só** os arquivos que você tocar (`git diff --stat` depois, para não reformatar o que não é seu).
- **Modais** são renderizados no `body` (portal em `Modal.jsx`); testes procuram `role="dialog"`/`"alertdialog"`.

**Geral**
- O README do Backend e o do Frontend têm blocos de documentação por funcionalidade; mantenha-os coerentes com o código ao terminar.
- A pasta do repositório pode estar dentro do iCloud/Documents no Mac do responsável, o que já corrompeu um `.git` uma vez (`packed-refs`). Se `git pull` reclamar de `packed-refs`, ver o passo a passo no histórico de suporte (criar `.git/packed-refs` vazio e `git fetch`).

---

## 13. Fora do escopo
- **Horário e frequência por usuário** (cada pessoa escolher a hora do resumo, ou semanal): o resumo usa o horário único da rotina. Fica para depois.
- **Perfis e permissões** (quem pode se inscrever em quê, restringir alertas financeiros por perfil).
- **Intervalo entre avisos por usuário** (hoje é do alerta, vale para todos).
- Novos canais (WhatsApp, Teams, push) e resumo semanal.
- Resumo do canal **sistema** (o sino já é uma lista).
- Tela de gestão de destinatários avulsos no Frontend (hoje só pela API; a decisão D2 só exige a rota).
- Edição pelo e-mail: os e-mails só levam ao sistema (já é assim).

## 14. Glossário
- **Alerta / notificação:** aviso gerado quando um limiar (regra) é atingido. Uma linha em `notificacoes` por limiar, com `intervalo_notificacao` e `ultimo_envio`.
- **Limiar:** regra de alerta de um projeto (`limiares_projeto`): caráter (`FINANCEIRO`, `CRONOGRAMA`, `PAGAMENTO`), valor, escopo (projeto, rubrica, meta, etapa, produto ou lançamento).
- **Canal:** forma de entrega ao usuário: **e-mail** ou **sistema** (sino e janela de alertas).
- **Destinatário:** linha de `destinatarios_email`: e-mail que recebe alertas. Ligado a um usuário (`usuario_id`) ou **avulso**.
- **Rotina diária / agendador:** execução automática, uma vez por dia (`ROTINA_HORARIO`), que avalia prazos, pagamentos e orçamento (`RotinaAgendadaService`).
- **Na hora (`IMEDIATO`):** um e-mail por alerta, no momento do disparo (comportamento atual).
- **Resumo diário (`RESUMO_DIARIO`):** um e-mail por dia com todos os alertas pendentes da pessoa.
- **Item de resumo:** linha da fila `itens_resumo_email` (um alerta para um destinatário, aguardando o resumo).
