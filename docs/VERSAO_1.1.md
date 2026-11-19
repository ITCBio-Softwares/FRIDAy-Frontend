# Versão 1.1

Branch: `feat/versao-1.1` (Backend e Frontend). Esta versão torna as **notificações personalizáveis** e confiáveis (agendador diário, canais, projetos, intervalos) e traz a **divisão manual da rubrica entre as etapas financeiras**.

> Este documento é o mesmo nos dois repositórios (`docs/VERSAO_1.1.md`). O que depende de só um deles está indicado.

## Sumário
1. [Notificações](#1-notificações)
2. [Divisão manual da rubrica](#2-divisão-manual-da-rubrica-entre-as-etapas)
3. [API: o que mudou](#3-api-o-que-mudou)
4. [Banco de dados](#4-banco-de-dados)
5. [Configuração (`.env`)](#5-configuração-env)
6. [Como atualizar um ambiente](#6-como-atualizar-um-ambiente)
7. [Testes](#7-testes)
8. [Limitações e pendências conhecidas](#8-limitações-e-pendências-conhecidas)
9. [Fica para a versão 1.2](#9-fica-para-a-versão-12)

---

## 1. Notificações

### 1.1 Canais por usuário (menu do usuário)
Cada pessoa escolhe **como** recebe os alertas, com dois interruptores independentes:

| Canal | O que é | Padrão |
|---|---|---|
| **Por e-mail** | E-mail enviado ao endereço de login da pessoa | Desligado |
| **No sistema** | Sino e janela de alertas do Frontend | **Ligado** (como sempre foi) |

Dá para ter só e-mail, só sistema, os dois ou nenhum. A escolha é só da própria pessoa: no cadastro de usuário há a opção "Receber alertas por e-mail" (desligada por padrão), mas depois de criado só o próprio usuário muda, pelo menu.

- O destinatário de e-mail de um usuário fica em `destinatarios_email`, ligado por `usuario_id` (e-mail = o do login). Usuário inativado deixa de receber automaticamente; trocar o e-mail do usuário acompanha o destinatário.
- **Endereços avulsos** (caixas compartilhadas) continuam existindo em `/configuracoes/destinatarios-email`: recebem tudo, só por e-mail.

### 1.2 Escolha de projetos
Vale para os **dois canais**:
- **"Receber de todos os projetos"** (menu do usuário; padrão), ou
- só os projetos marcados com o toggle **"Quero ser notificado sobre esse projeto"**, na Visão Geral de cada projeto.

Regras do toggle:
- Quem recebe de todos aparece ligado em todos os projetos. **Desligar um** passa a "escolher": os outros projetos ativos continuam marcados.
- Com todos os canais desligados, **ligar o toggle liga o canal "sistema"** só para aquele projeto.
- Projetos criados depois, para quem já está escolhendo, não entram sozinhos: é preciso marcá-los.
- O sino (`GET /notificacoes`) já vem filtrado pelo canal sistema e pelos projetos de quem está logado.

### 1.3 Agendador diário (Backend)
Antes, os alertas de **prazo** e de **pagamento** só saíam se alguém chamasse `POST /notificacoes/rotina-diaria-cronograma`. Agora o Backend roda a rotina sozinho:

- **Uma vez por dia**, a partir de `ROTINA_HORARIO` (padrão **07:00**, fuso `America/Sao_Paulo`).
- **Recupera o dia** se o servidor estava fora do ar no horário (roda quando voltar, no mesmo dia).
- **Falha:** espera 15 minutos e tenta de novo, sem derrubar o servidor.
- **Uma execução por dia mesmo com várias instâncias:** o dia é reivindicado na tabela `execucoes_rotina` (data única).
- **Avalia** prazos, pagamentos **e orçamento** (antes o orçamento só era avaliado ao salvar um lançamento, e um limiar criado depois do gasto nunca alertava).
- **Liga sozinho em produção** e fica **desligado em desenvolvimento e testes**; `AGENDADOR_ATIVO=true|false` força.
- Cada execução é registrada na auditoria (`EXECUTAR_ROTINA`, aparece no Histórico como "Rotina de alertas").
- `GET /notificacoes/rotina-diaria/status` informa se está ligado, o horário e a última execução. A janela de alertas mostra isso no rodapé.

### 1.4 Avisos que se repetem, e o intervalo
| Alerta | Repete? | Intervalo padrão | Para quando |
|---|---|---|---|
| **Prazo** (cronograma) | Sim | 3 dias | Etapa concluída ou produto entregue |
| **Pagamento** | Sim | 3 dias | Lançamento pago |
| **Orçamento** | **Sim** (antes era aviso único) | 7 dias | Consumo volta para baixo do limiar |

- O intervalo conta em **dias de calendário** (corrigido: antes contava 24 h corridas, e a rotina diária, com segundos de variação no horário, atrasava cada repetição em um dia).
- O intervalo é **do alerta**: vale para todos que o recebem. Intervalo por usuário fica para a 1.2.
- **Pode ser mudado a qualquer momento depois do primeiro aviso**: "Mudar intervalo" no resumo ao entrar e nos cards da central de alertas (`PUT /notificacoes/{id}`, dias inteiros, 1 ou mais).
- Os alertas de **orçamento** também são avaliados quando alguém cria ou edita um lançamento, além da rotina diária. Prazo e pagamento, só pela rotina.

### 1.5 E-mails de alerta
- O botão principal abre o projeto no sistema (`FRONTEND_URL/projetos/<id>`); no e-mail de **prazo** abre direto a aba **Cronograma** (`?aba=plano`).
- Novo botão **"Mudar o intervalo destes avisos"**: abre `FRONTEND_URL/dashboard?intervalo=<id do alerta>`, que mostra o pop-up de mudança de intervalo por cima da tela. Pede login se preciso e volta para o link depois de entrar.
- Os e-mails não editam nada diretamente: só levam ao sistema.
- Os e-mails de **pagamento** e de **orçamento** ainda abrem a Visão Geral (ver [pendências](#8-limitações-e-pendências-conhecidas)).

### 1.6 Central de alertas (sino)
- O **sino abre a central direto**, na mesma tela (antes, com não lidos, levava ao Dashboard e mostrava o resumo primeiro).
- No topo da central, ao lado do título, com não lidos: **Resumo (N não lidos)** (reabre a janela-resumo por cima) e **Marcar todos como lidos**.
- **Ao entrar no sistema** o resumo continua aparecendo uma vez.
- "Ler depois" leva os alertas à central como **não lidos** até alguém dar ciência.

---

## 2. Divisão manual da rubrica entre as etapas

Antes, o valor da rubrica era dividido entre as etapas financeiras só de forma **automática** (proporcional ao valor de cada etapa). Agora, no formulário da rubrica:

- **"Distribuir manualmente entre as etapas"**: uma linha por etapa, com **% da rubrica** e **Valor (R$)** que se atualizam entre si.
- As partes precisam **somar 100%** da rubrica (tolerância de 1 centavo). Se não fechar, aparece "A divisão entre as etapas deve somar 100% da rubrica; a soma atual é X% (faltam R$ Y)", e o Backend também recusa (422). Os centavos de arredondamento caem na última etapa aberta.
- **Mudar o valor da rubrica mantém os percentuais** (e recalcula os valores em R$).
- **Etapa encerrada fica travada** (🔒): mantém o valor que já tem, as abertas dividem o resto, e a edição só volta ao reabrir a etapa. Valor da rubrica menor que o já travado é recusado.
- **Saldo negativo** continua permitido: só avisa (na linha e na confirmação de salvar).
- **"Restaurar divisão automática"** volta ao proporcional.
- Uma rubrica que já tem divisão manual **abre o formulário com ela ligada**.
- **Mudar as etapas do projeto** (outro conjunto ou outros valores) devolve as rubricas ao automático. **Salvar o projeto sem mexer nas etapas preserva** a divisão manual.
- Com uma etapa só não há o que dividir, e o campo não aparece.

---

## 3. API: o que mudou

| Rota | Mudança |
|---|---|
| `PUT /usuarios/me/preferencias` | Aceita `receber_alertas_email`, `receber_alertas_sistema` e `todos_os_projetos` (além de `tema`); a resposta traz os três. Só o que for enviado muda. |
| `POST /usuarios` | Novo campo `receber_alertas_email` (padrão `false`). `UsuarioResponse` traz `receber_alertas_email`. |
| `GET` / `PUT /projetos/{id}/alertas/me` | **Novo.** Toggle por projeto do usuário logado: `{ notificar, receber_alertas_email, receber_alertas_sistema, todos_os_projetos }`. Sempre atua no próprio usuário. |
| `GET /notificacoes` | Respeita o canal sistema e os projetos do usuário logado. |
| `GET /notificacoes/rotina-diaria/status` | **Novo.** Situação do agendador. |
| `POST` / `PUT /rubricas` | Novos campos `fatias: [{ etapa_financeiro_id, percentual \| valor }]` e, no `PUT`, `redistribuicao_automatica`. |
| `POST /rubricas/previa-divisao` | Aceita `fatias`; a resposta traz `percentual`, `editavel` e `manual`. |
| Auditoria | Nova ação `EXECUTAR_ROTINA`. |

O Frontend regenera `docs/CONTRATO_API.md` com `npm run contrato` e confere os campos com `npm run validar-backend`.

---

## 4. Banco de dados

Quatro migrações novas (Alembic, nesta ordem):

| Revisão | O que faz |
|---|---|
| `b8c9d0e1f2a3` | `destinatarios_email.usuario_id` (opcional, único, FK). |
| `c9d0e1f2a3b4` | Primeira versão da escolha de projetos (`destinatarios_projetos`). |
| `d0e1f2a3b4c5` | **Move a escolha de projetos para o usuário**: `usuario_preferencias.alertas_sistema` e `todos_os_projetos`, tabela `usuario_projetos_alertas`. **Copia os dados** da versão anterior e remove `destinatarios_projetos`. |
| `e1f2a3b4c5d6` | Tabela `execucoes_rotina` (uma linha por dia, `data` única). |

- A divisão manual da rubrica **não tem migração**: reaproveita a coluna `rubricas_etapa.ajustado_manualmente`.
- Quem nunca tinha preferências continua recebendo como antes (padrão: sistema ligado, todos os projetos).
- O `downgrade` da `d0e1…` não devolve os dados para a estrutura antiga.
- As migrações **não rodam em SQLite** (limitação anterior do projeto, de `ALTER` de constraints); use Postgres para `alembic upgrade head`. Em SQLite, as tabelas se criam pelos modelos.

---

## 5. Configuração (`.env`)

Variáveis do **Backend** novas ou relevantes para esta versão:

| Variável | Padrão | Para que serve |
|---|---|---|
| `AGENDADOR_ATIVO` | (vazio) | `true`/`false` força o agendador. Vazio: liga em produção, desliga em desenvolvimento e teste. |
| `ROTINA_HORARIO` | `07:00` | Horário diário da rotina (HH:MM). |
| `ROTINA_FUSO` | `America/Sao_Paulo` | Fuso do horário. |
| `FRONTEND_URL` | `http://localhost:3000` | Base dos links dos e-mails. **Em produção deve ser o endereço real do Frontend.** |
| `MAIL_ENABLED` | `True` | `False` não envia e-mail nenhum (use em desenvolvimento). |
| `CORS_ORIGINS` | ver `config.py` | Inclua `http://127.0.0.1:3000`: o Vite abre nesse endereço, e o `.env.example` antigo só listava `localhost`. |

`tzdata` entrou como dependência (a imagem `python:slim` não traz fusos horários).

---

## 6. Como atualizar um ambiente

1. Puxe as duas branches (`git pull origin feat/versao-1.1`) e reinstale: `uv sync --extra dev` (Backend), `npm install` (Frontend).
2. **Postgres:** `uv run alembic upgrade head` (o `Dockerfile` já faz isso ao subir).
3. Confira o `.env` do Backend: `FRONTEND_URL`, `MAIL_*`, `ROTINA_HORARIO` e, se quiser, `AGENDADOR_ATIVO`.
4. Reinicie o Backend (o `--reload` não relê o `.env`).
5. Confira o agendador em `GET /notificacoes/rotina-diaria/status` ou no rodapé da janela de alertas.

Atenção em hospedagens que **desligam o servidor por inatividade** (como o plano gratuito do Render): a rotina só roda quando alguém o acordar, e então recupera o dia. Para horário exato, o servidor precisa ficar ligado.

---

## 7. Testes

Último resultado desta versão:
- **Backend:** 298 testes (`uv run pytest`), incluindo agendador, canais, projetos, divisão manual e migração.
- **Frontend:** 649 testes (`npm test`), mais a suíte de integração contra o Backend real (`npm run test:integracao`, com `INTEGRACAO_API_URL`).
- `npm run validar-backend` sem divergências.

Nada foi conferido manualmente em navegador durante o desenvolvimento: a verificação foi automatizada.

---

## 8. Limitações e pendências conhecidas

- **Aviso na tela quando as etapas mudam** e as rubricas manuais voltam ao automático: ainda não existe.
- **E-mails de pagamento e orçamento** abrem a Visão Geral do projeto; o ideal seria a aba **Orçamento** (`?aba=financeiro`).
- **Intervalo só existe depois do primeiro aviso** (não dá para definir ao criar o limiar).
- **Criar um limiar** em item já dentro da janela só alerta na próxima rotina diária (até 24 h).
- **Projetos novos** não entram sozinhos para quem escolheu projetos.
- **Migrações não testadas em Postgres** (testadas em SQLite com dados, via teste automatizado).
- **Nenhuma tela de destinatários avulsos** no Frontend: ainda só pela API.
- **Sem perfis de acesso:** qualquer usuário logado vê os dados de todos os projetos, inclusive nos e-mails de pagamento.

## 9. Fica para a versão 1.2
- **Resumo diário por e-mail** (um e-mail agrupado por pessoa, em vez de um por alerta), que depende do agendador desta versão.
- **Frequência e horário por usuário** (hoje o intervalo e o horário são do alerta e do sistema).
- **Perfis e permissões.**
- Novos canais (WhatsApp, Teams, push).
