import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { servicos } from '../api/servicos'
import CartaoAutenticacao from '../components/CartaoAutenticacao'
import FormularioNovaSenha from '../components/FormularioNovaSenha'

// Primeiro acesso (POST /auth/primeiro-acesso): quem entra pela primeira vez com a senha que o administrador
// cadastrou (`ultimo_login_em` vazio) precisa definir a própria senha antes de usar o sistema. ExigeLogin.jsx manda
// para cá enquanto isso não acontece.
export default function PrimeiroAcesso() {
  const { autenticado, usuario, atualizarUsuario } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const destino = location.state?.de ?? '/dashboard'

  if (!autenticado) return <Navigate to="/login" replace />
  if (usuario.ultimoLoginEm) return <Navigate to={destino} replace />

  const definir = async (novaSenha) => {
    await servicos.auth.primeiroAcesso(novaSenha)
    // O backend registrou o acesso: buscar o usuário de novo traz `ultimo_login_em` preenchido.
    atualizarUsuario(await servicos.auth.eu())
    navigate(destino, { replace: true })
  }

  return (
    <CartaoAutenticacao titulo="Defina a sua senha">
      <p className="mb-4 text-sm text-[var(--color-muted-1)]">Este é o seu primeiro acesso. Crie uma senha pessoal para continuar.</p>
      <FormularioNovaSenha rotulo="Primeiro acesso" rotuloBotao="Salvar e entrar" rotuloEnviando="Salvando…" aoEnviar={definir} />
    </CartaoAutenticacao>
  )
}
