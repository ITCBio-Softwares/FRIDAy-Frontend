# Financeiro: conta, etapas, fatias e deduções com itens

Documento único do modelo financeiro: as regras, como o Front as implementa, o que o Backend já faz e o que falta.
Estado conferido no Backend de 23/10/2026. Nomes na API em `snake_case`; o `src/api/client.js` converte
de/para `camelCase`. O contrato dos campos enviados pelos formulários está em `CONTRATO_API.md` (gerado).

## 1. Modelo

```
Financiador (o ITCBio também é um) ──< Conta
Projeto ── conta padrão (Conta)           Projeto ──< EtapaFinanceiro (1..n, em ordem)
   └──< Rubrica (valor TOTAL; conta opcional) ──< RubricaEtapa (fatia) >── EtapaFinanceiro
                                                       └──< Deducao ──< DeducaoItem (produto | beneficiario)
```

| Entidade | Campos principais |
|---|---|
| **Conta** | `financiador_id`, `nome`, `banco`, `agencia`, `conta`, `observacao`, `ativo` (`UNIQUE (financiador_id, nome)`) |
| **Projeto** | `conta_id` (conta padrão; opcional no schema) |
| **Rubrica** | `conta_id` (opcional: nulo herda a do projeto), `valor_orcado` = valor **total** da rubrica geral |
| **EtapaFinanceiro** | `projeto_id`, `numero`, `data_inicio`, `data_fim`, `valor_distribuido`, `status` (`aberta`/`encerrada`), `sobra_repassada`, `saldo_final`, `encerrada_em/por` (`UNIQUE (projeto_id, numero)`) |
| **RubricaEtapa** (fatia) | `rubrica_id`, `etapa_financeiro_id`, `valor_base`, `sobra_recebida`, `ajustado_manualmente`; derivados na leitura: `orcado` (= `valor_base + sobra_recebida`), `deduzido`, `saldo` (`UNIQUE (rubrica_id, etapa_financeiro_id)`) |
| **Deducao** | `rubrica_etapa_id`, `itens: [{ tipo, descricao, valor }]`; `valor` = soma dos itens |

Não confundir **EtapaFinanceiro** (dinheiro) com **Etapa** (cronograma físico, filha de Meta).

## 2. Regras de negócio

| Regra | Descrição |
|---|---|
| Quem edita o quê | A pessoa edita só a **rubrica geral**; o sistema recalcula as **fatias**. A fatia nunca é editada à mão (o Front não tem tela para isso). |
| Divisão | `valor_base = valor_total × valor_distribuido da etapa ÷ soma dos valor_distribuido`, em centavos; a diferença de arredondamento cai na **última** etapa. Front: `dividirPorEtapas` (`src/data/financeiro.js`). |
| Etapa Única | Projeto sem etapas tem uma automática (100%, vigência do projeto) que acompanha o `valor_orcado`. Ao cadastrar etapas reais ela vira a Etapa 1 (mesmo registro) e todas as rubricas são redistribuídas. |
| Soma das etapas | `Σ valor_distribuido = projeto.valor_orcado` (o Front valida antes de gravar). |
| Saldo da fatia | `orcado − deduzido`, e pode ficar **negativo**: a dedução que estoura é permitida, só há aviso antes de gravar. |
| Dedução | Liga-se sempre à **fatia**, nunca à rubrica geral. Valor = soma dos itens. |
| Conta efetiva | `rubrica.conta_id ?? projeto.conta_id`. |
| Executado × deduzido | `valor_executado` e `saldo_disponivel` (rubrica e projeto) contam só deduções **ativas e pagas**; o `gasto_anterior` não entra. `deduzido` da fatia e `gasto_todas_etapas` contam **toda dedução ativa**, paga ou não. Os dois números existem de propósito. |
| Situação da etapa | `encerrada` (à mão **ou** vigência vencida), `atual` (hoje na vigência) ou `aberta`. O Backend guarda só o `status` manual; a leitura por data é do Front (`situacaoDaEtapa`). |
| Encerrar | Só a primeira etapa ainda aberta (em ordem). Repassa o saldo à seguinte, rubrica por rubrica, "igualmente" ou à mão, e a soma deve bater com o saldo. Na última etapa não há repasse: o saldo é o saldo final do projeto. |
| Reabrir | Desfaz o repasse e reabre também as etapas seguintes já encerradas (sempre em cascata). |

