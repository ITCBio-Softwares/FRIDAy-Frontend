import { useCallback, useEffect, useMemo, useState } from 'react'
import { gravarHorasToken, gravarTema, lerHorasToken, lerTema } from '../data/preferencias'
import { gravarResponsaveis, lerResponsaveis, novoId, ordenarResponsaveis } from '../data/responsaveis'
import { PreferenciasContext } from './usePreferencias'

// Preferências guardadas no navegador (ver src/data/preferencias.js e src/data/responsaveis.js): tema do
// sistema, horas de validade do token JWT e o cadastro de responsáveis. O tema vai para o atributo
// `data-tema` da raiz do documento, que o index.css usa para trocar as cores.
export function PreferenciasProvider({ children }) {
  const [tema, setTemaEstado] = useState(lerTema)
  const [horasToken, setHorasTokenEstado] = useState(lerHorasToken)
  const [responsaveis, setResponsaveis] = useState(() => ordenarResponsaveis(lerResponsaveis()))

  useEffect(() => {
    document.documentElement.dataset.tema = tema
  }, [tema])

  const definirTema = useCallback((novo) => {
    setTemaEstado(novo)
    gravarTema(novo)
  }, [])

  const definirHorasToken = useCallback((horas) => {
    setHorasTokenEstado(horas)
    gravarHorasToken(horas)
  }, [])

  // Toda mudança da lista passa por aqui: ordena por nome e grava.
  const mudarResponsaveis = useCallback((atualizar) => {
    setResponsaveis((atual) => {
      const proxima = ordenarResponsaveis(atualizar(atual))
      gravarResponsaveis(proxima)
      return proxima
    })
  }, [])

  const adicionarResponsavel = useCallback(
    ({ nome, email }) => {
      const novo = { id: novoId(), nome: nome.trim(), email: (email ?? '').trim() }
      mudarResponsaveis((lista) => [...lista, novo])
      return novo
    },
    [mudarResponsaveis]
  )

  const atualizarResponsavel = useCallback(
    (id, { nome, email }) => {
      mudarResponsaveis((lista) => lista.map((r) => (r.id === id ? { ...r, nome: nome.trim(), email: (email ?? '').trim() } : r)))
    },
    [mudarResponsaveis]
  )

  const removerResponsavel = useCallback((id) => mudarResponsaveis((lista) => lista.filter((r) => r.id !== id)), [mudarResponsaveis])

  const valor = useMemo(
    () => ({
      tema,
      definirTema,
      horasToken,
      definirHorasToken,
      responsaveis,
      adicionarResponsavel,
      atualizarResponsavel,
      removerResponsavel,
    }),
    [tema, definirTema, horasToken, definirHorasToken, responsaveis, adicionarResponsavel, atualizarResponsavel, removerResponsavel]
  )

  return <PreferenciasContext.Provider value={valor}>{children}</PreferenciasContext.Provider>
}
