// @vitest-environment node
// Configuração de redirect das hospedagens: o app é uma SPA (rotas do React Router), então qualquer caminho
// que não seja um arquivo precisa devolver o index.html. Sem isso, F5 em /projetos/p1 dá 404.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const raiz = resolve(import.meta.dirname, '..', '..', '..')
const ler = (...partes) => readFileSync(resolve(raiz, ...partes), 'utf8')

describe('fallback de rotas para o index.html', () => {
  it('Netlify / Cloudflare Pages (public/_redirects): regra /* -> /index.html com código 200', () => {
    const regras = ler('public', '_redirects')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
    expect(regras).toHaveLength(1)
    expect(regras[0].split(/\s+/)).toEqual(['/*', '/index.html', '200'])
  })

  it('Apache / Hostgator (public/.htaccess): reescreve para o index.html só o que não é arquivo nem pasta', () => {
    const htaccess = ler('public', '.htaccess')
    expect(htaccess).toMatch(/RewriteEngine On/)
    expect(htaccess).toMatch(/RewriteCond %\{REQUEST_FILENAME\} !-f/)
    expect(htaccess).toMatch(/RewriteCond %\{REQUEST_FILENAME\} !-d/)
    expect(htaccess).toMatch(/RewriteRule \. \/index\.html \[L\]/)
    // as condições vêm antes da regra que reescreve
    expect(htaccess.indexOf('!-f')).toBeLessThan(htaccess.indexOf('RewriteRule . /index.html'))
  })

  it('Vercel (vercel.json): rewrite de tudo para o index.html', () => {
    const config = JSON.parse(ler('vercel.json'))
    expect(config.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }])
  })

  it('Nginx (deploy/nginx.conf.example): try_files com fallback e cache correto', () => {
    const nginx = ler('deploy', 'nginx.conf.example')
    expect(nginx).toMatch(/try_files \$uri \$uri\/ \/index\.html;/)
    expect(nginx).toMatch(/location \/assets\/[\s\S]*immutable/)
    expect(nginx).toMatch(/location = \/index\.html[\s\S]*no-cache/)
  })

  it('os arquivos de public/ são copiados para o build (o Vite copia public/ para dist/)', () => {
    // O .htaccess e o _redirects precisam ficar em public/, senão não chegam ao servidor.
    expect(() => ler('public', '_redirects')).not.toThrow()
    expect(() => ler('public', '.htaccess')).not.toThrow()
  })

  it('o index.html usa caminhos absolutos a partir da raiz (base "/"), como o fallback assume', () => {
    const html = ler('index.html')
    expect(html).toMatch(/src="\/src\/main\.jsx"/)
    expect(html).toMatch(/href="\/favicon\.png"/)
  })
})
