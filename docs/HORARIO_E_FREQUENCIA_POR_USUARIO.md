# Horário e frequência de envio por usuário: especificação e guia de implementação

> **Para quem vai implementar (inclusive uma sessão de IA sem memória do projeto):** este documento descreve o que **já existe**, o que **deve ser feito**, as **decisões** (combinadas e a confirmar), os **testes** e as **armadilhas**.
>
> O arquivo é o mesmo nos dois repositórios (`docs/HORARIO_E_FREQUENCIA_POR_USUARIO.md`). Mexe nos **dois**: Backend (agendador, tabelas, regra de envio, rotas) e Frontend (menu do usuário, mock, testes).
>
> Estado: **especificação escrita, nada implementado.** Branch de trabalho: `feat/versao-2.0`.
>
> Convenções do projeto, comandos e regras de arquitetura: seções 0 e 12 de [`RESUMO_DIARIO_EMAIL.md`](./RESUMO_DIARIO_EMAIL.md). Este documento é **irmão** de [`INTERVALO_POR_USUARIO.md`](./INTERVALO_POR_USUARIO.md) (intervalo entre avisos) e se apoia no resumo diário: **leia os dois antes**.

## Resposta curta: isso precisa de perfis?

**Não.** Horário e frequência são **preferências pessoais**, gravadas para o usuário do token (mesmo padrão de `PUT /usuarios/me/preferencias`). Perfis só importariam para limitar quem muda o horário **global** da rotina (hoje uma variável de ambiente, `ROTINA_HORARIO`), o que fica fora do escopo.

