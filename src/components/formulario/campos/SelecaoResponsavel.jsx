import { CLASSE_INPUT } from './estilos'
import { LinkGerenciarResponsaveis } from './ListaResponsaveis'

// Uma pessoa do cadastro de Responsáveis (ex.: o coordenador de um projeto). O valor do campo é o `id` dela
// (`coordenador_id`); o backend copia o nome para `coordenador`. `opcoes.lista` traz também, se for o caso, o
// coordenador antigo só em texto (ver COORDENADOR_LEGADO em forms/auxiliares.js).
export function SelecaoResponsavel({ props, valor, opcoes, aoMudar }) {
  const lista = opcoes?.lista ?? []
  return (
    <>
      <select {...props} value={valor ?? ''} onChange={(e) => aoMudar(e.target.value)} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{opcoes?.carregando ? 'Carregando…' : lista.length === 0 ? 'Nenhum responsável cadastrado' : 'Nenhum'}</option>
        {lista.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <LinkGerenciarResponsaveis />
    </>
  )
}
