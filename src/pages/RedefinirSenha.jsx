import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { servicos } from '../api/servicos'
import CartaoAutenticacao from '../components/CartaoAutenticacao'
import FormularioNovaSenha from '../components/FormularioNovaSenha'

// Destino do link do e-mail de recuperação (o backend monta `{FRONTEND_URL}/redefinir-senha?token=...`).
// Rota pública: POST /auth/redefinir-senha com o token da URL e a senha nova.
export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [mensagem, setMensagem] = useState('')

  const linkLogin = (
    <Link to="/login" className="block text-center text-sm text-[var(--color-accent)] hover:underline">
      Ir para o login
    </Link>
  )

  if (!token) {
    return (
      <CartaoAutenticacao titulo="Link inválido">
        <p role="alert" className="mb-4 text-center text-sm text-[var(--color-muted-1)]">
          Este link de redefinição está incompleto. Peça um novo em &quot;Esqueci a senha&quot;.
        </p>
        {linkLogin}
      </CartaoAutenticacao>
    )
  }

  if (mensagem) {
    return (
      <CartaoAutenticacao titulo="Senha alterada">
        <p role="status" className="mb-4 text-center text-sm text-[var(--color-muted-1)]">
          {mensagem}
        </p>
        {linkLogin}
      </CartaoAutenticacao>
    )
  }

  const redefinir = async (novaSenha) => {
    const resposta = await servicos.auth.redefinirSenha(token, novaSenha)
    setMensagem(resposta.mensagem)
  }

  return (
    <CartaoAutenticacao titulo="Redefinir a senha">
      <FormularioNovaSenha rotulo="Redefinir a senha" rotuloBotao="Redefinir senha" rotuloEnviando="Salvando…" aoEnviar={redefinir} />
    </CartaoAutenticacao>
  )
}