## Sumário
1. [Objetivo](#1-objetivo)
2. [O que já existe](#2-o-que-já-existe)
3. [Conceitos: horário × frequência × intervalo](#3-conceitos)
4. [Decisões](#4-decisões)
5. [Desenho](#5-desenho)
6. [API](#6-api)
7. [Frontend](#7-frontend)
8. [Migração do banco](#8-migração-do-banco)
9. [Casos de borda](#9-casos-de-borda)
10. [Plano de testes](#10-plano-de-testes)
11. [Critérios de aceite](#11-critérios-de-aceite)
12. [Ordem de implementação e dependências](#12-ordem-de-implementação-e-dependências)
13. [Fora do escopo](#13-fora-do-escopo)

---

## 1. Objetivo

Hoje existe **uma rotina para todo mundo**, às **07:00** (`America/Sao_Paulo`), todos os dias. Cada pessoa deveria poder escolher:

- **Horário:** a que horas quer receber os e-mails (e, quando houver, o resumo diário). Ex.: 07:00, 09:00, 17:30.
- **Frequência:** em que dias quer receber. Ex.: todos os dias, só dias úteis, apenas segundas e quintas, uma vez por semana.

Exemplo: A quer tudo às 08:00 em dias úteis; B quer às 17:00 todos os dias; C só às segundas-feiras às 09:00.

---

## 2. O que já existe

- `core/agendador.py`: agendador interno (APScheduler) que dispara **uma vez por dia** em `ROTINA_HORARIO` (padrão `07:00`, fuso `America/Sao_Paulo`), ligado por `AGENDADOR_ATIVO`. Chama `RotinaAgendadaService`.
- `services/rotina_agendada_service.py` e modelo `ExecucaoRotina` (`execucoes_rotina`): executam os monitores (cronograma, pagamento, financeiro) e registram a execução (início, fim, resultado). `GET /notificacoes/rotina-diaria/status` mostra a última.
- Os monitores decidem **se há alerta** (`pode_notificar`, dias de calendário) e **enviam na hora** o e-mail para os destinatários ativos (`NotificacoesMonitoramentoService`).
- Preferências do usuário: `usuario_preferencias` (`alertas_sistema`, `todos_os_projetos`) e `destinatarios_email` (`ativo`, `usuario_id`), editadas em `PUT /usuarios/me/preferencias` (`services/alertas_usuario_service.py`).
- Frontend: menu do usuário (cabeçalho) com canais e projetos (`AlertasModal` e `PreferenciasAlertas`/telas do menu; confirme nomes em `docs/ESTRUTURA.md`); mock em `src/api/mock/`.
- **Não existe** hoje nenhum horário nem frequência por usuário; **o e-mail sai no instante em que a rotina detecta**, igual para todos.

---

## 3. Conceitos

| Conceito | Pergunta que responde | Onde fica |
|---|---|---|
| **Intervalo** (`INTERVALO_POR_USUARIO.md`) | "De quantos em quantos dias o **mesmo alerta** se repete?" | Por alerta e por usuário |
| **Frequência** (este doc) | "Em **quais dias** eu aceito receber e-mails?" | Por usuário (global) |
| **Horário** (este doc) | "A **que horas** do dia o e-mail chega?" | Por usuário (global) |

As três regras se **somam** (todas precisam permitir) para um e-mail sair: o alerta precisa estar devido pelo intervalo **e** hoje ser um dia da frequência **e** o horário da pessoa ter chegado.

---

## 4. Decisões

### 4.1 Já combinadas
- Vale para o **e-mail** (o sino é visto quando a pessoa abre o sistema, sem horário).
- Preferência **pessoal**, sem perfis.
- Pertence à **2.0**.

### 4.2 Recomendadas, **a confirmar com o responsável antes de implementar**
| # | Pergunta | Recomendação | Por quê |
|---|---|---|---|
| H1 | **Como o horário funciona tecnicamente?** | O agendador passa a rodar **a cada hora cheia** (ou a cada 15 min) e, a cada execução, processa **só quem está no horário**. A detecção de alertas continua **uma vez por dia** no `ROTINA_HORARIO` global. | Separa "descobrir alertas" (1×/dia) de "entregar" (por pessoa). Evita rodar os monitores 24 vezes. |
| H2 | Como o e-mail "na hora" (disparo ao salvar um lançamento de orçamento) respeita o horário? | **Passa pela fila**: o disparo grava o item pendente e a entrega sai no próximo horário da pessoa. | Sem isso o horário seria ignorado em parte dos avisos. Exige a fila do resumo diário. |
| H3 | Granularidade do horário | **Hora cheia** (00 a 23) no primeiro momento; `HH:MM` em 15 min fica como evolução. | Simples de testar e de explicar. |
| H4 | Opções de frequência | `diaria`, `dias_uteis` (seg-sex), `dias_da_semana` (lista, ex.: `[0, 3]` = segunda e quinta) e `semanal` (um dia). Na prática `diaria`/`dias_uteis`/`semanal` são atalhos de `dias_da_semana`: **guardar sempre a lista de dias** (0 = segunda … 6 = domingo). | Um só modelo de dados. |
| H5 | O que acontece nos dias **fora** da frequência? | Os itens **acumulam** e saem juntos no próximo dia permitido, em **um resumo** (modo resumo) ou em **um e-mail por alerta devido** (modo na hora, sem repetir o mesmo alerta mais de uma vez). | Ninguém perde aviso por escolher menos dias. |
| H6 | Fuso horário | **Único**, `America/Sao_Paulo` (o do sistema). Fuso por usuário fica fora do escopo. | Evita complexidade; a equipe é local. |
| H7 | Padrão de quem não escolher | Horário = `ROTINA_HORARIO` (07:00); frequência = todos os dias. | Comportamento de hoje, nada muda para ninguém. |
| H8 | Feriados | **Não tratar** (dias úteis = segunda a sexta). | Fora do escopo; lista de feriados é manutenção contínua. |

> Se o responsável decidir diferente, **atualize esta seção antes de implementar**.

---

## 5. Desenho

### 5.1 Modelo de dados
Colunas novas em **`destinatarios_email`** (a entrega de e-mail é por destinatário; mesmo lugar do `modo_envio` do resumo diário):

| Coluna | Tipo | Padrão | Observação |
|---|---|---|---|
| `horario_envio` | `Integer` (0 a 23), `NOT NULL` | hora de `ROTINA_HORARIO` (7) | Em `server_default` use o literal `7`. |
| `dias_envio` | `String(13)`, `NOT NULL` | `'0,1,2,3,4,5,6'` | Dias da semana separados por vírgula (0 = segunda). Validar na camada de schema (conjunto não vazio, 0 a 6, sem repetição). Alternativa: `JSON`; prefira texto simples por compatibilidade com SQLite. |

Enum e funções auxiliares em `src/models/` ou `src/core/`: helper `dia_permitido(dias_envio, data)` e `horario_chegou(horario_envio, agora)`.

Avulsos (sem usuário) podem ter horário e frequência também (a coluna é do destinatário), mas **não há tela** para isso agora (padrão H7).

### 5.2 Agendador em duas fases (H1)
```
Fase A (1×/dia, ROTINA_HORARIO):   RotinaAgendadaService.executar()      # como hoje
        monitores detectam alertas → NÃO enviam direto; gravam itens na fila (itens_resumo_email)
        (ou enviam na hora só para quem NÃO tem preferência diferente do padrão, ver abaixo)

Fase B (a cada hora cheia):        EntregaPorHorarioService.entregar(agora)
        para cada destinatário ativo com horario_envio == agora.hour
            e dia_permitido(dias_envio, agora.date()):
                junta os itens pendentes da fila e envia (resumo ou um e-mail por alerta)
                marca como enviados
```
- A fila é a tabela `itens_resumo_email` definida em `RESUMO_DIARIO_EMAIL.md` (seção 4): **este recurso depende dela** (ver seção 12). Se o resumo diário ainda não existir, implemente-o antes.
- Idempotência: marque `enviado_em` por item e confira que a execução da hora não rodou duas vezes (guardar a última hora processada, por exemplo em `execucoes_rotina` com um tipo novo `ENTREGA_HORARIA`, ou numa chave de `(destinatario_id, data, hora)`).
- Reinício do servidor / atraso: ao subir, execute a Fase B para a hora atual **e** para horas perdidas do mesmo dia (`misfire_grace_time` do APScheduler ou recuperação explícita), senão e-mails de horários que passaram durante uma queda ficam presos até o dia seguinte.
- `AGENDADOR_ATIVO`, `ROTINA_HORARIO` e `GET /notificacoes/rotina-diaria/status` continuam valendo; o status ganha o resultado da última Fase B.

### 5.3 Quem envia na hora × pela fila
Recomendado (mais simples e consistente): **tudo passa pela fila**, mesmo para quem tem o padrão (07:00, todos os dias), pois a Fase B das 07:00 entregará logo depois da Fase A. Se a Fase A rodar às 07:00 e a Fase B também às 07:00, execute **A e depois B** na mesma chamada para o horário 7, para não atrasar uma hora.
Efeito colateral aceito: o e-mail "na hora" do orçamento (ao salvar lançamento) deixa de ser imediato (H2). Registre isso na documentação e no `VERSAO_2.0.md`.

### 5.4 Combinação com o intervalo
Ordem de decisão para cada alerta e destinatário (Fase A): devido pelo intervalo (`INTERVALO_POR_USUARIO.md`, seção 4.3) → **entra na fila**. Fase B: o horário e a frequência só controlam **quando a fila esvazia**. O `EntregaEmailNotificacao.ultimo_envio` registra o enfileiramento (não a entrega), conforme `INTERVALO_POR_USUARIO.md` seção 12.

### 5.5 Frequência "semanal" e itens acumulados
Quem escolhe poucos dias recebe **o que acumulou**. O resumo agrupa por projeto e **deduplica por alerta** (mantém o item mais recente de cada alerta; não envia o mesmo alerta N vezes). Defina um **teto de itens** por e-mail (por exemplo 50) com "e mais N alertas, veja no sistema", para o e-mail não ficar enorme.

---

## 6. API

Estender `GET` e `PUT /usuarios/me/preferencias` (`schemas/` de preferências e `AlertasUsuarioService`):

```json
{
  "alertas_sistema": true,
  "alertas_email": true,
  "email_modo": "resumo",
  "email_horario": 8,
  "email_dias": [0, 1, 2, 3, 4],
  "todos_os_projetos": true,
  "projetos": []
}
```
- `email_horario`: inteiro 0 a 23 (`422` fora disso). Omitido no `PUT` = não muda.
- `email_dias`: lista de inteiros 0 a 6, **não vazia**, sem repetição (`422` caso contrário). Ordene antes de gravar.
- Sem destinatário (usuário com e-mail desligado): os campos são aceitos e guardados quando o destinatário existir/for reativado; ou recuse com `409`. **Escolha uma regra e teste** (recomendado: gravar junto do destinatário, que já é criado/ativado pelo `PUT` quando `alertas_email=true`; com e-mail desligado, **manter** os valores gravados).
- Auditoria: registrar a mudança como já ocorre nas outras preferências.

---

## 7. Frontend

### 7.1 Menu do usuário
Na tela de preferências de alerta (a do menu superior, onde ficam os interruptores de canais e o seletor de projetos), quando **E-mail** estiver ligado, mostrar:
- **"Horário de envio"**: seletor de hora (00:00 a 23:00).
- **"Dias de envio"**: atalhos **"Todos os dias"**, **"Dias úteis"**, **"Só um dia"** e a escolha livre por **botões de dia** (S T Q Q S S D, com `aria-pressed`). Pelo menos um dia obrigatório (mensagem "Escolha ao menos um dia.").
- Texto de apoio: "Os e-mails chegam no horário e nos dias escolhidos; avisos que surgirem nos outros dias vêm juntos no próximo envio." e "Horário de Brasília."
- Avisar que o aviso **imediato** deixa de existir (H2), se aplicável.

### 7.2 Serviços e mock
- `servicos.usuarios.preferencias`/`salvarPreferencias`: enviar `emailHorario` e `emailDias` (o `client.js` converte camelCase e snake_case). Ajustar as chaves de cache já usadas (`CHAVES`/`AFETA`).
- Mock (`src/api/mock/handler.js`, `crud.js`): guardar `emailHorario` (padrão 7) e `emailDias` (padrão todos) no usuário logado, **ocultar** de respostas em que não deveria aparecer (padrão dos campos internos em `ler()`), validar como no Backend (`422`).
- `src/api/contrato` / `npm run contrato`: atualizar se o contrato for gerado do OpenAPI.

### 7.3 Documentação do Frontend
`README.md` (bloco de notificações) e `docs/ESTRUTURA.md`.

---

## 8. Migração do banco
Uma migração Alembic **depois da última** (hoje `e1f2a3b4c5d6`; **confira** com `ls alembic/versions` e `grep down_revision`: o resumo diário e o intervalo por usuário podem já ter criado outras). Acrescenta as duas colunas a `destinatarios_email` com `server_default` (`7` e `'0,1,2,3,4,5,6'`), para linhas existentes manterem o comportamento atual; escreva o `downgrade()`.

- Use `op.batch_alter_table` se precisar rodar em SQLite; as migrações do projeto **não rodam inteiras em SQLite**, os testes criam as tabelas pelos modelos. Verifique em **Postgres** (`uv run alembic upgrade head`) ou **diga no PR que não foi possível**.
- Modelo de teste de migração: `tests/test_migracao_canais.py`.

---

## 9. Casos de borda
| Situação | Comportamento esperado |
|---|---|
| Usuário sem preferência | 07:00, todos os dias (H7), como hoje. |
| Horário já passou hoje quando o alerta é detectado | Sai no **próximo** horário permitido (amanhã, se hoje já passou). |
| Alerta detectado às 07:00 e horário da pessoa 07:00 | Sai no mesmo ciclo (A depois B). |
| Dia não permitido | Nada sai; itens acumulam (H5). |
| Todos os dias desmarcados | Recusar (`422` e no formulário). |
| Servidor fora do ar no horário da pessoa | Recuperar ao subir (5.2); nunca enviar duplicado. |
| Execução da Fase B duas vezes na mesma hora | Idempotente (marca de itens enviados). |
| Troca de horário no meio do dia | Vale a partir da próxima execução horária; se o novo horário já passou hoje, sai amanhã (não "recupera" hoje). |
| Horário de verão | Sem efeito hoje (Brasil sem horário de verão); a hora local vem do fuso `America/Sao_Paulo` na hora de comparar, não de UTC fixo. |
| Usuário inativado ou e-mail desligado | Não recebe; itens pendentes dele são **descartados** (ou expiram) e o horário/dias ficam gravados. |
| Muitos destinatários na mesma hora | Paginar `listar_ativos` e enviar sequencialmente com falha isolada por destinatário (uma falha não derruba os outros). |
| Item na fila muito antigo | Descartar após N dias (sugestão: 14) com log. |

---

## 10. Plano de testes
**Backend** (`tests/test_horario_frequencia.py`, padrão de `tests/test_agendador.py`, com relógio controlado):
- `dia_permitido` e `horario_chegou` (unidade): cada dia da semana, domingo/segunda, virada de dia.
- `PUT /usuarios/me/preferencias`: grava e lê `email_horario`/`email_dias`; `422` para horário 24, `-1`, lista vazia, dia 7, repetidos; não afeta outro usuário.
- Fase B envia **só** para quem está na hora e no dia; não envia para quem não está.
- Acúmulo: alerta detectado em dia não permitido sai no próximo dia permitido, **uma vez**, deduplicado.
- Idempotência: executar a Fase B duas vezes na mesma hora não duplica.
- Recuperação após queda (horário perdido do mesmo dia).
- Usuário padrão (sem escolha) recebe às 07:00, todos os dias (regressão).
- Combinação com intervalo pessoal (devido pelo intervalo e dia permitido).
- Teto de itens por e-mail.
- Falha de envio isolada por destinatário.

**Frontend:**
- Tela: seletor de hora, atalhos e botões de dia (`aria-pressed`), validação "ao menos um dia", salvar chama a rota com os campos, erro do servidor no `role="alert"`, estado inicial vem do `GET`.
- Mock: valida e persiste; não vaza em outras rotas.
- **Integração** (`testes/integracao/`): `PUT`/`GET` das preferências contra o Backend real.
- Rodar `npm test`, `npm run lint`, `npm run validar-backend`, `npm run test:integracao`, e a suíte do Backend (`uv run pytest`).

---

## 11. Critérios de aceite
1. Cada usuário escolhe horário e dias; só ele é afetado.
2. Quem não escolher recebe **como hoje** (07:00, todos os dias).
3. Nada sai fora do horário e dos dias escolhidos; nada é perdido nem duplicado.
4. Funciona junto com o intervalo pessoal e com o resumo diário.
5. Reinício do servidor não perde nem duplica envios.
6. Todas as suítes passam; `validar-backend` sem divergência.
7. Migração verificada em Postgres **ou** o PR diz que não foi.
8. Documentação atualizada (`docs/VERSAO_2.0.md`).

---

## 12. Ordem de implementação e dependências
**Dependência forte:** este recurso **exige a fila** do resumo diário ([`RESUMO_DIARIO_EMAIL.md`](./RESUMO_DIARIO_EMAIL.md)). Ordem recomendada na 2.0:

1. **Resumo diário** (fila `itens_resumo_email`, `modo_envio`, `distribuir_alerta`).
2. **Intervalo por usuário** (`INTERVALO_POR_USUARIO.md`), que acrescenta o filtro "devido" dentro de `distribuir_alerta`.
3. **Horário e frequência** (este doc):
   1. Backend: colunas + migração + helpers (`dia_permitido`, `horario_chegou`) + testes.
   2. Backend: Fase B (`EntregaPorHorarioService`) e mudança do agendador para rodar a cada hora (com recuperação e idempotência).
   3. Backend: API de preferências (`email_horario`, `email_dias`).
   4. Frontend: serviços, tela do menu, mock, testes.
   5. Documentação e push na `feat/versao-2.0`.

Confirme H1 a H8 com o responsável **antes do passo 3.1**.

---

## 13. Fora do escopo
- **Fuso horário por usuário** (H6) e horário de verão.
- **Feriados** e calendário de dias úteis por região (H8).
- **Minutos** no horário (H3).
- **Horário por projeto ou por tipo de alerta**.
- **Janelas de silêncio** (ex.: "não me envie entre 22h e 6h") e **pausa temporária** ("férias até dia X"): boas evoluções, mas outro recurso.
- **Perfis** (limitar quem altera o horário global da rotina).
- Horário/frequência para o **sino**: continua sob demanda, ao abrir o sistema.
