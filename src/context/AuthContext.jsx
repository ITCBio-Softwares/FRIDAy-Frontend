import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { aoExpirarSessao, gravarSessao, lerSessao } from '../api/sessao'
import { AuthContext } from './useAuth'

// Sessão de quem está logado: { token, usuario } (guardada por api/sessao.js). O login é o `POST /login` do
// backend (docs/LOGIN.md); o token vai em toda chamada (api/client.js) e ExigeLogin.jsx exige `autenticado`
// pra mostrar qualquer tela do sistema. Ao abrir o app com uma sessão guardada, `GET /usuarios/me` confere se ela
// ainda vale (token vencido ou usuário desativado depois de entrar derrubam a sessão).
export function AuthProvider({ children }) {
  const cliente = useQueryClient()
  const [sessao, setSessao] = useState(lerSessao)
  const token = sessao?.token

  const login = useCallback(async (email, senha) => {
    const resposta = await servicos.auth.login(email, senha)
    // O backend manda o JWT em `access_token` e repete em `token`.
    const nova = { token: resposta.token ?? resposta.accessToken, usuario: resposta.usuario }
    gravarSessao(nova) // antes do setState: as consultas disparadas pela próxima tela já levam o token
    setSessao(nova)
    return nova
  }, [])

  const logout = useCallback(() => {
    gravarSessao(null)
    setSessao(null)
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

  // O client avisa quando o backend responde 401 numa rota protegida: a sessão acabou.
  useEffect(() => aoExpirarSessao(logout), [logout])

  // Revalida a sessão guardada ao abrir o app (e a cada novo login): 401/403 derrubam; falha de rede não.
  useEffect(() => {
    if (!token) return
    let ativo = true
    servicos.auth
      .eu()
      .then((usuario) => ativo && atualizarUsuario(usuario))
      .catch((erro) => ativo && (erro.status === 401 || erro.status === 403) && logout())
    return () => {
      ativo = false
    }
  }, [token, atualizarUsuario, logout])

  const valor = useMemo(
    () => ({ usuario: sessao?.usuario ?? null, autenticado: !!sessao, login, logout, atualizarUsuario }),
    [sessao, login, logout, atualizarUsuario]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
