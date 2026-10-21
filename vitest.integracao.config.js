import { defineConfig } from 'vitest/config'

// Testes contra o Backend de verdade (sem mock): `npm run test:integracao`.
// Precisa do Backend no ar; o endereço vem de INTEGRACAO_API_URL (padrão http://localhost:8080).
// ATENÇÃO: grava dados no banco que o Backend estiver usando. Use um banco de desenvolvimento, nunca o de produção.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/testes/integracao/**/*.integracao.js'],
    testTimeout: 30000,
    env: {
      VITE_USE_MOCKS: 'false',
      VITE_API_URL: process.env.INTEGRACAO_API_URL ?? 'http://localhost:8080',
      VITE_API_CASE: 'snake',
    },
  },
})
