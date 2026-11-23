# "Minhas notificações": central de notificações personalizadas (especificação)

> **Para quem vai implementar (inclusive uma sessão de IA sem memória do projeto):** este documento descreve a **tela que reúne toda a personalização de notificações** e substitui a atual "central de alertas". Os dados e as regras de cada preferência estão nos documentos irmãos; aqui está a **experiência**: o que muda de nome, o que se move de lugar, o que a tela mostra e como cada controle se liga ao Backend.
>
> Mesmo arquivo nos dois repositórios (`docs/MINHAS_NOTIFICACOES.md`). A mudança é **quase toda do Frontend**; o Backend só entra com o que os documentos irmãos já pedem (e um endpoint de leitura opcional, seção 6).
>
> Estado: **especificação escrita, nada implementado.** Branch: `feat/versao-2.0`.
>
> Leia antes: [`RESUMO_DIARIO_EMAIL.md`](./RESUMO_DIARIO_EMAIL.md) (modo de envio), [`INTERVALO_POR_USUARIO.md`](./INTERVALO_POR_USUARIO.md) (intervalo pessoal), [`HORARIO_E_FREQUENCIA_POR_USUARIO.md`](./HORARIO_E_FREQUENCIA_POR_USUARIO.md) (horário e dias) e `VERSAO_1.1.md` (canais e projetos). Convenções do projeto: seções 0 e 12 do primeiro.

**Perfis?** Não. Tudo na tela é preferência da **própria pessoa** (rotas `/me`).