## 3. Como o Front implementa

| Parte | Onde |
|---|---|
| Cálculos (divisão, situação, saldo, distribuição igual, fatias) | `src/data/financeiro.js` (especificação executável das contas) |
| Gravação ao salvar projeto (uma chamada a `POST /etapas-financeiro/sincronizar`) ou rubrica (redistribuição das fatias) | `src/api/sincronizacao.js` (consultas filtradas por `rubrica_id`/`etapa_financeiro_id`) |
| Formulários: Conta, Projeto (etapas), Rubrica (preview `DivisaoPorEtapa`), Dedução (fatia, saldo, itens) | `src/forms/specs/`, `src/components/formulario/campos/`, `src/components/formulario/PreviasDoFormulario.jsx` |
| Aba Orçamento: Total e Etapa 1…n, projeção do repasse, encerrar e reabrir | `src/pages/projeto/ExecucaoFinanceira.jsx`, `execucao/`, `ModalEncerrarEtapa.jsx` |
| Visão Geral do projeto: conta e etapas financeiras | `src/pages/projeto/VisaoGeral.jsx` |
| Contas | `src/pages/Contas.jsx` |
| Consulta Financeira (deduções e rubricas, filtros por conta, etapa e rubrica no Front) | `src/pages/Consulta*.jsx` |
| Backend falso com as mesmas regras | `src/api/mock/` (`crud.js`, `financeiro.js`) |
| Base de demonstração (`npm run dev:mock`) | `src/api/mock/fixturesDemo.js`. Cenários: CARCINI-BNB (etapa 1 encerrada com repasse), SOLAR-EPESA (saldo negativo), COMUN-CAIXA (etapa vencida e não encerrada), BIOTEC-FACEPE (repasse igual, 4 etapas), HIDRO-AXIA e GENOMA-CNPQ (Etapa Única), NANOMAT-FADE (finalizado) |

## 4. Rotas: o que o Backend já tem

| Rota | Situação |
|---|---|
| `/contas` (`GET/POST`, `GET/PUT/DELETE /{id}`; excluir inativa) | ✅ |
| `GET /etapas-financeiro` (`?projeto_id=`), `GET /{id}`, `GET /garantir-etapa-unica?projeto_id=` | ✅ |
| `POST /etapas-financeiro/sincronizar` `{ projeto_id, etapas: [{ id?, numero, data_inicio, data_fim, valor_distribuido }] }` | ✅ única forma de gravar etapas: `POST`/`PUT`/`DELETE` de uma etapa dão **405**. Valida soma = `valor_orcado` (400), duplicados, vigência dentro do projeto e sem sobreposição (400); etapa omitida é removida, com 409 se tiver lançamentos ou deduções |
| `POST /etapas-financeiro/{id}/encerrar` `{ repassar, distribuicao: [{ rubrica_id, valor }] }` | ⚠️ ver seção 5 |
| `POST /etapas-financeiro/{id}/reabrir` (sem corpo) | ⚠️ sempre em cascata |
| `/rubricas-etapa`: `GET` (`?rubrica_id=`, `?etapa_financeiro_id=`), `GET/{id}`, `POST`, `PUT` | ✅ sem `DELETE` e sem filtro por projeto |
| `/deducoes` com `rubrica_etapa_id` e `itens`; `valor` omitido = soma dos itens | ✅ filtros só `rubrica_id`, `rubrica_etapa_id`, `competencia`, `situacao_financeira`, `apenas_ativas` |
| `GET /rubricas/{id}/dados-financeiros`, `GET /projetos/{id}/dados-financeiros` | ✅ |
| Saldo negativo permitido (sem o 400 "excede o saldo") | ✅ |
| `dividir_por_etapas`, `garantir_etapa_unica` (no service) | ✅ o primeiro **não é chamado por nenhum router** |

