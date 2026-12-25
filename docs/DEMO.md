# Demonstração pública

A demo é o próprio front rodando **só no navegador**, com o backend falso e a base de demonstração
(`src/api/mock/fixturesDemo.js`). Não há API, banco nem e-mail de verdade: nada do que o visitante faz sai da aba
dele, e tudo volta ao estado inicial quando a página é recarregada.

## Como funciona

- `npm run build:demo` (ou `npm run dev:demo`, para ver na sua máquina) é o `vite build --mode demo`, que lê o
  [`.env.demo`](../.env.demo): liga os mocks, a base de demonstração, o histórico, os limiares e a
  `VITE_DEMO_PUBLICA`.
- Com `VITE_DEMO_PUBLICA=true` (e só junto com `VITE_USE_MOCKS=true`, ver `src/config/demo.js`):
  - o login mostra a conta de visitante (`visitante@example.com` / `Demo@2026`) e o botão **Entrar como
    visitante**;
  - todas as telas ganham uma faixa no topo avisando que os dados são fictícios.
- O build normal (`npm run build`) não lê o `.env.demo` e continua recusando mocks: a demo não afeta a produção.
- O resultado é uma pasta `dist/` estática. O [`vercel.json`](../vercel.json) já devolve o `index.html` em
  qualquer rota, então dar F5 em `/projetos` funciona.

## Publicar na Vercel

São duas formas. A **A** (importar do GitHub) republica a demo sozinha a cada push. A **B** (Vercel CLI) serve
se a Vercel não deixar importar o repositório (veja o passo A3).

Antes de começar, rode na sua máquina para ver se está tudo certo:

```bash
npm ci
npm run build:demo
npx vite preview --mode demo
```

Abra o endereço que aparecer (normalmente `http://localhost:4173`), clique em **Entrar como visitante** e navegue.

### A. Importando o repositório do GitHub (painel da Vercel)

1. Crie uma conta em vercel.com com **Continue with GitHub**, usando a conta que tem acesso à organização
   `ITCBio-Softwares`.
2. No painel, clique em **Add New… → Project**. Em **Import Git Repository**, procure `FRIDAy-Frontend`.
   - Se o repositório não aparecer, clique em **Adjust GitHub App Permissions** (ou **Configure GitHub App**),
     escolha a organização `ITCBio-Softwares` e libere o repositório `FRIDAy-Frontend`. Se você não for dona da
     organização, o GitHub manda o pedido para quem é, e essa pessoa precisa aprovar.
3. **Plano gratuito (Hobby) e repositório privado de organização:** a Vercel pode recusar a importação de um
   repositório **privado** que pertence a uma **organização** do GitHub no plano Hobby e pedir o plano Pro. Se
   isso acontecer, use a forma **B** (CLI), que não depende do GitHub, ou importe depois que o repositório for
   público.
4. Clique em **Import**. Na tela **Configure Project**:
   - **Project Name:** `friday-demo` (vira o endereço `https://friday-demo.vercel.app`, se o nome estiver livre).
   - **Framework Preset:** `Vite` (a Vercel detecta sozinha).
   - **Root Directory:** deixe `./`.
   - Abra **Build and Output Settings**, ligue o **Override** do **Build Command** e escreva
     `npm run build:demo`. **Output Directory** fica `dist` e **Install Command** fica o padrão.
   - **Environment Variables:** não precisa de nenhuma. Tudo vem do `.env.demo`.
5. Clique em **Deploy** e espere um ou dois minutos.
6. **Branch:** a Vercel publica em produção a branch padrão do repositório (`main`). Enquanto a demo estiver só na
   branch `claude/epic-carson-2nm05f`, você tem dois caminhos:
   - fazer merge dela na `main`. É seguro para a produção, porque o build normal não usa nada da demo. Mas
     lembre que um push na `main` dispara o workflow `deploy.yml`, que recompila a produção no servidor do
     ITCBio;
   - ou, em **Settings → Environments → Production → Branch Tracking** (em versões antigas do painel:
     **Settings → Git → Production Branch**), trocar a branch para `claude/epic-carson-2nm05f` e fazer um novo
     deploy em **Deployments → ⋯ → Redeploy**.

### B. Pela Vercel CLI (sem importar o repositório)

Na sua máquina, dentro da pasta do `FRIDAy-Frontend`, já na branch da demo:

```bash
git fetch origin claude/epic-carson-2nm05f
git checkout claude/epic-carson-2nm05f
npm install -g vercel
vercel login
vercel
```

O `vercel` faz algumas perguntas:

- **Set up and deploy?** `Y`
- **Which scope?** a sua conta pessoal
- **Link to existing project?** `N`
- **What's your project's name?** `friday-demo`
- **In which directory is your code located?** `./`
- **Want to modify these settings?** `y`. Escolha **Build Command** e escreva `npm run build:demo`. Mantenha a
  Output Directory `dist`.

Esse primeiro deploy é uma prévia, com um endereço temporário. Para publicar no endereço fixo:

```bash
vercel --prod
```

Para republicar depois de mudar a demo, basta rodar `vercel --prod` de novo na mesma pasta.

## Depois de publicar, confira

1. Abra o endereço numa **janela anônima**. Se aparecer uma tela de login da própria Vercel, vá em
   **Settings → Deployment Protection** e desligue **Vercel Authentication** para a produção.
2. Clique em **Entrar como visitante**. Devem aparecer os alertas e depois o Dashboard, com a faixa
   "Demonstração" no topo.
3. Abra **Listagem de Projetos** e dê **F5**: a página tem que recarregar, não dar 404.
4. Crie ou edite alguma coisa e recarregue a página: tudo volta ao estado inicial.

## Observações

- Os termos da Vercel descrevem o plano Hobby como de uso pessoal e não comercial. Para uma demo institucional,
  confirme com o ITCBio se isso serve ou se é melhor uma conta Pro ou da organização.
- Os nomes de pessoas e e-mails da base de demonstração são fictícios, mas alguns usam domínios reais
  (`itcbio.org`, `ufpe.br`, `bnb.gov.br`). Revise antes de divulgar se isso for um problema.