## Sumário
1. [Objetivo](#1-objetivo)
2. [O que existe hoje](#2-o-que-existe-hoje)
3. [Decisões](#3-decisões)
4. [Desenho da tela](#4-desenho-da-tela)
5. [Mudanças de nome e de lugar](#5-mudanças-de-nome-e-de-lugar)
6. [Dados e API](#6-dados-e-api)
7. [Implementação no Frontend](#7-implementação-no-frontend)
8. [Casos de borda e acessibilidade](#8-casos-de-borda-e-acessibilidade)
9. [Plano de testes](#9-plano-de-testes)
10. [Critérios de aceite](#10-critérios-de-aceite)
11. [Ordem de implementação](#11-ordem-de-implementação)
12. [Fora do escopo](#12-fora-do-escopo)

---

## 1. Objetivo

Hoje a personalização está **espalhada**: canais e "todos os projetos" no menu do usuário; "Quero ser notificado" em cada projeto; "Mudar intervalo" nos cartões; e o sino mostra uma "central de alertas" que é só uma lista. Com intervalo, horário, frequência e modo de envio por pessoa, isso não cabe mais em lugares soltos.

**Objetivo:** uma só tela, **"Minhas notificações"**, onde a pessoa vê **o que recebeu** e controla **tudo sobre como recebe**: canais, modo de e-mail (na hora ou resumo), horário, dias, projetos e o intervalo de cada alerta.

---

## 2. O que existe hoje

| Peça | Arquivo (Frontend, `src/`) | Observação |
|---|---|---|
| Sino e janela "Alertas" | `components/AlertasModal.jsx` (`AlertasModal`, `AlertasPeek`, `CartaoAlerta`, `FiltrosDeAlertas`, rodapé da rotina) | Lista das notificações **já entregues** (10 por vez), filtros, "Resumo (N não lidos)", "Marcar todos como lidos", "Mudar intervalo". O sino não tem selo numérico. |
| Resumo ao entrar | `components/NotificacoesAoEntrar.jsx` | Janela "Você tem N alertas"; reabre pelo botão Resumo. |
| Menu do usuário | `components/MenuUsuario.jsx`, `components/PreferenciasDoMenu.jsx` (`BotaoTema`, `AlertasDoUsuario`, `ValidadeDaSessao`) | `AlertasDoUsuario`: interruptores "Por e-mail", "No sistema" e "Receber de todos os projetos" via `PUT /usuarios/me/preferencias`. |
| Toggle por projeto | `components/projeto/NotificarProjeto.jsx` | "Quero ser notificado sobre esse projeto" (Visão Geral). |
| Intervalo | `components/MudancaDeIntervalo.jsx`, `IntervaloPorLink.jsx` | Hoje muda o intervalo **global** (ver `INTERVALO_POR_USUARIO.md`). |
| Estado e ciência | `context/UiContext.jsx` (`openAlertas`), `data/notificacoes.js` (`deveMostrar`, `darCiencia`, `adiar`), `localStorage` | Ciência é por navegador. |
| Dados | `api/servicos.js` (`notificacoes`, `usuarios.preferencias`, `projetos.alertas`), `hooks/useDados.js` (`useNotificacoesEntregues`, ...), mock em `api/mock/alertas.js` | |

Termos hoje: "alertas" (interface) × "notificações" (dados, rotas, README). Esta mudança **unifica na interface** para "notificações" (D1).

---

## 3. Decisões

### 3.1 Já combinadas
- A central de alertas passa a se chamar **"Minhas notificações"**.
- Reúne a personalização (canais, projetos, intervalo, horário, frequência, modo de envio).
- Pertence à **2.0**; sem perfis.

### 3.2 Recomendadas, **a confirmar antes de implementar**
| # | Pergunta | Recomendação | Por quê |
|---|---|---|---|
| M1 | Vocabulário | Na interface, **"notificações"** em tudo (o "alerta" fica só como o evento: "cartão da notificação"). Rotas e código **não** são renomeados. | Um termo só; evita renomeação arriscada. |
| M2 | Formato | Mesma **janela** do sino (`Modal`), agora com **duas abas**: **"Recebidas"** (a lista atual) e **"Preferências"**. Sem página nova. | Aproveita o fluxo atual (sino, botão Resumo, "Ler depois"). Página dedicada fica como evolução. |
| M3 | O que sai do menu do usuário | `AlertasDoUsuario` sai do menu e vira **um item "Minhas notificações"** que abre a janela direto na aba Preferências. | Um lugar só para editar; o menu volta a ser enxuto. |
| M4 | Toggle por projeto na Visão Geral | **Permanece** (atalho contextual), ligado à mesma preferência; a aba Preferências mostra a lista completa. | Já pedido e usado; é atalho. |
| M5 | "Mudar intervalo" nos cartões | Vira **"Mudar meu intervalo"** (ver `INTERVALO_POR_USUARIO.md`); a aba Preferências lista **todos os meus intervalos** (seção 4.3). | |
| M6 | Nome do sino | `aria-label`/`title`: **"Minhas notificações"**. | |
| M7 | Salvar | **Salvamento imediato** em cada controle (como os interruptores atuais), com "Salvo" discreto; sem botão "Salvar" geral. Horário e dias, que têm vários passos, salvam ao sair do campo / ao clicar. | Coerente com o que já existe. |
| M8 | Aba abre em | "Recebidas" por padrão; "Preferências" quando vier do menu (M3) ou do link do e-mail "Mudar o meu intervalo" (que mostra o pop-up do alerta, como hoje, e depois pode oferecer "Ver minhas preferências"). | |

> Se o responsável decidir diferente, **atualize esta seção antes de implementar**.

---

## 4. Desenho da tela

Título **"Minhas notificações"**; ao lado, o botão **Resumo (N não lidos)** e **Marcar todos como lidos**, como hoje, só na aba "Recebidas". Abas com `role="tablist"`.

### 4.1 Aba "Recebidas"
É o conteúdo atual de `AlertasPeek`: filtros, lista (10 por vez, "Ver mais"), "Não lida" no topo, "Marcar como lida", rodapé "Última verificação…". Mudanças:
- Textos: "Alertas" → "Notificações" onde for título/rótulo (`aria-label="Notificações entregues"` já existe).
- Cartão: "Mudar meu intervalo" e "Seu intervalo: a cada N dias" (efetivo, `INTERVALO_POR_USUARIO.md` 6.3).
- Estado vazio: "Você não tem notificações. Ajuste o que recebe na aba Preferências." (com botão que troca de aba).

### 4.2 Aba "Preferências" (seções, nesta ordem)
1. **Onde receber**: interruptores **Por e-mail** e **No sistema** (os atuais de `AlertasDoUsuario`). Texto: "O e-mail usa o endereço do seu login."
2. **E-mail** (visível com e-mail ligado; `RESUMO_DIARIO_EMAIL.md` e `HORARIO_E_FREQUENCIA_POR_USUARIO.md`):
   - **Como receber:** "Na hora" ou "Resumo diário" (botões de opção; `email_modo`).
   - **Horário de envio** (00:00 a 23:00) e **Dias de envio** (atalhos Todos os dias / Dias úteis / Só um dia + botões S T Q Q S S D; `email_horario`, `email_dias`). Aviso de fuso: "Horário de Brasília."
3. **De quais projetos**: interruptor **"Receber de todos os projetos"** e, desligado, a **lista de projetos** com um interruptor cada (os mesmos dados do toggle da Visão Geral: `projetos.alertas`/`PUT /projetos/{id}/alertas/me`). Busca simples se houver muitos projetos.
4. **Intervalo de cada alerta**: lista dos alertas **que já dispararam** (as notificações existentes que chegam a essa pessoa), cada linha com projeto, tipo/limiar, "Padrão N dias" × "Seu intervalo N dias" e botão **"Mudar"** (abre `MudancaDeIntervalo`) e **"Usar o padrão"**. Vazio: "Os intervalos aparecem aqui depois do primeiro aviso de cada alerta." (decisão D5 do intervalo).

Cada seção desabilitada com explicação quando depende de outra (ex.: sem canal ligado: "Ligue e-mail ou sistema para receber notificações"; sem e-mail, a seção 2 some).

### 4.3 Quando o usuário desliga os dois canais
Manter a regra atual (já existe um estado "algumCanal" em `PreferenciasDoMenu.jsx`): as demais seções ficam visíveis porém **desabilitadas** (os valores são preservados), com a mensagem "Você não receberá notificações enquanto os dois canais estiverem desligados."

---

## 5. Mudanças de nome e de lugar

| Hoje | Depois |
|---|---|
| Janela "Alertas" (sino) | **"Minhas notificações"**, abas "Recebidas" e "Preferências" |
| `AlertasDoUsuario` no menu do usuário | Item **"Minhas notificações"** no menu (abre a aba Preferências); o componente vira o conteúdo da aba (mover para `components/notificacoes/` e reaproveitar o código) |
| "Mudar intervalo" | "Mudar meu intervalo" |
| Título "Você tem N alertas" (resumo ao entrar) | "Você tem N notificações" (M1) |
| `UiContext.openAlertas()` | continua; ganha parâmetro opcional `openAlertas({ aba: 'preferencias' })` |
| Botão "Resumo" (central) | Igual, só na aba "Recebidas" |
| `title`/`aria-label` do sino | "Minhas notificações" |

**Não renomear:** rotas da API, `servicos.notificacoes`, hooks `useNotificacoes*`, chaves do `localStorage` (`integrabio_notificacoes_vistas`, `integrabio_notificacoes_adiadas`; trocá-las apagaria a ciência já registrada), nome do arquivo `AlertasModal.jsx` (pode ser renomeado para `MinhasNotificacoes.jsx` **se** os imports e `docs/ESTRUTURA.md` forem atualizados no mesmo commit).

---

## 6. Dados e API

**Nada novo é obrigatório no Backend.** A tela usa:

| Controle | Rota |
|---|---|
| Canais, modo, horário, dias, "todos os projetos" | `GET` / `PUT /usuarios/me/preferencias` (campos novos vêm dos documentos irmãos) |
| Projetos individuais | `GET` / `PUT /projetos/{id}/alertas/me` (já existe) |
| Intervalo | `PUT` / `DELETE /notificacoes/{id}/intervalo/me` (`INTERVALO_POR_USUARIO.md`) |
| Lista de recebidas | `GET /notificacoes` (filtrado por canal e projetos do usuário, com `intervalo_efetivo`) |

**Opcional (otimização):** para a lista de projetos da seção 4.2.3 evitar uma chamada por projeto, um `GET /usuarios/me/alertas-projetos` que devolva `[{ projeto_id, nome, recebe }]` em uma só consulta. Se não for criado, use `useProjetos()` + a lista de projetos escolhidos que `GET /usuarios/me/preferencias` já devolve (`projetos`); respeitar o teto de GETs de `testes/telas/desempenho.test.jsx`.

Esta tela **não** depende de ordem de implementação no Backend: pode ser construída por partes (seção 11), mostrando cada seção só quando o campo existir na resposta (a seção inexistente some, como `AlertasDoUsuario` já faz com `dados?.receberAlertasEmail === undefined`).

---

## 7. Implementação no Frontend

- **Estrutura sugerida** (`src/components/notificacoes/`): `MinhasNotificacoes.jsx` (janela e abas), `AbaRecebidas.jsx` (o conteúdo de `AlertasPeek`), `AbaPreferencias.jsx` e uma subcomponente por seção (`SecaoCanais.jsx`, `SecaoEmail.jsx`, `SecaoProjetos.jsx`, `SecaoIntervalos.jsx`). Mantenha os arquivos pequenos; cada seção tem seu próprio hook de leitura/gravação.
- **Reuso:** `Interruptor.jsx`, `Modal.jsx`, `MudancaDeIntervalo.jsx`, `Carregando`, os hooks de preferências (`useAlertasDoProjeto`, `useDefinirAlertasDoProjeto`, o hook de `usuarios/me/preferencias` usado em `PreferenciasDoMenu.jsx`) e as chaves `CHAVES`/`AFETA` (invalidar o que o recurso afeta; ao mudar canal ou projetos, invalidar a lista de notificações e as chaves `projetos`/`alertas`, como `AlertasDoUsuario` já faz).
- **Abas acessíveis:** `role="tablist"`, `role="tab"` com `aria-selected`, `role="tabpanel"`, setas do teclado entre abas, foco no título ao abrir; Esc e clique fora fecham (já do `Modal`).
- **`UiContext`:** `openAlertas(opcoes)` guarda a aba inicial; o menu do usuário chama `openAlertas({ aba: 'preferencias' })`.
- **Mock (`api/mock/`)**: estender para os campos dos documentos irmãos (`emailModo`, `emailHorario`, `emailDias`, intervalos pessoais); nenhum campo interno deve vazar em `/usuarios/me` (padrão de `ler()` em `crud.js`).
- **Textos:** trocar "alerta(s)" por "notificação(ões)" nos textos de interface (M1), **menos** onde "alerta" é o conceito do limiar (ex.: `Alertas dos limiares`, se houver nos formulários: confira com `grep -rn "lert" src --include=*.jsx`).
- **Documentação:** `README.md` (bloco de notificações), `docs/ESTRUTURA.md` (linhas de `AlertasModal`, `PreferenciasDoMenu`, `MenuUsuario`, `UiContext` e a nova pasta).

---

## 8. Casos de borda e acessibilidade
| Situação | Comportamento |
|---|---|
| Servidor antigo sem os campos novos | A seção correspondente **some** (sem erro); as outras funcionam. |
| Erro ao salvar um controle | Mensagem em `role="alert"` na própria seção; o controle volta ao valor anterior. |
| Muitos projetos | Lista com busca e rolagem interna; sem carregar tudo de uma vez se passar do teto do `desempenho.test.jsx`. |
| Usuário sem e-mail de login/sem destinatário | A seção de e-mail mostra "Seu e-mail ainda não está cadastrado para receber"; ligar o interruptor cria o destinatário (como hoje). |
| Dois navegadores | Preferências ficam no servidor (valem nos dois); a **ciência** das notificações continua por navegador (limitação conhecida). |
| Link do e-mail (`/dashboard?intervalo=<id>`) | Continua abrindo o pop-up do alerta direto (`IntervaloPorLink`); não abre a janela inteira. |
| Tema escuro | Usar os tokens existentes; testar o contraste das abas e dos botões de dia. |
| Celular | Abas rolam na horizontal; botões de dia quebram linha; área clicável mínima de 40 px. |

---

## 9. Plano de testes
Frontend (`src/testes/`), com `npm test` (mantém o teto de GETs), `npm run lint`, `npm run validar-backend` e `npm run test:integracao`.

- **Renome:** o sino tem nome acessível "Minhas notificações"; a janela tem o título; nenhum texto antigo "Central de Alertas"/"Alertas" como título (`grep` do teste).
- **Abas:** abre em "Recebidas"; "Preferências" pelo clique, pelas setas e pelo menu do usuário (`openAlertas({ aba })`); foco e `aria-selected`.
- **Menu do usuário:** os interruptores saíram do menu; existe o item "Minhas notificações" (atualizar `testes/` que hoje procuram "Por e-mail"/"No sistema" no menu).
- **Seções:** canais (liga/desliga, ambos desligados desabilita o resto e preserva valores), e-mail (modo, horário, dias, validação de ao menos um dia), projetos (todos × lista; interruptor individual igual ao da Visão Geral, **os dois ficam em sincronia** após salvar), intervalos (lista, mudar, usar o padrão).
- **Servidor sem campos novos:** seção ausente e o resto funcional.
- **Erros:** falha de gravação mostra `role="alert"` e reverte.
- **Regressões:** "Resumo", "Marcar todos como lidos", "Ler depois", filtros, "Ver mais", rodapé da rotina e `IntervaloPorLink` continuam funcionando; `desempenho.test.jsx` não estoura o teto.
- **Integração** contra o Backend real: ler e gravar preferências pela nova tela/serviço.

Atualizar os testes existentes que citam os textos mudados: `testes/alertas/alertas.test.jsx`, `ler-depois.test.jsx`, `etiqueta-limiar.test.jsx`, `ir-para-o-item.test.jsx`, `testes/telas/rotina-de-alertas.test.jsx`.

---

## 10. Critérios de aceite
1. O sino abre **"Minhas notificações"**, com as abas Recebidas e Preferências.
2. Toda a personalização (canais, modo, horário, dias, projetos, intervalos) está na aba Preferências e **só afeta quem a edita**.
3. O menu do usuário só tem o atalho; o toggle da Visão Geral continua e fica sincronizado.
4. Nada do que funciona hoje se perde (resumo, ler depois, ciência, filtros, link do e-mail).
5. Seções cujo recurso o servidor ainda não oferece não aparecem.
6. Acessível por teclado, no tema escuro e no celular.
7. Suítes passam; documentação atualizada (`VERSAO_2.0.md`).

---

## 11. Ordem de implementação
Pode ser **incremental**, acompanhando os recursos do Backend:
1. Renomear (M1, M6), criar a janela com abas e mover `AlertasDoUsuario` para "Preferências" (seções "Onde receber" e "De quais projetos"); menu com atalho; testes. **Sem depender de nada novo no Backend.**
2. Seção **Intervalos** junto da entrega de `INTERVALO_POR_USUARIO.md`.
3. Seção **E-mail (modo)** junto do resumo diário.
4. Campos de **horário e dias** junto de `HORARIO_E_FREQUENCIA_POR_USUARIO.md`.
5. Documentação e push na `feat/versao-2.0`.

Confirme M1 a M8 com o responsável **antes do passo 1**.

---

## 12. Fora do escopo
- Página dedicada em rota própria (M2) e URL com a aba (`/notificacoes?aba=preferencias`).
- Renomear rotas, hooks, chaves do `localStorage` e o vocabulário interno do código.
- Ciência das notificações salva no servidor (continua por navegador).
- Selo numérico no sino.
- Notificações por outros canais (push, WhatsApp) e silêncio/pausa temporária.
- Perfis e permissões.
