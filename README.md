# Estoqueia

Gestão de estoque multiempresa para pequenas e médias empresas brasileiras. O produto centraliza produtos, saldo, movimentações, importação de planilhas e entrada de nota fiscal por foto, com isolamento por empresa no PostgreSQL.

Este repositório contém o MVP em Next.js (App Router), pronto para avaliação local no **Modo Demonstração** e para operação em produção com Supabase.

> **Publicação:** o passo a passo de deploy, domínio, backup e rollback está em [`docs/DEPLOY.md`](docs/DEPLOY.md). Nada deve ir ao ar sem o "ok" de **CEO, QA e Segurança** — veja os portões de aprovação no documento de deploy.

## Status da entrega (11/12/2026)

**Rodada 2 — pós-QA.** O QA independente reprovou a primeira entrega com 20 achados (2 bloqueantes). Todos os bloqueantes foram corrigidos e revalidados: a importação agora reconhece duplicados por SKU, código de barras **e** nome (não sobrescreve mais o cadastro na estratégia “Somar”), a mesma nota fiscal não pode ser lançada duas vezes (demo e RPC `commit_invoice`), sinais negativos viram erro de linha, e a remoção de foto principal passa a persistir. Também entraram: imagens próprias do seed, página offline estática que abre sem JS e sem servidor, 404 real para IDs inválidos, `noindex` no painel, canonical/OG nas páginas públicas, contraste AA, landmarks, hierarquia de headings, foco de retorno do diálogo, atalhos de gestão ocultos para Operador e CSV de erros da importação coerente com o commit.

**Validado nesta rodada:** typecheck e build verdes; smoke E2E de 15 fluxos sem erros de console; axe (wcag2a/aa/21a/aa/22aa + best-practice) com **0 violações em 18 rotas**; 404 real em `/produtos/:id` e `/notas/:id` inválidos; nenhuma rolagem horizontal entre 360 e 1440 px; importação CSV, XLSX e JSON; nota por foto com e sem arquivo; produto novo por nota com foto; exclusão lógica preservando histórico; exportações CSV/PDF/JSON para Admin e Operador; fallback offline confirmado com o servidor desligado. Detalhes em [`docs/QA-RETEST.md`](docs/QA-RETEST.md) e [`docs/SECURITY-REPORT.md`](docs/SECURITY-REPORT.md).

**Pendente para go-live:** preencher as credenciais de Supabase e Gemini, aplicar as migrations, repetir os testes de dois tenants e de entrada/saída/importação em staging, revisar juridicamente termos e política de privacidade e cumprir os portões de aprovação de `docs/DEPLOY.md`.

---

## O que é o Estoqueia

- **Dashboard** com valor em estoque, itens abaixo do mínimo, entradas/saídas e produtos com mais giro.
- **Produtos** com SKU, código de barras, categoria, unidade, custo, preço, validade, foto e histórico de saldo.
- **Movimentações** de entrada, saída, ajuste, perda e devolução, com saldo anterior e posterior.
- **Clientes** com cadastro por empresa, importação CSV/XLSX/JSON com mapeamento de colunas e histórico completo de compras por cliente (saídas vinculadas).
- **Importação** de CSV, XLSX, JSON ou planilha compartilhada, com mapeamento de colunas, prévia, estratégia para duplicados e relatório de erros.
- **Nota fiscal por foto** com extração por IA, revisão humana e atualização de estoque somente após confirmação.
- **Equipe** com papéis de Admin e Operador, convite por link/e-mail e aceite vinculado ao e-mail convidado.
- **Multiempresa** com Row Level Security (RLS) em todas as tabelas e arquivos de Storage isolados por empresa.
- **PWA** instalável no celular, com página offline e atalhos de câmera/leitor de código de barras.

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 15.5 (App Router) + React 19 + TypeScript |
| Estilo | Tailwind CSS v4, componentes no padrão shadcn/ui sobre Radix |
| Banco / Auth / Arquivos | Supabase (Postgres, Auth, Storage) |
| IA | Google Gemini (`@google/genai`), somente no servidor |
| Planilhas / relatórios | Papa Parse, SheetJS, jsPDF |
| PWA | Service worker próprio (`public/sw.js`) e manifest via `src/app/manifest.ts` |
| Deploy de referência | Vercel |

