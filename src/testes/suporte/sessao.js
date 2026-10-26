import { gravarSessao } from '../../api/sessao'

// Simula quem já fez login (o AuthProvider lê a sessão do localStorage ao montar): a Gabriela da base de testes.
export const GABRIELA = {
  id: 'u1',
  nome: 'Gabriela Lima',
  email: 'gabriela@exemplo.org',
  status: 'ATIVO',
  ultimoLoginEm: '2026-09-01T10:00:00',
}
export const logarComoGabriela = () => gravarSessao({ token: `mock-token-${GABRIELA.id}`, usuario: GABRIELA })
