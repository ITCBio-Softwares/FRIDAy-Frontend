import { Link } from 'react-router-dom'
import { usePreferencias } from '../../../context/usePreferencias'
import { chaveDoResponsavel } from '../../../data/responsaveis'
import { CLASSE_INPUT } from './estilos'

// Responsáveis de uma etapa, escolhidos entre as pessoas cadastradas em Responsáveis (usePreferencias). Cada
// escolha vira um registro da tabela RESPONSAVEL no backend (1-N com a etapa): `valor` é sempre a lista inteira
// de `{ nome, email }` e adicionar ou tirar alguém manda a lista inteira de novo pro aoMudar (o PUT da etapa
// substitui todos os responsáveis pelos que vierem no campo). Quem já estava na etapa mas não está (mais) no
// cadastro continua aparecendo e pode ser tirado.
export function ListaResponsaveis({ campo, valor, desabilitado, aoMudar }) {
  const { responsaveis } = usePreferencias()
  const linhas = valor ?? []
  const escolhidos = new Set(linhas.map(chaveDoResponsavel))
  const disponiveis = responsaveis.filter((r) => !escolhidos.has(chaveDoResponsavel(r)))
  const adicionar = (id) => {
    const pessoa = responsaveis.find((r) => r.id === id)
    if (pessoa) aoMudar([...linhas, { nome: pessoa.nome, email: pessoa.email }])
  }
  const remover = (i) => aoMudar(linhas.filter((_, idx) => idx !== i))
  const mensagemVazia =
    responsaveis.length === 0
      ? 'Nenhum responsável cadastrado'
      : disponiveis.length === 0
        ? 'Todos já foram adicionados'
        : 'Adicionar responsável…'

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted-1">{campo.rotulo}</legend>
      {linhas.length === 0 ? (
        <p className="mb-2 text-sm text-muted-4">Nenhum responsável adicionado.</p>
      ) : (
        <ul className="mb-2 flex flex-wrap gap-2">
          {linhas.map((linha, i) => (
            <li
              key={chaveDoResponsavel(linha)}
              className="flex items-center gap-2 rounded-full border border-border bg-accent-soft py-1 pr-1 pl-3 text-sm"
            >
              <span>
                {linha.nome}
                {linha.email && <span className="text-muted-3"> · {linha.email}</span>}
              </span>
              <button
                type="button"
                onClick={() => remover(i)}
                disabled={desabilitado}
                aria-label={`Remover responsável ${linha.nome}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-critical hover:bg-red-50 disabled:opacity-50"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <select
        value=""
        onChange={(e) => adicionar(e.target.value)}
        disabled={desabilitado || disponiveis.length === 0}
        aria-label={`Adicionar ${campo.rotulo.toLowerCase()}`}
        className={`${CLASSE_INPUT} bg-white`}
      >
        <option value="">{mensagemVazia}</option>
        {disponiveis.map((r) => (
          <option key={r.id} value={r.id}>
            {r.email ? `${r.nome} (${r.email})` : r.nome}
          </option>
        ))}
      </select>
      <LinkGerenciarResponsaveis />
    </fieldset>
  )
}

export function LinkGerenciarResponsaveis() {
  return (
    <p className="mt-1.5 text-xs text-muted-3">
      As pessoas vêm do cadastro de{' '}
      <Link to="/responsaveis" className="font-medium text-accent hover:underline">
        Responsáveis
      </Link>
      .
    </p>
  )
}
