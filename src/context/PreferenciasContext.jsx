import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { CHAVES } from '../api/chaves'
import { gravarTema, lerTema, temaValido } from '../data/preferencias'
import { useAuth } from './useAuth'
import { PreferenciasContext } from './usePreferencias'

// Preferências de quem usa o sistema, vindas do Backend (com o login). A validade do token (`/configuracoes/sistema`)
// não passa por aqui: o campo "Horas de sessão" do menu a consulta só quando aparece (components/PreferenciasDoMenu.jsx).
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
  // Escolha de agora > preferência guardada no Backend > cópia local (tela de login e primeiro desenho).
  const tema =
    (escolhido && escolhido.usuarioId === usuario?.id ? escolhido.tema : null) ?? (temaValido(temaDoServidor) ? temaDoServidor : lerTema())

  useEffect(() => {
    document.documentElement.dataset.tema = tema
    gravarTema(tema)
  }, [tema])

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
