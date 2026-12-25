import { ligado } from './recursos'

// Demonstração pública (npm run build:demo, ver .env.demo e docs/DEMO.md): o app roda só com o backend falso
// e mostra a conta de visitante no login e uma faixa avisando que os dados são fictícios. Só vale junto com
// VITE_USE_MOCKS=true, para nunca aparecer num build que fala com a API de verdade.
export const demoPublica = () => ligado(import.meta.env.VITE_DEMO_PUBLICA) && import.meta.env.VITE_USE_MOCKS === 'true'

// Conta de visitante da base de demonstração (src/api/mock/fixturesDemo.js). A senha fica em texto claro de
// propósito: ela aparece na própria tela de login da demo e só existe no backend falso, nunca no real.
export const CONTA_DEMO = Object.freeze({ email: 'visitante@example.com', senha: 'Demo@2026' })
