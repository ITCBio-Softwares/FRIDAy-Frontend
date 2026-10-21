import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'

// QUAL-03: impede publicar, sem querer, um build que fala com o backend falso (dados fictícios).
// Para uma demonstração de propósito, defina VITE_PERMITIR_MOCKS_EM_PRODUCAO=true.
function bloquearMocksEmProducao(env) {
  return {
    name: 'bloquear-mocks-em-producao',
    apply: 'build',
    buildStart() {
      if (env.VITE_USE_MOCKS === 'true' && env.VITE_PERMITIR_MOCKS_EM_PRODUCAO !== 'true') {
        this.error(
          'VITE_USE_MOCKS=true em um build de produção: o app usaria dados fictícios. ' +
            'Desligue VITE_USE_MOCKS ou, para uma demonstração, defina VITE_PERMITIR_MOCKS_EM_PRODUCAO=true.'
        )
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), bloquearMocksEmProducao(loadEnv(mode, process.cwd(), 'VITE_'))],
  // Endereço do front em desenvolvimento: http://localhost:3000 (o CORS do backend precisa liberar essa origem).
  // strictPort: se a 3000 estiver ocupada, falha em vez de trocar de porta (o CORS do backend só libera a 3000).
  // host: no Windows o padrão ("localhost") pode escutar só em IPv6 (::1), e o navegador que tenta 127.0.0.1 não abre.
  server: { host: '127.0.0.1', port: 3000, strictPort: true },
  resolve: {
    alias: {
      // frappe-gantt não lista o CSS no campo "exports" do seu package.json,
      // então o import direto do arquivo precisa desse atalho manual.
      'frappe-gantt/dist/frappe-gantt.css': fileURLToPath(
        new URL('./node_modules/frappe-gantt/dist/frappe-gantt.css', import.meta.url)
      ),
    },
  },
  // Testes (npm test): jsdom para os componentes; os arquivos de API rodam em ambiente node
  // (comentário `// @vitest-environment node` no topo). Os testes usam o backend falso, sem latência.
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/suporte-testes/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
    // Fixa o ambiente para o resultado não depender do .env de quem roda os testes.
    env: {
      VITE_USE_MOCKS: 'true',
      VITE_MOCK_LATENCIA_MS: '0',
      VITE_RECURSO_GANTT: 'false',
      VITE_RECURSO_LIMIARES: 'false',
      VITE_RECURSO_HISTORICO: 'false',
      VITE_API_CASE: 'snake',
    },
  },
}))