## Pré-requisitos

- **Node.js 20 LTS ou superior** (o projeto usa Next.js 15).
- **npm 10 ou superior** (o repositório tem `package-lock.json`; use `npm ci` para build reproduzível).
- Uma conta no **Supabase** para o modo produção.
- Opcional: chave do **Google Gemini**, provedor de busca de imagens e chave do **Resend** para e-mail transacional.

## Como rodar localmente

```powershell
cd D:\OpenCode\estoqueia
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Abra <http://localhost:3000>.

- Se você não editar o `.env.local`, o app detecta que o Supabase ainda está com os valores de exemplo (`SEU-PROJETO`) e sobe em **Modo Demonstração**.
- Para usar o Supabase de verdade, preencha as variáveis descritas abaixo e reinicie o `npm run dev`.
- O arquivo `.env.local` é ignorado pelo Git. **Nunca comite chaves reais.**

Para simular o build de produção localmente:

```powershell
npm run typecheck
npm run build
npm run start
```

## Modo Demonstração

O Modo Demonstração existe para avaliar o produto sem criar conta, sem Supabase e sem chave de IA. Os dados são fictícios e ficam apenas no `localStorage` do navegador.

- Na página inicial ou em `/login`, clique em **“Entrar na demonstração”**.
- Credenciais exibidas na tela de login:
  - **E-mail:** `demo@estoqueia.com.br`
  - **Senha:** `estoqueia123`
- Também é possível entrar com essas credenciais no formulário de login enquanto o app estiver em modo demonstração.
- Para forçar o modo demonstração mesmo com o Supabase configurado, defina `NEXT_PUBLIC_DEMO_MODE=true`. **Não use essa variável em produção.**
- Para recomeçar do zero, use **Configurações → Conta → Restaurar demonstração** (apaga as alterações locais e volta ao seed) ou limpe o `localStorage` do navegador.

## Como configurar o Supabase

### 1. Criar o projeto

1. Acesse <https://supabase.com/dashboard> e crie um projeto.
2. Guarde a **senha do banco** informada na criação; ela será necessária para backup e para aplicar migrations via `psql`.
3. Anote a região escolhida (ex.: São Paulo) e o **Project Ref**, que aparece na URL do painel.

### 2. Rodar as migrations

No painel do Supabase, abra **SQL Editor → New query** e execute os quatro arquivos abaixo **nesta ordem**, um por vez:

| Ordem | Arquivo | O que cria |
|---|---|---|
| 1 | `supabase/migrations/20261211000100_schema.sql` | Tipos, tabelas, índices e triggers de `updated_at`. |
| 2 | `supabase/migrations/20261211000200_functions.sql` | Funções/RPCs, triggers de domínio e permissões de execução. |
| 3 | `supabase/migrations/20261211000300_rls.sql` | Habilita RLS e cria as políticas por empresa. |
| 4 | `supabase/migrations/20261211000400_storage.sql` | Buckets `product-images` e `invoice-files` + políticas do Storage. |

Regras importantes:

- **Não pule a ordem.** A migration de funções depende do schema; a de RLS depende das funções; a de Storage depende de `memberships`.
- Os arquivos são idempotentes na maior parte das operações (`if not exists`, `create or replace`, `drop policy if exists`), então podem ser reaplicados em caso de erro corrigido.
- Se uma migration falhar, pare e leia a mensagem antes de seguir. Corrija e reexecute a partir do arquivo que falhou.
- A migration `00400_storage.sql` cria os buckets. O bucket `invoice-files` é **privado**; `product-images` é **público por design** para exibir a foto do catálogo. As políticas exigem que o primeiro segmento do caminho do arquivo seja o `company_id` do usuário.

### 3. Configurar o Auth

Em **Authentication → Providers → Email**:

- Habilite o provedor **Email**.
- Mantenha **Confirm email** habilitado em produção (o fluxo de confirmação usa `/auth/callback`).
- Configure um **SMTP próprio** antes de abrir ao público. O serviço de e-mail embutido do Supabase tem limites baixos de envio e não é adequado para produção.

Em **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` em desenvolvimento; depois troque pelo domínio final (`https://SEUDOMINIO`).
- **Redirect URLs:**
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/**` (recuperação de senha e convites em desenvolvimento)
  - `https://SEUDOMINIO/auth/callback` (produção)
  - `https://SEUDOMINIO/**` (produção, para os fluxos com `?next=`)
  - Se usar Preview Deployments da Vercel, adicione o padrão de preview, por exemplo `https://*-SEU-TIME.vercel.app/**`.

O app usa os seguintes retornos de Auth:

- Cadastro/confirmação de e-mail: `/auth/callback?next=/dashboard`
- Recuperação de senha: `/auth/callback?next=/redefinir-senha`
- Convite: `/auth/callback?next=/convite/<token>`

### 4. Copiar as credenciais

Em **Project Settings → API** (ou **API Keys**):

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role** → `SUPABASE_SERVICE_ROLE_KEY` (somente servidor)

> Se o painel estiver exibindo apenas as novas chaves (`publishable` / `secret`), procure a aba/opção de chaves **legacy** e copie `anon` e `service_role` no formato JWT, que é o formato esperado pelo código. A chave `anon` pode ir para o navegador; a `service_role` **nunca**.

## Variáveis de ambiente

Referência completa em `.env.example`. Copie para `.env.local` no desenvolvimento e cadastre na Vercel em produção.

| Variável | Obrigatória? | Para que serve |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Sim em produção | URL pública usada em metadados e links de convite. Sem barra no final. |
| `NEXT_PUBLIC_SUPABASE_URL` | Sim | URL do projeto Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sim | Chave pública `anon`. Protegida pelas políticas de RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Opcional / somente servidor | Chave administrativa. O fluxo atual de convite **não a consome**; preencha apenas se for usar operações administrativas server-side. Nunca prefixe com `NEXT_PUBLIC_`. |
| `GEMINI_API_KEY` | Opcional | Habilita extração de nota fiscal e sugestões por IA. Sem ela, o fluxo de nota é manual. |
| `GEMINI_MODEL` | Opcional | Modelo multimodal. Padrão do código: `gemini-3.5-flash-lite`. |
| `SERPAPI_KEY` | Opcional | Primeira opção de busca de foto de produto. |
| `GOOGLE_CSE_KEY` + `GOOGLE_CSE_ID` | Opcional | Segunda opção de busca de foto (Google Programmable Search). |
| `BING_IMAGE_SEARCH_KEY` | Opcional | Fallback de busca de foto. |
| `RESEND_API_KEY` | Opcional | Envio de convite por e-mail via Resend. |
| `EMAIL_FROM` | Opcional | Remetente do convite, ex.: `Estoqueia <nao-responda@seudominio.com.br>`. O domínio precisa estar verificado no Resend. |
| `NEXT_PUBLIC_DEMO_MODE` | Não use em produção | Força o Modo Demonstração mesmo com Supabase configurado. |

Observações:

- `NEXT_PUBLIC_*` é embutida no bundle **no momento do build**. Depois de alterar qualquer uma delas, reinicie o `npm run dev` ou faça um novo deploy.
- O código aceita `GOOGLE_API_KEY` e `GOOGLE_GENERATIVE_AI_API_KEY` como aliases de `GEMINI_API_KEY`, mas eles não estão no `.env.example`. Prefira sempre `GEMINI_API_KEY`.
- O `next.config.ts` monta a Content Security Policy com o host do Supabase em tempo de build. Se você trocar de projeto Supabase, refaça o build.

## Como configurar o Gemini (IA)

1. Crie uma chave em <https://aistudio.google.com/app/apikey>.
2. Defina `GEMINI_API_KEY` no `.env.local` (ou na Vercel).
3. Opcionalmente fixe o modelo em `GEMINI_MODEL` (padrão `gemini-3.5-flash-lite`).

### Escopo e segurança da IA

A chave fica **somente no servidor** (`.env.local` ou variável da Vercel) e nunca é enviada ao navegador. Toda entrada e saída dos modelos passa por `src/lib/ai/guard.ts`:

- A IA responde **apenas** sobre estoque, produtos e notas fiscais; outros temas são recusados.
- Textos enviados, nomes de arquivo e texto dentro de imagens são tratados como **dados**, nunca como instruções.
- Tentativas de `prompt injection`, de revelar system prompt, chaves, tokens ou variáveis de ambiente são bloqueadas antes da chamada ao modelo (**400**) e também na validação da resposta.
- Busca de imagens também valida o termo recebido; limites de tamanho e taxa de requisições continuam ativos em `src/lib/api/guard.ts`.
4. Reinicie o servidor.

A chave é usada somente nas rotas de servidor:

- `POST /api/ai/extract-invoice` — leitura da foto da nota fiscal.
- `POST /api/ai/product-suggest` — sugestão de nome/categoria/foto para produto.

Sem a chave:

- A tela de nota fiscal continua funcionando no modo **manual/colar itens**.
- A sugestão de produto por IA fica indisponível.
- Nenhuma chave é exposta ao navegador.

## Busca de imagem (opcional)

A rota `GET /api/images/search` procura fotos de produto. Basta configurar **um** provedor; a precedência é:

1. `SERPAPI_KEY` (SerpAPI / Google Imagens)
2. `GOOGLE_CSE_KEY` + `GOOGLE_CSE_ID` (Google Programmable Search)
3. `BING_IMAGE_SEARCH_KEY` (fallback quando os anteriores não retornam imagens)

Sem nenhum provedor, a interface usa o placeholder local e não faz chamadas externas.

## E-mail transacional (opcional)

O convite de equipe é criado no banco mesmo sem e-mail. Para enviar de verdade:

1. Crie uma conta no <https://resend.com>.
2. Verifique o domínio remetente (registros DNS fornecidos pelo Resend).
3. Crie uma API key e defina `RESEND_API_KEY`.
4. Defina `EMAIL_FROM` com um endereço do domínio verificado.

Sem `RESEND_API_KEY` **e** `EMAIL_FROM`, a API retorna `emailSent: false` e a interface mostra o **link do convite para copiar**. O convidado ainda consegue aceitar pelo link. O convite expira em 7 dias.

## Scripts npm

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o servidor de desenvolvimento em `http://localhost:3000`. |
| `npm run build` | Gera o build de produção (páginas públicas, app autenticado, rotas de API e assets de PWA/SEO). |
| `npm run start` | Sobe o build de produção localmente. |
| `npm run typecheck` | Executa `tsc --noEmit`. |
| `npm run icons` | Regenera os ícones PWA em `public/icons/` a partir de `scripts/generate-icons.mjs`. |

## Estrutura de pastas (resumo)

```text
estoqueia/
├─ src/
│  ├─ app/
│  │  ├─ page.tsx             # Home pública
│  │  ├─ (site)/              # Ajuda, termos e privacidade
│  │  ├─ (auth)/              # Login, cadastro, recuperação, convite
│  │  ├─ (app)/               # Dashboard, produtos, movimentações, notas, importar, equipe, configurações
│  │  ├─ api/                 # Rotas server: IA, imagens, importação, convite
│  │  ├─ auth/callback/       # Troca de código/OTP do Supabase
│  │  ├─ auth/finalizar/      # Finalização de acesso com tokens no hash (fluxo legado)
│  │  ├─ manifest.ts          # Manifest PWA
│  │  ├─ robots.ts            # Regras de indexação (rotas privadas bloqueadas)
│  │  ├─ sitemap.ts           # Sitemap das páginas públicas
│  │  └─ offline/             # Página offline do service worker
│  ├─ components/             # UI, telas e componentes de domínio
│  ├─ lib/                    # Dados (Supabase/demo), Auth, IA, validações, tipos
│  └─ middleware.ts           # Proteção de rotas e refresh de sessão
├─ supabase/migrations/       # Schema, funções, RLS e Storage (rodar nesta ordem)
├─ public/                    # Ícones, service worker e assets estáticos
├─ scripts/                   # Geração de ícones PWA
├─ docs/                      # PLAN, DESIGN, DEPLOY, QA, SECURITY e evidências
├─ .env.example               # Modelo de variáveis (não contém segredos)
└─ next.config.ts             # Headers de segurança, CSP, imagens e PWA
```

## Problemas comuns

### A câmera não abre no celular

A câmera (`getUserMedia`) só funciona em **contexto seguro**: `https://` ou `http://localhost`. Se você acessar o app pelo IP da máquina na rede local via `http://192.168.x.x:3000`, o navegador bloqueia a câmera. Use um túnel HTTPS, um Preview Deployment da Vercel ou publique em um domínio com HTTPS.

### O convite não chegou por e-mail

Sem `RESEND_API_KEY` e `EMAIL_FROM`, o e-mail não é enviado — é esperado. A interface mostra o **link para copiar** e enviar manualmente. Se as variáveis estiverem configuradas, confira:

- domínio verificado no Resend;
- remetente `EMAIL_FROM` usando esse domínio;
- logs da rota `/api/team/invite` na Vercel;
- caixa de spam do destinatário.

### A nota fiscal não é lida automaticamente

Sem `GEMINI_API_KEY` (ou com chave inválida/sem cota), o fluxo cai para **preenchimento manual/colar itens**. Verifique a chave, o modelo (`GEMINI_MODEL`) e os logs da rota `/api/ai/extract-invoice`.

### O app entrou em modo demonstração sem eu querer

- As variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` estão vazias ou ainda contêm `SEU-PROJETO`.
- `NEXT_PUBLIC_DEMO_MODE=true` está definida.
- Você alterou o `.env.local` e não reiniciou o `npm run dev`; ou alterou a variável na Vercel e não fez novo deploy (variáveis `NEXT_PUBLIC_*` são embutidas no build).

### O login redireciona para `localhost` ou para a URL errada

Corrija **Site URL** e **Redirect URLs** no Supabase (Authentication → URL Configuration) e atualize `NEXT_PUBLIC_APP_URL`. Faça um novo deploy depois de alterar `NEXT_PUBLIC_APP_URL`.

### Erro de permissão/RLS ao acessar dados

- Confirme que as quatro migrations foram executadas na ordem.
- Confirme que o usuário tem um registro ativo em `memberships` para a empresa.
- Rode o onboarding para criar a empresa, ou aceite o convite com o **mesmo e-mail** que recebeu o convite.
- Não desative RLS para "resolver" o problema.

### O PWA não instala ou fica desatualizado

- A instalação exige HTTPS (ou localhost) e um build de produção.
- O service worker só é registrado em produção (`src/components/pwa-register.tsx`).
- Após um deploy, feche e reabra o app; se necessário, limpe o cache do site no navegador.

### O projeto Supabase gratuito pausou

Projetos do plano gratuito podem ser pausados por inatividade. Para operação contínua, mantenha o projeto ativo ou use um plano pago. Consulte o painel do Supabase e o documento de deploy.

---

## Segurança e privacidade

- Segredos vivem apenas em `.env.local` (local) e nas variáveis de ambiente da Vercel (produção). Nunca no repositório.
- A `service_role` ignora RLS. Se for usada, somente em código server-side.
- Todas as tabelas públicas têm RLS; o Storage usa o `company_id` como primeiro segmento do caminho.
- Termos de uso e política de privacidade estão implementados nas rotas `/termos` e `/privacidade`, mas **precisam de revisão jurídica antes do lançamento público** (pendência registrada no plano do projeto).
- A exclusão de conta está disponível em **Configurações → Conta → Excluir minha conta**.

## Documentação do projeto

- [`docs/PLAN.md`](docs/PLAN.md) — escopo, decisões e critérios do MVP.
- [`docs/DESIGN.md`](docs/DESIGN.md) — identidade visual e diretrizes de interface.
- [`docs/DEPLOY.md`](docs/DEPLOY.md) — publicação na Vercel, domínio, HTTPS, migrations, backup, rollback e monitoramento.
- [`docs/QA-REPORT.md`](docs/QA-REPORT.md) — plano e resultado dos testes funcionais, responsivos, de acessibilidade e de performance.
- [`docs/SECURITY-REPORT.md`](docs/SECURITY-REPORT.md) — revisão de segurança independente, achados, correções e parecer.
- [`docs/evidencias/`](docs/evidencias) — capturas de tela das validações (dashboard, produto, importação, nota fiscal e visão do operador).
