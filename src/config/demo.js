import { ligado } from './recursos'

// Demonstração pública (npm run build:demo, ver .env.demo e docs/DEMO.md): o app roda só com o backend falso,
// já entra logado como visitante (sem tela de login) e mostra uma faixa avisando que os dados são fictícios.
// Só vale junto com VITE_USE_MOCKS=true, para nunca aparecer num build que fala com a API de verdade.
export const demoPublica = () => ligado(import.meta.env.VITE_DEMO_PUBLICA) && import.meta.env.VITE_USE_MOCKS === 'true'

// Sessão do visitante, aberta sozinha pelo AuthContext na demo. O token segue o formato do backend falso
// (`mock-token-<id do usuário>`, ver src/api/mock/handler.js) e o usuário é o `u-visitante` de
// src/api/mock/fixturesDemo.js; o `GET /usuarios/me` feito ao abrir o app completa os dados dele.
export const SESSAO_DEMO = Object.freeze({
  token: 'mock-token-u-visitante',
  usuario: Object.freeze({
    id: 'u-visitante',
    nome: 'Visitante da Demonstração',
    email: 'visitante@example.com',
    status: 'ATIVO',
    ultimoLoginEm: '2026-09-01T10:00:00',
  }),
})
