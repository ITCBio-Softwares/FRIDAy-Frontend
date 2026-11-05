import { financiador } from './specs/financiador'
import { conta } from './specs/conta'
import { projeto } from './specs/projeto'
import { limiar } from './specs/limiar'
import { rubrica } from './specs/rubrica'
import { deducao } from './specs/deducao'
import { meta } from './specs/meta'
import { etapa } from './specs/etapa'
import { produto } from './specs/produto'
import { usuario } from './specs/usuario'

// Descrição declarativa de cada formulário. Fonte: docs/diagrams/schema.dbml do backend (notas
// "[FRONT - FORMULÁRIO]") e os schemas Pydantic de src/schemas. Propriedades de um campo:
//   chave            nome enviado à API, em camelCase (o client converte para snake_case)
//   tipo             texto | email | url | senha | area | float | inteiro | data | mes | booleano |
//                    select | multiSelect
//   obrigatorio      true (sempre) | 'criacao' (só ao criar)
//   minLen / maxLen  tamanho do texto; min / max / positivo (> 0) para números — iguais aos do schema
//   opcoes           lista estática [{ valor, rotulo }] OU o nome de uma lista vinda da API
//                    ('financiadores' | 'projetos' | 'rubricas' | 'metas' | 'etapas'), resolvida por resolverOpcoes()
//   filtrarPor       select em cascata: mostra só as opções cujo campo de mesmo nome é igual ao valor que o
//                    formulário tem em outro campo. Funciona com `opcoes` relacional (ex.: a meta do produto
//                    só lista metas do projeto escolhido) ou estática (ex.: a natureza da despesa só lista as
//                    da categoria escolhida — cada opção de `naturezaDespesaOpcoes` carrega a sua `categoria`)
//   padrao           valor inicial ao CRIAR (valor ou função); o registro passado a openForm() tem precedência
//   editavelEmEdicao false = travado ao editar; esses campos também não vão no payload de atualização
//   mostrarSe        (dados, emEdicao, listas) => boolean: campo condicional (`listas` = listas da API já carregadas)
//   secao            id de uma das `secoes` do formulário em que o campo aparece (só quando o formulário tem `secoes`)
//   obrigatorioNoServico  true = o schema do backend o marca opcional, mas o service recusa sem ele (o validar-backend não avisa)
//   pendenteBackend  campo/formulário proposto que o backend ainda não tem (vira "adiantado" no validar-backend)
// Formulário longo: `secoes: [{ id, titulo }]` agrupa os campos (cada um com `secao`) e mostra um índice fixo no topo, com o
// número de erros de cada seção. Todo formulário valida o campo ao sair do foco, e não só ao salvar.
// Propriedades do formulário: `lista` (tela de origem, destino padrão ao salvar/excluir), `ajuda`
// (texto no topo da página), `voltarPara(dados, id)` (destino mais específico, ex.: o projeto da
// rubrica), `excluir: false` (sem botão de excluir). Cada formulário tem duas telas, em
// `/{recurso}/novo` e `/{recurso}/:id/editar` (ver src/forms/rotas.js e src/pages/PaginaFormulario.jsx).
// `recurso` é a chave em src/api/servicos.js para onde o formulário grava. `npm run validar-backend`
// confere estes campos contra os schemas do backend.

export const FORM_SPECS = {
  financiador,
  conta,
  projeto,
  limiar,
  rubrica,
  deducao,
  meta,
  etapa,
  produto,
  usuario,
}

export { listasNecessarias, montarOpcoesDoCampo, resolverOpcoes, valorPadrao } from './opcoes'
