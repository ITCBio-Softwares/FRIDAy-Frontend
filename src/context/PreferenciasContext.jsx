import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { CHAVES } from '../api/chaves'
import { TEMA_PADRAO, gravarTema, lerTema, temaValido } from '../data/preferencias'
import { useAuth } from './useAuth'
import { PreferenciasContext } from './usePreferencias'

// Preferências de quem usa o sistema, vindas do Backend (com o login). A validade do token (`/configuracoes/sistema`)
// não passa por aqui: o texto "Validade padrão" do menu (só leitura) a consulta só quando aparece (components/PreferenciasDoMenu.jsx).
//  - tema (`GET`/`PUT /usuarios/me/preferencias`): do usuário logado. O localStorage guarda só uma cópia, para a tela de
//    login e o primeiro desenho já saírem no tema certo; quando o Backend responde, a resposta dele vale.
// O tema vai para o atributo `data-tema` da raiz do documento, que o index.css usa para trocar as cores.
export function PreferenciasProvider({ children }) {
  const { autenticado, usuario } = useAuth()
  const cliente = useQueryClient()
  // Tema que a pessoa escolheu nesta sessão (vale só para quem escolheu; outra pessoa que entre depois parte do dela).
  const [escolhido, setEscolhido] = useState(null)

  const preferencia = useQuery({
    queryKey: [CHAVES.preferencias, usuario?.id],
    queryFn: servicos.preferencias.obter,
    enabled: autenticado,
    retry: false,
  })
  const temaDoServidor = preferencia.data?.tema
  // Sem login (a tela de login, esqueci a senha etc.) o tema é sempre o claro, e também no primeiro acesso (já há
  // sessão, mas a pessoa ainda não definiu a senha: `ultimo_login_em` vazio, ver pages/PrimeiroAcesso.jsx). Depois
  // vale a escolha de agora, senão a preferência guardada no Backend; até ela chegar, a cópia local do último tema
  // evita um lampejo do claro.
  const primeiroAcesso = autenticado && !usuario?.ultimoLoginEm
  const claroForcado = !autenticado || primeiroAcesso
  const tema = claroForcado
    ? TEMA_PADRAO
    : ((escolhido && escolhido.usuarioId === usuario?.id ? escolhido.tema : null) ??
      (temaValido(temaDoServidor) ? temaDoServidor : lerTema()))

  useEffect(() => {
    document.documentElement.dataset.tema = tema
    if (!claroForcado) gravarTema(tema) // a cópia só segue quem está no sistema; o claro forçado do login não a apaga
  }, [tema, claroForcado])

  const { mutate: enviarTema } = useMutation({
    mutationFn: servicos.preferencias.atualizar,
    onSuccess: (resposta) => cliente.setQueryData([CHAVES.preferencias, usuario?.id], resposta),
  })
  const usuarioId = usuario?.id
  const definirTema = useCallback(
    (novo) => {
      if (!temaValido(novo)) return
      setEscolhido({ usuarioId, tema: novo })
      if (autenticado) enviarTema(novo)
    },
    [autenticado, usuarioId, enviarTema]
  )

  const valor = useMemo(() => ({ tema, definirTema }), [tema, definirTema])

  return <PreferenciasContext.Provider value={valor}>{children}</PreferenciasContext.Provider>
}
