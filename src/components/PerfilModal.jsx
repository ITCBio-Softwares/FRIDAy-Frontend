import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import { useUi } from '../context/useUi'
import { useModalAcessivel } from '../hooks/useModalAcessivel'
import { servicos } from '../api/servicos'
import { CLASSE_INPUT } from './CampoFormulario'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Mesma regra de senha do backend (validar_formato_senha em usuario_schema.py): 8+ caracteres, 1
// maiúscula, 1 minúscula, 1 número — igual ao que validacao.js já aplica no campo tipo "senha".
function erroDeSenha(senha) {
  const faltas = []
  if (senha.length < 8) faltas.push('8+ caracteres')
  if (!/[A-Z]/.test(senha)) faltas.push('1 letra maiúscula')
  if (!/[a-z]/.test(senha)) faltas.push('1 letra minúscula')
  if (!/\d/.test(senha)) faltas.push('1 número')
  return faltas.length > 0 ? `A senha precisa ter ${faltas.join(', ')}` : null
}

// "Editar informações" do menu do usuário: nome, e-mail e (opcional) nova senha, num formulário pequeno
// em modal — mesmo PUT /usuarios/{id} que a tela de Usuários já usa, só que da própria pessoa logada.
export default function PerfilModal({ aoFechar }) {
  const ref = useModalAcessivel(true)
  const { usuario, atualizarUsuario } = useAuth()
  const ui = useUi()
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [email, setEmail] = useState(usuario?.email ?? '')
  const [novaSenha, setNovaSenha] = useState('')
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  const salvar = async (e) => {
    e.preventDefault()
    if (enviando) return

    const proximosErros = {}
    if (nome.trim().length < 2) proximosErros.nome = 'Use pelo menos 2 caracteres'
    if (!REGEX_EMAIL.test(email.trim())) proximosErros.email = 'Informe um e-mail válido'
    if (novaSenha) {
      const msg = erroDeSenha(novaSenha)
      if (msg) proximosErros.senha = msg
    }
    if (Object.keys(proximosErros).length > 0) {
      setErros(proximosErros)
      return
    }

    setErros({})
    setErroGeral('')
    setEnviando(true)
    try {
      const dados = { nome: nome.trim(), email: email.trim() }
      if (novaSenha) dados.senha = novaSenha
      const atualizado = await servicos.usuarios.atualizar(usuario.id, dados)
      atualizarUsuario(atualizado)
      ui.showToast('Informações atualizadas')
      aoFechar()
    } catch (erro) {
      setErros(erro.campos ?? {})
      setErroGeral(erro.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && !enviando && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !enviando) {
          e.stopPropagation()
          aoFechar()
        }
      }}
    >
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="titulo-perfil" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="titulo-perfil" className="mb-4 font-serif text-lg font-semibold">
          Editar informações
        </h2>

        <form onSubmit={salvar} className="flex flex-col gap-4">
          {erroGeral && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-[var(--color-critical)]">
              {erroGeral}
            </p>
          )}

          <div>
            <label htmlFor="perfil-nome" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
              Nome
            </label>
            <input id="perfil-nome" value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erros.nome} className={CLASSE_INPUT} />
            {erros.nome && <p className="mt-1 text-xs text-[var(--color-critical)]">{erros.nome}</p>}
          </div>

          <div>
            <label htmlFor="perfil-email" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
              E-mail
            </label>
            <input id="perfil-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!erros.email} className={CLASSE_INPUT} />
            {erros.email && <p className="mt-1 text-xs text-[var(--color-critical)]">{erros.email}</p>}
          </div>

          <div className="border-t border-[var(--color-border-faint)] pt-4">
            <label htmlFor="perfil-senha" className="mb-1.5 block text-sm text-[var(--color-muted-1)]">
              Mudar a senha (opcional)
            </label>
            <input
              id="perfil-senha"
              type="password"
              autoComplete="new-password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              aria-invalid={!!erros.senha}
              className={CLASSE_INPUT}
            />
            {erros.senha ? (
              <p className="mt-1 text-xs text-[var(--color-critical)]">{erros.senha}</p>
            ) : (
              <p className="mt-1 text-xs text-[var(--color-muted-3)]">Deixe em branco para manter a senha atual.</p>
            )}
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={aoFechar}
              disabled={enviando}
              className="rounded-md border border-[var(--color-border)] px-4 py-2 text-sm hover:bg-[var(--color-app-bg)] disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="rounded-md bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
            >
              {enviando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
