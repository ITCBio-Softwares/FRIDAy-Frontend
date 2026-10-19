# Senhas dos usuários do mock

Só pra uso local, com `VITE_USE_MOCKS=true` — login contra o backend real ainda não existe (ver
`docs/PROPOSTA_ROTAS_AUTH.md`). As senhas em texto claro **não** ficam no código: `src/api/mock/fixtures.js`
e `src/api/mock/fixturesDemo.js` guardam só o `senhaHash` (SHA-256 da senha + uma "pimenta" fixa — não é
segurança de verdade, só evita texto puro na memória do mock; ver `hashSenha` em `src/api/mock/handler.js`).

Todas seguem a regra do backend: 8+ caracteres, 1 maiúscula, 1 minúscula, 1 número.

## Base de testes (`fixtures.js`, `npm test`)

| E-mail | Senha | Status |
|---|---|---|
| gabriela@exemplo.org | `SenhaForte1` | Ativo |
| rafael@exemplo.org | `SenhaForte2` | Ativo |
| helena@exemplo.org | `SenhaForte3` | Inativo — login recusado (403) mesmo com a senha certa |

## Base de demonstração (`fixturesDemo.js`, `npm run dev:mock`)

| E-mail | Senha | Status |
|---|---|---|
| admin@sigpro.org | `Admin@2026` | Ativo |
| gestora@sigpro.org | `Gestora@2026` | Ativo |
| auditor@sigpro.org | `Auditor@2026` | Ativo |
| roberto.cavalcanti@itcbio.org | `Roberto@2026` | Ativo |
| juliana.vasconcelos@itcbio.org | `Juliana@2026` | Ativo |
| marcos.ferreira@ufpe.br | `Marcos@2026` | Ativo |
| camila.torres@ufpe.br | `Camila@2026` | Ativo |
| marcelo.cavalcanti@itcbio.org | `Marcelo@2026` | Ativo |
| mariana.prado@bnb.gov.br | `Mariana@2026` | Ativo |
| lucas.albuquerque@sigpro.org | `Lucas@2026` | Inativo — login recusado (403) mesmo com a senha certa |

## Trocando a senha

"Editar informações" (menu do usuário) grava a nova senha via `PUT /usuarios/{id}` — o mock recalcula o
`senhaHash` na hora (mesma função `hashSenha`) e a senha antiga listada aqui para de funcionar. Se você
trocar a senha de alguém pela tela, essa tabela fica desatualizada para aquele usuário.