## 5. Diferenças entre Front e Backend (decidir de que lado ajustar)

- **`encerrar` não valida a soma** da distribuição (sem 400), não calcula `saldo_final` (fica 0,00) e não exige
  encerrar em ordem.
- **`encerrar` ignora valores ≤ 0:** o Front deixa repassar um saldo negativo (o estouro vai para a etapa
  seguinte), mas o Backend só repassa positivos; ao reabrir, só desfaz positivos. Decisão de negócio em aberto:
  alguns financiadores exigem cobrir o estouro de outra forma.
- **`reabrir`** reabre sempre as seguintes encerradas, sem o 400 "a seguinte tem deduções". O Front já não pergunta.
- **`PUT /rubricas-etapa/{id}`** marca `ajustado_manualmente = true` quando só o `valor_base` muda; por isso o Front
  manda `ajustadoManualmente: false` nas redistribuições automáticas.
- **Dedução em etapa já encerrada:** o Backend não recusa nem recalcula o repasse; o Front só não oferece a fatia de
  etapa encerrada em lançamento novo. Decisão em aberto: permitir com recálculo e auditoria, ou exigir reabrir a etapa.
- **`deduzido` e `saldo` da fatia** vêm sempre 0,00 do Backend (as propriedades não existem no model): o Front os
  recalcula em `listarRubricasEtapa` (`src/api/listagens.js`). Remover quando o Backend corrigir.
- **`itens`** não são conferidos contra o `valor` da dedução (só somados quando o valor vem vazio).

## 6. O que falta

**No Backend**
- [ ] Redistribuir as fatias no servidor (`POST /projetos/{id}/redistribuir-rubricas`, atômico) ou ao salvar rubrica
      e etapas. Hoje o Front calcula e grava uma fatia por vez.
- [ ] `DELETE /rubricas-etapa/{id}`, `?projeto_id=` em `/rubricas-etapa`, `GET /etapas-financeiro/{id}/resumo`,
      `POST /rubricas/previa-divisao`.
- [ ] Filtros `conta_id`, `etapa_financeiro_id` e `projeto_id` em `GET /deducoes` (hoje o Front filtra no cliente).
- [ ] Exportação em planilha (`/contas/exportar` e as demais): não há nenhuma rota; o Front gera localmente.
- [ ] `POST /rubricas-etapa/{id}/devolver-saldo-negativo` (o botão existe no Front e só funciona no backend falso).
- [ ] Validar a soma dos itens (422), monitoramento e limiares somando o consumo pelas fatias, inativar a rubrica
      inativando as fatias (409 com deduções) e auditoria de conta, etapa, fatia, encerrar e reabrir.
- [ ] Migração dos dados antigos (Etapa Única por projeto, fatia por rubrica, deduções ligadas às fatias): as
      migrações só criam as estruturas.
- [ ] Painel de risco pronto (`GET /dashboard` já existe): ver `PROPOSTA_ROTAS_GRAFICOS.md`.
- [ ] `GET /rubricas` sem `projeto_id` ignora `apenas_ativas` e devolve rubricas inativas (o `GET /dashboard` do
      Backend as soma; o Front as esconde com `soAtivos`). O teste do Backend
      `test_rubrica_service_auto_gera_fatias_proporcionais` falha.

**No Front**
- [ ] Cartão e detalhe da dedução mostrarem os itens ("3 beneficiários") com expansão (hoje só no formulário).
- [ ] Tela de Contas com os projetos que compartilham a conta e o extrato de deduções.
- [ ] Ajuste manual da divisão por etapa: decidido **não fazer**; a fatia é sempre calculada.
- [ ] Rodar o roteiro de aceite completo contra o Backend real (`npm run test:integracao` já cobre os fluxos de
      escrita: etapas, fatias, dedução com itens, encerrar e reabrir).

## 7. Conferir

`npm run validar-backend` compara os formulários com os schemas do Backend (hoje 0 erros e 0 avisos) e
`npm run contrato` regenera o `CONTRATO_API.md`. Rode os dois depois de mexer em `src/forms/`.
