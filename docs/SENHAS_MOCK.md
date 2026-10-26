# Senhas dos usuários de desenvolvimento

Contas de desenvolvimento, para uso local. Duas bases diferentes:

- **Base de testes** (`fixtures.js`): só existe no backend falso, que a suíte de testes (`npm test`) usa. Não existe
  no Backend real.
- **Base de demonstração** (`fixturesDemo.js`): vale para o `npm run dev:mock` (`VITE_USE_MOCKS=true`) **e também**
  para um banco do Backend real populado com `python scripts/popular_banco.py` (SIGPRO---Backend): e-mails, senhas e
  status são os mesmos do seed. Num banco sem esse seed, ou com usuários cadastrados à mão, as contas são outras
  (ver `docs/LOGIN.md`).

No Backend real, o seed deixa `ultimo_login_em` vazio, então o primeiro login de cada conta leva a
`/primeiro-acesso`: a senha definida ali passa a valer e a listada aqui deixa de funcionar para aquele usuário.

As senhas em texto claro **não** ficam no código do Front: `src/api/mock/fixtures.js` e
`src/api/mock/fixturesDemo.js` guardam só o `senhaHash` (SHA-256 da senha + uma "pimenta" fixa — não é segurança de
verdade, só evita texto puro na memória do mock; ver `hashSenha` em `src/api/mock/senhas.js`). O Backend guarda
bcrypt (`get_password_hash`).

Todas seguem a regra do backend: 8+ caracteres, 1 maiúscula, 1 minúscula, 1 número.

## Base de testes (`fixtures.js`, `npm test`)

| E-mail | Senha | Status |
|---|---|---|
| gabriela@exemplo.org | `SenhaForte1` | Ativo |
| rafael@exemplo.org | `SenhaForte2` | Ativo |
| helena@exemplo.org | `SenhaForte3` | Inativo — login recusado (403) mesmo com a senha certa |

## Base de demonstração (`fixturesDemo.js`, `npm run dev:mock` e o seed do Backend)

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

"Editar informações" (menu do usuário) grava a nova senha via `PUT /usuarios/{id}`; a senha antiga listada aqui
para de funcionar (no mock, o `senhaHash` é recalculado na hora; no Backend, gera-se um novo hash bcrypt). Se você
trocar a senha de alguém pela tela, essa tabela fica desatualizada para aquele usuário.
