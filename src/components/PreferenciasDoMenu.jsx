import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { servicos } from '../api/servicos'
import { CHAVES } from '../api/chaves'
import { usePreferencias } from '../context/usePreferencias'
import { useUi } from '../context/useUi'
import { TEMAS, validarHorasToken } from '../data/preferencias'
import Icon from './Icon'

// Preferências pessoais dentro do menu do usuário (MenuUsuario.jsx). Vêm do Backend (ver PreferenciasContext.jsx).

// Alterna entre os temas claro e escuro. O ícone mostra o tema atual: sol no claro, lua no escuro.
export function BotaoTema() {
  const { tema, definirTema } = usePreferencias()
  const escuro = tema === 'escuro'
  const rotulo = TEMAS.find((t) => t.valor === tema)?.rotulo ?? ''
  return (
    <div className="px-3 py-2">
      <button
        type="button"
        onClick={() => definirTema(escuro ? 'claro' : 'escuro')}
        title={`Mudar para o tema ${escuro ? 'claro' : 'escuro'}`}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-border bg-app-bg px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
      >
        <Icon name={escuro ? 'lua' : 'sol'} size={18} />
        Tema: {rotulo}
      </button>
    </div>
  )
}

// Horas de validade do token JWT (`PUT /configuracoes/sistema`). Grava ao sair do campo ou com Enter; valor inválido, ou
// recusado pelo Backend (422), mostra o erro e não muda nada.
export function CampoHorasSessao() {
  const ui = useUi()
  const cliente = useQueryClient()
  const configuracao = useQuery({ queryKey: [CHAVES.configuracaoSistema], queryFn: servicos.configuracoes.sistema, retry: false })
  const horasToken = configuracao.data?.tokenValidadeHoras
  const carregandoHorasToken = configuracao.isPending
  const [editado, setEditado] = useState(null) // o que a pessoa digitou; sem digitar, vale o valor do Backend
  const [erro, setErro] = useState(null)
  const [gravando, setGravando] = useState(false)

  const texto = editado ?? (horasToken != null ? String(horasToken) : '')

  const gravar = async () => {
    if (gravando || horasToken == null) return
    const problema = validarHorasToken(texto)
    setErro(problema)
    if (problema || Number(texto) === horasToken) return
    setGravando(true)
    try {
      const nova = await servicos.configuracoes.atualizarSistema(Number(texto))
      cliente.setQueryData([CHAVES.configuracaoSistema], nova)
      setEditado(null)
      ui.showToast('Horas de sessão salvas')
    } catch (e) {
      setErro(e.campos?.tokenValidadeHoras ?? e.message ?? 'Não foi possível salvar as horas de sessão.')
    } finally {
      setGravando(false)
    }
  }

  const indisponivel = horasToken == null
  return (
    <div className="px-3 py-2 text-sm">
      <label className="flex items-center justify-between gap-2">
        Horas de sessão:
        <input
          type="number"
          inputMode="numeric"
          step="1"
          value={indisponivel ? '' : texto}
          placeholder={carregandoHorasToken ? '…' : '—'}
          disabled={indisponivel || gravando}
          onChange={(e) => setEditado(e.target.value)}
          onBlur={gravar}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), gravar())}
          aria-invalid={!!erro}
          aria-describedby={erro ? 'horas-sessao-erro' : undefined}
          className="w-16 rounded-md border border-border px-2 py-1 text-right text-sm outline-none focus:border-accent disabled:opacity-60 aria-[invalid=true]:border-critical"
        />
      </label>
      {erro && (
        <p id="horas-sessao-erro" role="alert" className="mt-1 text-xs text-critical">
          {erro}
        </p>
      )}
    </div>
  )
}
