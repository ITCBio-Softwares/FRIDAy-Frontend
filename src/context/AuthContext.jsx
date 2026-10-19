import { useCallback, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { AuthContext } from './useAuth'

const CHAVE_SESSAO = 'sigpro_sessao'

function lerSessao() {
  try {
    const bruto = localStorage.getItem(CHAVE_SESSAO)
    const sessao = bruto ? JSON.parse(bruto) : null
    // Só vale uma sessão com token e usuário identificado; qualquer outra coisa guardada (lixo, versão antiga) conta como sem login.
    return typeof sessao?.token === 'string' && sessao.token && sessao.usuario?.id ? sessao : null
  } catch {
    return null
  }
}

function gravarSessao(sessao) {
  try {
    if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao))
    else localStorage.removeItem(CHAVE_SESSAO)
  } catch {
    // localStorage pode estar bloqueado (aba anônima, por exemplo): a sessão só não sobrevive a um F5.
  }
}

// Sessão de quem está logado: { token, usuario }, guardada no localStorage pra sobreviver a um F5. Login
// ainda não existe no backend real (ver docs/PROPOSTA_ROTAS_AUTH.md) — só funciona de verdade contra o
// mock (VITE_USE_MOCKS=true). ExigeLogin.jsx (usado pelo AppLayout) exige `autenticado` pra mostrar qualquer tela do sistema.
export function AuthProvider({ children }) {
  const cliente = useQueryClient()
  const [sessao, setSessao] = useState(lerSessao)

  const login = useCallback(async (email, senha) => {
    const resposta = await servicos.auth.login(email, senha)
    setSessao(resposta)
    gravarSessao(resposta)
    return resposta
  }, [])

  const logout = useCallback(() => {
    setSessao(null)
    gravarSessao(null)
    cliente.clear() // os dados em cache eram de quem saiu: a próxima pessoa não pode vê-los
  }, [cliente])

  // Atualiza o usuário da sessão depois de "Editar informações" salvar (nome/e-mail podem ter mudado),
  // sem precisar logar de novo.
  const atualizarUsuario = useCallback((usuario) => {
    setSessao((atual) => {
      if (!atual) return atual
      const nova = { ...atual, usuario: { ...atual.usuario, ...usuario } }
      gravarSessao(nova)
      return nova
    })
  }, [])

  const valor = useMemo(
    () => ({ usuario: sessao?.usuario ?? null, autenticado: !!sessao, login, logout, atualizarUsuario }),
    [sessao, login, logout, atualizarUsuario]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
