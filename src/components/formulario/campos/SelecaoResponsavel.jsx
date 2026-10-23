import { usePreferencias } from '../../../context/usePreferencias'
import { CLASSE_INPUT } from './estilos'
import { LinkGerenciarResponsaveis } from './ListaResponsaveis'

// Uma pessoa do cadastro de responsáveis (ex.: o coordenador de um projeto). O valor do campo é só o nome, como
// o backend guarda. Um nome já gravado que não está (mais) no cadastro continua como opção, para não sumir.
export function SelecaoResponsavel({ props, valor, aoMudar }) {
  const { responsaveis } = usePreferencias()
  const nomes = [...new Set(responsaveis.map((r) => r.nome))]
  const foraDoCadastro = valor && !nomes.includes(valor)
  return (
    <>
      <select {...props} value={valor ?? ''} onChange={(e) => aoMudar(e.target.value)} className={`${CLASSE_INPUT} bg-white`}>
        <option value="">{nomes.length === 0 && !valor ? 'Nenhum responsável cadastrado' : 'Nenhum'}</option>
        {foraDoCadastro && <option value={valor}>{valor}</option>}
        {nomes.map((nome) => (
          <option key={nome} value={nome}>
            {nome}
          </option>
        ))}
      </select>
      <LinkGerenciarResponsaveis />
    </>
  )
}
