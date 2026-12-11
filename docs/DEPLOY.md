# Estoqueia — Publicação em produção (Vercel + Supabase)

**Versão:** 1.0 · **Atualizado em:** 11/12/2026
**Escopo:** tirar o projeto do repositório e colocá-lo no ar com domínio próprio, HTTPS, banco migrado, backup e rollback documentados.

> **Status:** documento operacional pronto para execução. **Nenhum deploy foi executado** e nenhuma credencial real foi usada na elaboração deste guia.
>
> **Regra de ouro:** nada vai ao ar sem o "ok" registrado de **CEO**, **QA** e **Segurança**. Se faltar um parecer, o deploy para e o responsável reporta o bloqueio.

---

## 0. Portões de aprovação (bloqueantes)

Preencha com nome e data antes de iniciar o deploy de produção:

- [ ] **CEO** aprovou o go-live — nome/data: ______________________
- [ ] **QA** aprovou a versão que será publicada — nome/data: ______________________
- [ ] **Segurança** aprovou a configuração (RLS, segredos, headers, Auth) — nome/data: ______________________
- [ ] **Jurídico/negócio** revisou termos de uso e política de privacidade (pendência P-09 do `docs/PLAN.md`)

Sem os três primeiros itens, este documento **não autoriza** publicação em produção. Um Preview Deployment pode ser usado para validação, desde que não aponte para o banco de produção.

## 1. O que você precisa ter em mãos

O usuário/Responsável pelo deploy fornece as credenciais. Não invente, não gere e não comite nenhum destes valores.

| Item | Para que serve | Onde obter |
|---|---|---|
| Conta no GitHub | Repositório e integração com a Vercel | github.com |
| Conta/Time na Vercel | Hospedagem e deploy | vercel.com |
| Acesso ao registrador do domínio | DNS, nameservers e e-mail | Registrador (Registro.br, Cloudflare, GoDaddy etc.) |
| Domínio escolhido | URL pública | Ex.: `estoqueia.com.br` (exemplo; use o domínio real) |
| Projeto Supabase de produção | Postgres, Auth e Storage | supabase.com/dashboard |
| Senha do banco Supabase | `pg_dump`/`psql` e migrations via CLI | Definida na criação do projeto; pode ser redefinida em Database → Settings |
| `NEXT_PUBLIC_SUPABASE_URL` | Cliente e servidor | Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cliente (pública, protegida por RLS) | Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Somente servidor; opcional no fluxo atual | Project Settings → API |
| Chave do Google Gemini (opcional) | IA de nota fiscal e sugestão de produto | aistudio.google.com/app/apikey |
| Chave do Resend + domínio verificado (opcional) | Convite por e-mail | resend.com |
| Chave de busca de imagens (opcional) | Foto de produto | SerpAPI, Google CSE ou Bing |
| Acesso ao e-mail/DNS do domínio | SPF/DKIM do Resend, MX existentes | Registrador ou provedor de e-mail |

> **Segredos:** cadastre somente nas variáveis de ambiente da Vercel (Production/Preview) e no `.env.local` local. Nunca no Git, em prints, em issues ou em documentos compartilhados. Se uma chave vazar, rotacione imediatamente no provedor.

## 2. Antes de publicar: validação local

No diretório do projeto:

```powershell
cd D:\OpenCode\estoqueia
npm ci
npm run typecheck
npm run build
```

Critérios:

- [ ] `npm ci` termina sem erro.
- [ ] `npm run typecheck` termina sem erro.
- [ ] `npm run build` termina sem erro e lista todas as rotas esperadas.
- [ ] O build não usa `.env.local` com credenciais de produção. Para o build de validação, use valores de desenvolvimento/staging.
- [ ] Não há `console.log` de segredos, `debugger` ou flag de debug ligada.
- [ ] `NEXT_PUBLIC_DEMO_MODE` **não** está definida como `true`.
- [ ] O `.env.local` não aparece no `git status`.

O projeto ainda não tem repositório Git. O primeiro commit será o release candidate; a validação acima deve ser feita no mesmo commit que será publicado.

## 3. Repositório Git e GitHub

### 3.1 Inicializar o repositório

```powershell
cd D:\OpenCode\estoqueia
git init -b main

# Confira o que será commitado. .env.local, .next/ e node_modules/ devem estar fora.
git add .
git status --short

git commit -m "chore: release inicial do Estoqueia"
```

O `.gitignore` do projeto já cobre `node_modules/`, `.next/`, `.env`, `.env.local`, `.env*.local`, `.env.production`, `tsconfig.tsbuildinfo`, `next-env.d.ts`, logs e `.vercel`.

Boas práticas:

- Use um repositório **privado** enquanto o produto não tiver licença e revisão jurídica definidas.
- Confirme que nenhum arquivo `.env*` real entrou no commit:
  ```powershell
  git ls-files | Select-String -Pattern "\.env"
  ```
  O esperado é ver apenas `.env.example`.
- Se o Git ainda não tiver identidade configurada:
  ```powershell
  git config user.name "SEU NOME"
  git config user.email "seu-email@exemplo.com"
  ```

### 3.2 Publicar no GitHub

Com o GitHub CLI instalado e autenticado (`gh auth login`):

```powershell
gh repo create estoqueia --private --source=. --remote=origin --push
```

Sem o GitHub CLI:

1. Crie o repositório vazio no GitHub (sem README, sem `.gitignore`, sem licença).
2. No terminal:
   ```powershell
   git remote add origin https://github.com/SEU-USUARIO/estoqueia.git
   git push -u origin main
   ```

- [ ] O repositório está no GitHub e a branch `main` é a padrão.
- [ ] Nenhum segredo aparece no histórico (`git log -p` / busca por chaves no GitHub).
- [ ] O release candidate está identificado (commit SHA ou tag, ex.: `v1.0.0`).

## 4. Importar na Vercel

1. Acesse <https://vercel.com/new> e conecte sua conta do GitHub.
2. Selecione o repositório `estoqueia`.
3. Configure o projeto:

| Campo | Valor |
|---|---|
| **Project Name** | `estoqueia` (ou o nome comercial definitivo) |
| **Framework Preset** | **Next.js** (detecção automática) |
| **Root Directory** | `./` (raiz do repositório) |
| **Build Command** | `npm run build` |
| **Output Directory** | `.next` (padrão do Next.js; não altere) |
| **Install Command** | `npm ci` (build reproduzível com o `package-lock.json`) |
| **Node.js Version** | 20.x ou 22.x — use a mesma versão validada localmente |

4. Cadastre as variáveis de ambiente **antes** do primeiro deploy (seção 5). A Vercel permite adicionar depois, mas exige um novo deployment para aplicar.
5. Clique em **Deploy**.

Observações:

- As rotas de IA declaram `maxDuration` de 45 s (`product-suggest`) e 60 s (`extract-invoice`). Confirme o limite de duração do seu plano na Vercel; se o plano não permitir, ajuste o código antes do go-live.
- Se o banco estiver na região de São Paulo, avalie configurar a região das Functions para `gru1` em **Project Settings → Functions**. Isso reduz latência entre a Vercel e o Supabase; não altera a região do banco.
- Preview Deployments são criados automaticamente para branches/PRs. Eles podem gravar no banco configurado nas variáveis de **Preview** — leia o alerta da seção 5.2 antes de abrir previews para pessoas fora do time.

## 5. Variáveis de ambiente na Vercel

Cadastre em **Project → Settings → Environment Variables**, separando **Production**, **Preview** e **Development**. Marque as chaves sensíveis como **Sensitive** quando a opção estiver disponível.

### 5.1 Tabela de variáveis

| Variável | Obrigatória? | Produção | Preview | Onde obter / observação |
|---|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | **Sim** | `https://SEUDOMINIO` | URL fixa de staging/preview (não deixe `localhost`) | Metadados e links de convite. Sem barra no final. É embutida no build. |
| `NEXT_PUBLIC_SUPABASE_URL` | **Sim** | Projeto de produção | **Preferencialmente** projeto de staging | Project Settings → API → Project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Sim** | Projeto de produção | Staging | Project Settings → API → chave `anon` (legacy JWT). Pode ir ao browser; RLS protege. |
| `SUPABASE_SERVICE_ROLE_KEY` | Opcional | Só se necessário | Evite | Project Settings → API → `service_role`. **Somente servidor.** O fluxo atual de convite não a consome; mantenha vazia se não houver operação administrativa. |
| `GEMINI_API_KEY` | Opcional (recomendada) | Chave de produção | Chave separada ou a mesma, com cota monitorada | Google AI Studio. Sem ela, o fluxo de nota é manual. |
| `GEMINI_MODEL` | Opcional | `gemini-3.5-flash-lite` | `gemini-3.5-flash-lite` | Padrão do código. Fixe apenas se precisar de um modelo específico. |
| `SERPAPI_KEY` | Opcional | Se usar SerpAPI | Se usar SerpAPI | serpapi.com. Primeira opção de busca de imagem. |
| `GOOGLE_CSE_KEY` | Opcional | Se usar Google CSE | Se usar Google CSE | Programmable Search Engine. Exige também `GOOGLE_CSE_ID`. |
| `GOOGLE_CSE_ID` | Opcional | Se usar Google CSE | Se usar Google CSE | ID do mecanismo de busca. |
| `BING_IMAGE_SEARCH_KEY` | Opcional | Se usar Bing | Se usar Bing | Azure Bing Image Search. Fallback. |
| `RESEND_API_KEY` | Opcional | Sim, se quiser convite por e-mail | Opcional | resend.com → API Keys. |
| `EMAIL_FROM` | Opcional | Ex.: `Estoqueia <nao-responda@seudominio.com.br>` | Opcional | Precisa usar domínio verificado no Resend. |
| `NEXT_PUBLIC_DEMO_MODE` | **Não definir** | **Nunca** | Só para preview demonstrativo | `true` força o modo demo mesmo com Supabase configurado. Em produção, isso esconde o produto real. |

Variáveis usadas pelo código e não listadas no `.env.example` (apenas aliases):

- `GOOGLE_API_KEY` e `GOOGLE_GENERATIVE_AI_API_KEY` são aceitas como fallback de `GEMINI_API_KEY`. Prefira `GEMINI_API_KEY`.
- `NODE_ENV` é definida automaticamente pela Vercel. Não cadastre manualmente.

### 5.2 Alerta crítico: Preview x Produção

Se as variáveis de **Preview** apontarem para o **mesmo projeto Supabase de produção**, qualquer Preview Deployment (inclusive um PR aberto por engano) pode criar, alterar ou apagar dados reais. Para um produto em operação:

- **Recomendado:** crie um projeto Supabase separado para **staging**, rode as quatro migrations nele e configure as variáveis de Preview para esse projeto.
- Se não houver staging, use **Vercel Authentication** para proteger os Preview Deployments e limite quem consegue abrir previews.
- Nunca use `NEXT_PUBLIC_DEMO_MODE=true` em Production.

### 5.3 Escopo e redeploy

- Variáveis `NEXT_PUBLIC_*` são **embutidas no bundle durante o build**. Alterou? Faça um novo deployment (não basta salvar na Vercel).
- Variáveis server-side (`GEMINI_API_KEY`, `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) são lidas em runtime, mas a Vercel também exige um novo deployment para garantir que a função use o novo valor.
- Após cadastrar/alterar variáveis: **Deployments → Redeploy** do commit atual, ou um novo push.

- [ ] Todas as variáveis obrigatórias estão em **Production**.
- [ ] As variáveis de **Preview** não apontam para o banco de produção (ou os previews estão protegidos).
- [ ] `NEXT_PUBLIC_DEMO_MODE` está ausente em Production.
- [ ] Nenhuma chave `service_role` tem prefixo `NEXT_PUBLIC_`.
- [ ] O redeploy foi feito depois da última alteração de variável.

## 6. Domínio próprio e HTTPS

### 6.1 Adicionar o domínio na Vercel

1. **Project → Settings → Domains → Add**.
2. Adicione o domínio apex (`seudominio.com`) e o `www` (`www.seudominio.com`).
3. Escolha qual será o principal e configure o redirecionamento do outro em **Domains → Redirect**. O padrão mais comum é redirecionar `www` para o apex, mas qualquer escolha serve desde que seja consistente.
4. A Vercel exibirá os registros DNS exatos para o seu projeto. **Use os valores do painel**, não valores de tutoriais antigos.

### 6.2 Opção A — usar os nameservers da Vercel (recomendado)

No registrador, troque os nameservers pelos valores exibidos pela Vercel (normalmente `ns1.vercel-dns.com` e `ns2.vercel-dns.com`; confirme no painel).

Antes de trocar:

- [ ] Copie todos os registros MX, SPF, DKIM e TXT existentes (e-mail, verificações, outros serviços). A troca de nameservers move a gestão de DNS para a Vercel; registros não copiados podem sumir.
- [ ] Confirme que o e-mail continua funcionando depois da propagação.

Com os nameservers da Vercel, ela cria e gerencia os registros do site e o certificado. O certificado HTTPS é emitido e renovado automaticamente.

### 6.3 Opção B — manter o DNS no registrador/provedor atual

Crie os registros abaixo no painel do provedor. **Os valores de destino devem ser copiados da Vercel**, pois projetos novos podem receber um alvo de CNAME exclusivo.

| Tipo | Nome | Valor | Quando usar |
|---|---|---|---|
| `A` | `@` (apex) | IPv4 exibido pela Vercel | Sempre que o apex for usado. Projetos antigos usam `76.76.21.21`, mas **não copie esse valor** se o painel mostrar outro. |
| `CNAME` | `www` | Alvo exibido pela Vercel | Para o subdomínio `www`. Projetos antigos usam `cname.vercel-dns.com`; projetos novos podem usar um alvo exclusivo. |
| `AAAA` | `@` | IPv6 exibido, se houver | Só adicione se a Vercel indicar. Não crie AAAA conflitante. |
| `TXT` | `_vercel` | Valor exibido pela Vercel | Apenas se a Vercel pedir verificação de propriedade do domínio. |
| `CAA` | `@` | Permitir as CAs indicadas pela Vercel | Só se o domínio já tiver CAA restritivo e o certificado falhar. |

Regras:

- Não mantenha um `A`/`AAAA` antigo apontando para outra hospedagem no mesmo nome.
- Não use `CNAME` no apex; apex usa `A`/`AAAA`.
- Se usar Cloudflare, deixe o registro em **DNS only** (nuvem cinza) durante a emissão inicial; depois avalie o proxy conforme as instruções da Vercel.

### 6.4 Propagação

A propagação costuma levar minutos, mas pode chegar a 48 horas dependendo do TTL e do registrador. Verifique:

```powershell
Resolve-DnsName seudominio.com -Type A
Resolve-DnsName www.seudominio.com -Type CNAME
nslookup seudominio.com 8.8.8.8
```

- [ ] O domínio aparece como **Valid Configuration** em **Settings → Domains**.
- [ ] O `www` (ou o apex, conforme o redirecionamento escolhido) responde.
- [ ] Não há registros conflitantes.

### 6.5 HTTPS

A Vercel emite o certificado automaticamente após a validação do DNS e o renova sozinha. Não é necessário comprar/instalar certificado nem configurar renovação manual.

- [ ] O cadeado aparece no navegador em `https://seudominio.com`.
- [ ] `http://` redireciona para `https://`.
- [ ] O certificado está válido e emitido para o domínio correto.
- [ ] Os headers de segurança do app aparecem na resposta (HSTS, CSP, `X-Frame-Options`, `X-Content-Type-Options`):
  ```powershell
  curl.exe -I https://seudominio.com
  ```

O app já envia `Strict-Transport-Security` com `includeSubDomains; preload`. Tenha certeza de que todos os subdomínios relevantes suportam HTTPS antes de manter `preload`; remover depois é lento.

### 6.6 Atualizar a URL pública e redeployar

1. Na Vercel, altere `NEXT_PUBLIC_APP_URL` para `https://SEUDOMINIO` (sem barra no final).
2. Faça um novo deployment.
3. Confirme que os links de convite e os metadados usam o domínio novo.

> Sem esse redeploy, convites podem continuar apontando para `localhost` ou para a URL antiga, porque `NEXT_PUBLIC_APP_URL` é embutida no build.

### 6.7 E-mail no domínio (se houver)

Se o domínio já tem e-mail (Google Workspace, Microsoft 365 etc.):

- Não remova os registros **MX** ao migrar o DNS.
- Se usar Resend para convites, verifique o domínio no Resend e adicione os registros **SPF/DKIM** exatamente como o painel informar. Um `DMARC` pode ser adicionado depois, conforme a política de e-mail da empresa.
- Se usar SMTP próprio no Supabase Auth, configure host, porta, usuário, senha e remetente nas configurações de Auth. Não invente esses dados: eles vêm do provedor de e-mail.

## 7. Atualizar o Auth do Supabase para o domínio final

Em **Authentication → URL Configuration**:

- **Site URL:** `https://SEUDOMINIO`
- **Redirect URLs:**
  - `https://SEUDOMINIO/auth/callback`
  - `https://www.SEUDOMINIO/auth/callback` (se usar `www`)
  - `http://localhost:3000/auth/callback` (desenvolvimento)
  - `http://localhost:3000/**` (desenvolvimento)
  - `https://*-SEU-TIME.vercel.app/**` (apenas se precisar de Preview Deployments; restrinja ao time)
  - Evite `https://**` ou curingas amplos em produção.

Fluxos do app que dependem disso:

| Fluxo | `redirectTo` usado pelo código | URL final |
|---|---|---|
| Confirmação de cadastro | `/auth/callback?next=/dashboard` | `/auth/callback` |
| Recuperação de senha | `/auth/callback?next=/redefinir-senha` | `/auth/callback` |
| Convite | `/auth/callback?next=/convite/<token>` | `/auth/callback` |

Configurações adicionais:

- **Email provider:** habilitado.
- **Confirm email:** habilitado em produção.
- **SMTP próprio:** configurado antes de abrir ao público; o e-mail embutido do Supabase tem limites baixos.
- **Rate limits / proteção contra abuso:** revise as configurações de Auth e ative CAPTCHA se o cadastro público começar a receber abuso.
- **Proteção de senhas vazadas:** avalie habilitar (leaked password protection), se disponível no plano.
- **Templates de e-mail:** mantenha o link padrão (`{{ .ConfirmationURL }}`) ou garanta que qualquer template customizado chegue a `/auth/callback`.

Testes obrigatórios após configurar:

- [ ] Cadastro novo recebe e-mail de confirmação e cai no dashboard.
- [ ] Recuperação de senha envia e-mail e abre `/redefinir-senha`.
- [ ] Convite aceito com o **mesmo e-mail** convidado.
- [ ] Login/logout funcionam no domínio final.
- [ ] Nenhum redirecionamento para `localhost`.

## 8. Migrations em produção

### 8.1 Antes de rodar

- [ ] O projeto Supabase de produção está identificado (Project Ref correto).
- [ ] Você tem a senha do banco ou acesso ao SQL Editor.
- [ ] Se o banco **já tem dados**, faça um backup antes (seção 10).
- [ ] As quatro migrations estão no commit que será publicado.
- [ ] Ninguém mais está escrevendo no banco durante a aplicação inicial.

### 8.2 Método recomendado para o primeiro deploy: SQL Editor

No painel do Supabase, abra **SQL Editor → New query**. Execute **um arquivo por vez**, na ordem:

1. `supabase/migrations/20261211000100_schema.sql`
2. `supabase/migrations/20261211000200_functions.sql`
3. `supabase/migrations/20261211000300_rls.sql`
4. `supabase/migrations/20261211000400_storage.sql`

Após cada execução, confirme a mensagem de sucesso antes de abrir o próximo. Se houver erro:

1. Pare.
2. Leia a mensagem e identifique o arquivo/objeto.
3. Corrija a causa (não "conserte" desabilitando RLS).
4. Reexecute o mesmo arquivo, pois ele é idempotente na maior parte das operações.
5. Só siga para o próximo arquivo depois que o atual passar.

### 8.3 Alternativa: `psql`

Útil para ambientes reproduzíveis e para quem não quer copiar/colar. Use a connection string de **Session pooler** se sua rede não tiver IPv6 (Dashboard → Connect).

```powershell
$env:PGPASSWORD = "<SENHA_DO_BANCO>"
$env:DATABASE_URL = "postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-0-<REGIAO>.pooler.supabase.com:5432/postgres"

psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -1 -f .\supabase\migrations\20261211000100_schema.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -1 -f .\supabase\migrations\20261211000200_functions.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -1 -f .\supabase\migrations\20261211000300_rls.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -1 -f .\supabase\migrations\20261211000400_storage.sql
```

- `-1` executa o arquivo em uma única transação: se falhar, nada daquele arquivo é aplicado.
- `ON_ERROR_STOP=1` interrompe no primeiro erro.
- Não coloque a URL com senha em script versionado, histórico compartilhado ou print.

### 8.4 Alternativa: Supabase CLI

O repositório tem `supabase/migrations/`, mas ainda não tem `supabase/config.toml`. Se o time adotar a CLI:

```powershell
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

- A CLI pedirá a senha do banco.
- `db push` aplica as migrations pendentes na ordem dos nomes.
- Não rode `supabase db reset` contra produção: ele apaga e recria o banco.
- Se optar pela CLI, versione o `config.toml` e mantenha o fluxo de migrations como fonte da verdade.

### 8.5 Verificação pós-migration

Rode no SQL Editor:

```sql
-- RLS habilitado nas tabelas públicas
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Políticas criadas
select schemaname, tablename, policyname
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, policyname;

-- Buckets de Storage
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('product-images', 'invoice-files');

-- Funções/RPCs principais
select proname
from pg_proc
join pg_namespace n on n.oid = pg_proc.pronamespace
where n.nspname = 'public'
  and proname in (
    'create_company', 'apply_stock_movement', 'commit_invoice',
    'import_stock', 'get_invite', 'accept_invite', 'delete_my_account'
  )
order by proname;
```

Esperado:

- [ ] Todas as tabelas de `public` com `rowsecurity = true`.
- [ ] Políticas presentes em `public` e `storage`.
- [ ] Buckets `product-images` (público) e `invoice-files` (privado) criados.
- [ ] Funções/RPCs principais presentes.
- [ ] Nenhum erro no log do Postgres.

### 8.6 Como aplicar novas migrations no futuro

1. Crie o arquivo com timestamp posterior, por exemplo `supabase/migrations/20261212000000_add_campo_x.sql`.
2. Teste primeiro no projeto de **staging** (ou em um banco local).
3. Faça backup do banco de produção.
4. Aplique pelo SQL Editor ou `psql -1`.
5. Verifique o esquema, as políticas e o comportamento do app.
6. Registre a migration aplicada (data, responsável, resultado) no histórico do time.

Regras:

- **Nunca edite uma migration já aplicada** em produção; crie uma nova.
- Prefira mudanças aditivas e compatíveis com a versão anterior do app.
- Para remover coluna/tabela, faça em duas etapas (parar de usar → remover depois).
- Migrations não são revertidas automaticamente pela Vercel. Rollback de banco é um procedimento separado (seção 12).

## 9. Storage: buckets e políticas

A migration `20261211000400_storage.sql` cria dois buckets:

| Bucket | Público? | Limite | Tipos permitidos | Uso |
|---|---|---|---|---|
| `product-images` | **Sim** | 5 MB | `image/jpeg`, `image/png`, `image/webp` | Fotos de produto exibidas no catálogo. |
| `invoice-files` | **Não** | 10 MB | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` | Arquivos de nota fiscal, acesso restrito à empresa. |

> **Atenção:** a migration **não** cria dois buckets privados. `product-images` é público por design (a URL da foto é usada no catálogo); `invoice-files` é privado. Se a política de privacidade exigir fotos de produto privadas, isso é uma mudança de produto/arquitetura, não um ajuste de deploy.

Políticas criadas:

- `product-images`: leitura pública; escrita apenas para usuário autenticado com membership ativo na empresa cujo `company_id` é o primeiro segmento do caminho.
- `invoice-files`: leitura, inserção e exclusão apenas para usuário autenticado com membership ativo na empresa do caminho.

O caminho dos arquivos deve seguir `<company_id>/...`. Se o app enviar um caminho fora desse padrão, a política nega — e deve negar.

Verificação no painel:

1. **Storage → Buckets**: confirme os dois buckets e o badge de público apenas em `product-images`.
2. **Storage → Policies** (ou SQL Editor): confirme as políticas `estoqueia_product_images_read`, `estoqueia_product_images_write`, `estoqueia_invoice_files_read`, `estoqueia_invoice_files_write`, `estoqueia_invoice_files_delete`.
3. Teste funcional:
   - [ ] Upload de foto de produto funciona e a URL pública abre.
   - [ ] Upload de nota fiscal funciona para membro da empresa.
   - [ ] Um usuário de outra empresa **não** consegue ler/baixar o arquivo de nota fiscal.
   - [ ] Um visitante sem login **não** consegue baixar arquivo de `invoice-files`.
   - [ ] Arquivo acima do limite ou com MIME não permitido é rejeitado.
4. Se as políticas não existirem, reexecute `20261211000400_storage.sql` e confira se `memberships` está populada.

Backup de Storage é separado do backup do banco: o dump do Postgres contém apenas metadados, não os arquivos. Veja a seção 10.5.

## 10. Backup e restauração

### 10.1 O que precisa ser salvo

| Ativo | Conteúdo | Como |
|---|---|---|
| Banco Postgres | Schema `public`, dados, usuários do Auth, metadados do Storage | Backup automático do Supabase (planos pagos) ou `pg_dump`/CLI |
| Storage | Arquivos de `product-images` e `invoice-files` | Script/API do Storage (não entra no dump do banco) |
| Configuração | Variáveis de ambiente, Auth (Site URL/Redirects/SMTP), DNS, domínio, projeto Vercel | Gerenciador de senhas/documentação interna |
| Código | Repositório e tags de release | GitHub + tag `vX.Y.Z` |

Defina com o negócio o **RPO** (quanto de dados pode ser perdido) e o **RTO** (quanto tempo pode ficar fora). Este documento não estabelece SLA nem garante recuperação em um tempo específico; ele descreve o procedimento.

### 10.2 Backups automáticos do Supabase

- **Pro/Team/Enterprise:** o Supabase faz backup diário. A retenção é de 7 dias no Pro, 14 no Team e 30 no Enterprise. A restauração é feita em **Database → Backups** e **substitui o estado atual** do banco; o projeto fica indisponível durante o processo.
- **Point-in-Time Recovery (PITR):** add-on dos planos pagos, com granularidade de segundos/minutos. Se habilitado, substitui os backups diários.
- **Free:** **não inclui backup automático diário** na documentação atual do Supabase. Projetos Free também podem ser pausados por inatividade. Se você permanecer no Free, o backup agendado da seção 10.3 é **obrigatório** para produção.
- Backups do banco **não incluem os objetos do Storage**. Restaurar um backup antigo não traz de volta arquivos apagados depois dele.

Checklist de configuração:

- [ ] O plano do Supabase foi confirmado (Free ou pago) e a política de backup está registrada.
- [ ] Se pago, os backups diários aparecem em **Database → Backups**.
- [ ] Se Free, o backup agendado com `pg_dump` está configurado e monitorado.
- [ ] O time sabe que a restauração do Supabase causa downtime e sobrescreve dados.

### 10.3 Backup lógico agendado com `pg_dump`

Pré-requisitos:

- Cliente PostgreSQL instalado (o `pg_dump` deve ser da mesma versão ou mais novo que o Postgres do Supabase).
- Connection string do Supabase (Dashboard → Connect). Use **Session pooler** se a rede não tiver IPv6.
- Espaço em disco e destino off-site (S3, Backblaze, Google Drive etc.) com acesso restrito.

Exemplo (PowerShell):

```powershell
$env:PGPASSWORD = "<SENHA_DO_BANCO>"
$stamp = Get-Date -Format "yyyy-MM-dd-HHmm"
New-Item -ItemType Directory -Force -Path ".\backups" | Out-Null

pg_dump `
  --host "aws-0-<REGIAO>.pooler.supabase.com" `
  --port 5432 `
  --username "postgres.<PROJECT_REF>" `
  --dbname "postgres" `
  --format=custom `
  --no-owner `
  --no-privileges `
  --file ".\backups\estoqueia-$stamp.dump"
```

Validação:

```powershell
Get-Item ".\backups\estoqueia-*.dump" | Sort-Object LastWriteTime -Descending | Select-Object -First 3 Name, Length, LastWriteTime
pg_restore --list ".\backups\estoqueia-<DATA>.dump" | Select-Object -First 20
```

Um arquivo com tamanho zero ou `pg_restore --list` falhando indica backup inválido: investigue antes de considerar o backup concluído.

Agendamento no Windows (Task Scheduler):

1. Crie um arquivo `backup-estoqueia.ps1` **fora do repositório**, com permissão restrita.
2. Não hardcode a senha no script. Use o arquivo `%APPDATA%\postgresql\pgpass.conf` (formato `host:port:database:user:password`) ou um cofre de segredos.
3. Exemplo de script:

```powershell
$ErrorActionPreference = "Stop"
$dir = "D:\Backups\estoqueia"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd-HHmm"

pg_dump `
  --host "aws-0-<REGIAO>.pooler.supabase.com" `
  --port 5432 `
  --username "postgres.<PROJECT_REF>" `
  --dbname "postgres" `
  --format=custom `
  --no-owner `
  --no-privileges `
  --file "$dir\estoqueia-$stamp.dump"

# Retenção local sugerida: 30 dias. Ajuste conforme a política da empresa.
Get-ChildItem $dir -Filter "*.dump" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
  Remove-Item
```

4. Agende diariamente (ex.: 03:00) no Task Scheduler, com a conta que tem acesso ao destino.
5. Envie o arquivo para o destino off-site (criptografado) e monitore falhas.

Alternativa em Linux/VPS (cron):

```bash
0 3 * * * PGPASSWORD='<SENHA>' pg_dump \
  --host "aws-0-<REGIAO>.pooler.supabase.com" \
  --port 5432 \
  --username "postgres.<PROJECT_REF>" \
  --dbname "postgres" \
  --format=custom --no-owner --no-privileges \
  --file "/var/backups/estoqueia-$(date +\%F).dump"
```

Retenção sugerida (não é SLA): 7 diários + 4 semanais + 12 mensais, com pelo menos uma cópia fora do provedor. Teste a restauração antes de confiar na retenção.

Alternativa recomendada pelo Supabase para migração/restauração completa (roles + schema + data). Defina `SUPABASE_DB_URL` com a connection string antes de rodar:

```bash
npx supabase db dump --remote="$SUPABASE_DB_URL" -f roles.sql --role-only
npx supabase db dump --remote="$SUPABASE_DB_URL" -f schema.sql
npx supabase db dump --remote="$SUPABASE_DB_URL" -f data.sql --use-copy --data-only \
  -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

O fluxo de restore correspondente usa `psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command 'SET session_replication_role = replica' --file data.sql --dbname <DESTINO>`. A CLI do Supabase exige Docker Desktop para esse fluxo, conforme a documentação oficial.

### 10.4 Teste de restauração (obrigatório)

**Nunca teste restauração no banco de produção.** Crie um projeto Supabase descartável (ou um Postgres local) para o teste.

Exemplo com `pg_restore` em um projeto de teste:

```powershell
$env:PGPASSWORD = "<SENHA_DO_BANCO_DE_TESTE>"

pg_restore `
  --host "aws-0-<REGIAO>.pooler.supabase.com" `
  --port 5432 `
  --username "postgres.<PROJECT_REF_TESTE>" `
  --dbname "postgres" `
  --no-owner `
  --no-privileges `
  --clean `
  --if-exists `
  ".\backups\estoqueia-<DATA>.dump"
```

- `--clean --if-exists` apaga objetos existentes no destino. Use **somente** em banco descartável; nunca em um projeto Supabase que você pretende manter.
- Para restaurar um projeto Supabase inteiro (incluindo Auth/Storage), prefira o fluxo `supabase db dump` + `psql` da seção anterior ou a restauração pelo Dashboard do Supabase. O `pg_restore` simples é adequado para um Postgres comum/teste.

Depois de restaurar, valide:

- [ ] Contagens de `companies`, `memberships`, `products`, `stock_movements`, `invoices` e `invoice_items` batem com o esperado.
- [ ] Um usuário de teste consegue autenticar (quando o Auth também foi restaurado/configurado).
- [ ] As RLS continuam ativas e um usuário de uma empresa não vê dados de outra.
- [ ] O app apontando para o banco de teste abre o dashboard e lista produtos.
- [ ] Os arquivos do Storage foram restaurados separadamente e abrem no app.
- [ ] O certificado/HTTPS do ambiente de teste não é confundido com produção.

Registre cada teste:

| Data | Arquivo de backup | Tamanho | Destino do teste | Resultado | Responsável |
|---|---|---|---|---|---|
| | | | | | |

Frequência sugerida: antes de qualquer migration de risco e, no mínimo, a cada trimestre. O teste de restauração é o único jeito de saber que o backup presta.

### 10.5 Backup dos arquivos do Storage

Não há backup automático dos objetos. O dump do banco guarda apenas metadados. Use um script com a `service_role` **somente no seu computador/ambiente seguro**:

```js
// backup-storage.mjs — execute fora do repositório ou em pasta ignorada pelo Git.
// Requer: npm install @supabase/supabase-js
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");

const supabase = createClient(url, key, { auth: { persistSession: false } });
const buckets = ["product-images", "invoice-files"];
const outDir = process.argv[2] ?? "backup-storage";

async function listAll(bucket, prefix = "") {
  const items = [];
  let offset = 0;
  while (true) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(prefix, { limit: 100, offset });
    if (error) throw error;
    if (!data?.length) break;
    items.push(...data);
    if (data.length < 100) break;
    offset += data.length;
  }
  return items;
}

async function walk(bucket, prefix = "") {
  for (const item of await listAll(bucket, prefix)) {
    const path = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.metadata) {
      const { data, error } = await supabase.storage.from(bucket).download(path);
      if (error) throw error;
      const target = join(outDir, bucket, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, Buffer.from(await data.arrayBuffer()));
      console.log(`ok ${bucket}/${path}`);
    } else {
      await walk(bucket, path);
    }
  }
}

for (const bucket of buckets) {
  await walk(bucket);
}
```

Execução:

```powershell
$env:SUPABASE_URL = "https://<PROJETO>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<SERVICE_ROLE>"
node backup-storage.mjs "D:\Backups\estoqueia-storage-$(Get-Date -Format yyyy-MM-dd)"
```

- A `service_role` ignora RLS: use em máquina confiável, nunca no navegador e nunca no Git.
- Rode em horário de baixo movimento para reduzir o risco de listar durante uma escrita.
- Valide a quantidade e o tamanho total:
  ```powershell
  Get-ChildItem "D:\Backups\estoqueia-storage-*" -Recurse -File |
    Measure-Object -Property Length -Sum
  ```
- Guarde uma cópia off-site. Para restaurar, suba os arquivos no mesmo caminho (`<company_id>/...`) no bucket correspondente; o conteúdo e o MIME precisam ser preservados. Faça o teste em um projeto de teste primeiro.
- O script não faz versionamento nem deduplicação; cada execução gera uma cópia completa. Ajuste a retenção/custo conforme o volume.

### 10.6 Rotina de backup (resumo operacional)

- [ ] Backup do banco diário (automático em plano pago; `pg_dump` agendado no Free).
- [ ] Backup do Storage semanal (ou conforme volume).
- [ ] Cópia off-site criptografada.
- [ ] Verificação de tamanho/integridade diária ou semanal.
- [ ] Teste de restauração trimestral e antes de migrations de risco.
- [ ] Registro do teste e das credenciais necessárias no gerenciador de senhas.
- [ ] Acesso ao backup restrito a poucas pessoas.

## 11. Checklist de go-live

Marque cada item **no commit que será publicado**. Um item desmarcado é um bloqueio, não uma sugestão.

### Aprovações

- [ ] CEO aprovou.
- [ ] QA aprovou.
- [ ] Segurança aprovou.
- [ ] Termos/privacidade revisados juridicamente.

### Código e build

- [ ] `npm ci` limpo.
- [ ] `npm run typecheck` limpo.
- [ ] `npm run build` limpo, com todas as rotas esperadas geradas.
- [ ] Repositório Git no GitHub, branch `main` protegida.
- [ ] Nenhum segredo no histórico do Git.
- [ ] `NEXT_PUBLIC_DEMO_MODE` ausente em Production.
- [ ] Debug/`console.log` sensível removido.
- [ ] Versão/tag do release registrada.

### Supabase

- [ ] Projeto de produção criado e região confirmada.
- [ ] Migration `00100_schema.sql` aplicada.
- [ ] Migration `00200_functions.sql` aplicada.
- [ ] Migration `00300_rls.sql` aplicada.
- [ ] Migration `00400_storage.sql` aplicada.
- [ ] RLS habilitado em todas as tabelas públicas.
- [ ] Políticas de `public` e `storage` verificadas.
- [ ] Buckets `product-images` e `invoice-files` existentes.
- [ ] Site URL e Redirect URLs apontam para o domínio final.
- [ ] SMTP próprio configurado (ou decisão registrada de usar o embutido com limitações).
- [ ] Confirm email habilitado.
- [ ] Templates de e-mail chegam a `/auth/callback`.
- [ ] Backup automático ou `pg_dump` agendado.
- [ ] Teste de restauração executado e registrado.
- [ ] Backup do Storage configurado.

### Vercel e domínio

- [ ] Projeto importado com framework Next.js.
- [ ] Build command `npm run build` e Node.js 20/22.
- [ ] Variáveis de Production cadastradas.
- [ ] Variáveis de Preview não apontam para o banco de produção (ou previews protegidos).
- [ ] Domínio apex e `www` adicionados.
- [ ] Registros DNS corretos e propagados.
- [ ] Redirecionamento apex/`www` definido.
- [ ] HTTPS válido e renovação automática.
- [ ] `NEXT_PUBLIC_APP_URL` atualizada e redeploy feito.
- [ ] Headers de segurança presentes (`curl -I`).
- [ ] Preview Deployments protegidos (Vercel Authentication) se necessário.

### Funcional (teste no domínio final e no celular)

- [ ] Home pública abre.
- [ ] Modo Demonstração abre e funciona no celular.
- [ ] Cadastro novo + confirmação de e-mail.
- [ ] Login/logout.
- [ ] Recuperação de senha.
- [ ] Onboarding cria empresa, depósito e categoria.
- [ ] CRUD de produto com foto.
- [ ] Leitura de código de barras pela câmera (HTTPS).
- [ ] Movimentação de entrada/saída/ajuste e saldo atualizado.
- [ ] Importação CSV/XLSX com prévia e relatório de erros.
- [ ] Nota fiscal por foto com IA + revisão + confirmação.
- [ ] Fluxo manual de nota sem IA.
- [ ] Convite de equipe; link copiável quando não há e-mail.
- [ ] Aceite de convite com o mesmo e-mail.
- [ ] Papéis Admin x Operador respeitados.
- [ ] Configurações, exportação e exclusão de conta (com conta descartável).
- [ ] PWA instalável no celular.
- [ ] Página offline.
- [ ] Layout mobile-first sem overflow.

### Segurança

- [ ] Teste cross-tenant: usuário da empresa A não lê/edita dados da empresa B.
- [ ] Teste cross-tenant no Storage (nota fiscal).
- [ ] `service_role` não aparece no bundle do cliente.
- [ ] Nenhuma chave em `NEXT_PUBLIC_*` que deveria ser secreta.
- [ ] Cookies de Auth com `Secure` em produção.
- [ ] Rate limit das rotas de API ativo.
- [ ] CSP/headers sem erro no console do navegador.
- [ ] MFA habilitado nas contas GitHub/Vercel/Supabase dos administradores.
- [ ] Política de rotação de chaves definida.

### Operação

- [ ] Logs da Vercel acessíveis.
- [ ] Logs do Supabase acessíveis.
- [ ] Alertas de uso/custo configurados.
- [ ] Monitor de uptime externo configurado (opcional, recomendado).
- [ ] Rollback testado.
- [ ] Runbook e contatos de plantão definidos.
- [ ] Backup/restauração documentados e testados.

## 12. Rollback

Rollback de **código** e rollback de **dados** são procedimentos diferentes. Não trate um como o outro.

### 12.1 Rollback de deploy na Vercel (código)

Opção A — Dashboard:

1. **Project → Deployments**.
2. Localize o último deployment de produção que estava saudável.
3. No menu do deployment, escolha **Promote to Production** / **Instant Rollback**.
4. Confirme e valide a URL de produção.

Opção B — CLI:

```powershell
npx vercel rollback
# ou, se precisar indicar o deployment:
npx vercel rollback <URL_DO_DEPLOYMENT>
```

Pontos de atenção:

- O rollback da Vercel troca o código, mas **não** reverte variáveis de ambiente, DNS, banco ou Storage.
- Se a falha foi causada por uma variável de ambiente, corrija a variável e faça um **novo deployment**.
- Prefira rollback imediato para restaurar o serviço e depois investigar com calma.

### 12.2 Rollback via Git

Se o problema está no código e você quer que o próximo deploy também seja corrigido:

```powershell
git revert <SHA_DO_COMMIT_COM_PROBLEMA>
git push origin main
```

- Use `git revert` (cria um commit novo) em vez de `git reset --hard` + force-push na `main`, especialmente se outras pessoas usam o repositório.
- O push dispara um novo deployment na Vercel. Acompanhe o build.

### 12.3 Rollback de banco/migrations

Migrations **não são revertidas automaticamente** quando você faz rollback do código. Se uma migration quebrou algo:

1. Pare o tráfego/escritas se houver risco de corrupção.
2. Avalie se o código anterior ainda é compatível com o schema novo.
3. Prefira uma **migration corretiva** (forward fix) testada em staging.
4. Se for necessário restaurar backup:
   - isso **substitui** o estado atual do banco e pode perder dados desde o backup;
   - causa downtime;
   - exige aprovação de CEO/Segurança e comunicação aos usuários;
   - restaure primeiro em um projeto de teste para validar.
5. Registre o incidente e o que foi aprendido.

Nunca rode `drop table`, `drop schema` ou `supabase db reset` em produção como forma de "rollback" sem backup verificado e aprovação.

### 12.4 Rollback de DNS/domínio

- Antes da virada, reduza o TTL dos registros para um valor baixo (ex.: 300 s) para facilitar reverter.
- Se o domínio novo apresentar problema, reverta os registros para o destino anterior e aguarde a propagação.
- O certificado HTTPS será reemitido conforme o destino.
- Não altere MX/SPF/DKIM junto com o cutover do site; separe as mudanças para isolar falhas de e-mail.

### 12.5 Teste de rollback antes do go-live

- [ ] Faça um deploy de produção controlado (pode ser o release candidate).
- [ ] Promova um deployment anterior e confirme que o site volta.
- [ ] Faça o deploy correto novamente.
- [ ] Registre o tempo e o procedimento executado.

## 13. Monitoramento

### 13.1 Vercel

- **Deployments:** status do build, logs de build, origem do commit.
- **Logs → Runtime Logs:** erros de Functions e rotas API. Filtre por status `5xx`, rota (`/api/ai/extract-invoice`, `/api/team/invite`) e deployment.
- **Usage:** invocações, transferência, CPU, image transformations.
- **Observability/Alertas:** dependem do plano. No Hobby, a retenção de Runtime Logs é de 1 hora e há limites de uso; para operação comercial, avalie um plano com retenção maior e alertas.

O que observar:

- Aumento de `5xx` após deploy.
- `504`/timeouts nas rotas de IA (limites de 45–60 s).
- `429` (rate limit por usuário/IP).
- Picos de `401`/`403` após mudança de Auth/RLS.
- Erros de build ou deploy interrompido.

### 13.2 Supabase

- **Logs Explorer:** filtre por `postgres`, `api`, `auth`, `storage`; procure erros, lentidão e picos.
- **Database → Backups:** confirme que os backups existem (planos pagos).
- **Reports/Usage:** conexões, CPU, memória, egress, storage.
- **Auth:** falhas de login, e-mails rejeitados, rate limits.
- **Storage:** erros `403`, uploads rejeitados por tamanho/MIME.

Alertas:

- Configure alertas de uso/custo na organização do Supabase quando disponíveis.
- Se estiver no Free, monitore o risco de pausa por inatividade e os limites de egress/storage.
- Registre quem recebe os alertas.

### 13.3 Monitor de uptime (recomendado)

Configure um monitor externo (ex.: Better Stack, UptimeRobot) para:

- `https://SEUDOMINIO/` — home pública.
- `https://SEUDOMINIO/login` — página de login.
- Opcional: uma rota autenticada não é adequada para monitor simples; monitore health check público se existir.

Alertas devem chegar a um canal com responsável definido. Não invente SLA de resposta; combine internamente.

### 13.4 Rotina semanal

- [ ] Revisar erros `5xx` e `429` da semana.
- [ ] Revisar uso de Supabase (banco, storage, egress) e Vercel.
- [ ] Confirmar que o backup rodou e que o último teste de restauração está válido.
- [ ] Revisar acessos/credenciais e remover o que não é mais necessário.

## 14. Riscos e observações conhecidas

1. **Preview apontando para produção:** é o risco operacional mais alto. Um Preview Deployment pode gravar no banco real. Use um projeto Supabase de staging ou proteja os previews.
2. **Supabase Free:** não tem backup automático diário e pode pausar por inatividade. Para produção contínua, avalie plano pago ou aceite e monitore o risco.
3. **Vercel Hobby:** retenção de logs curta (1 hora) e limites de uso; para operação comercial, avalie o plano adequado e confirme os termos com a Vercel. Este documento não define preço nem contrato.
4. **`NEXT_PUBLIC_*` é embutida no build:** trocar URL do Supabase, `APP_URL` ou modo demo exige novo deployment.
5. **CSP dependente do Supabase:** o `next.config.ts` monta `connect-src` com o host do Supabase em tempo de build. Trocar o projeto sem rebuild pode bloquear chamadas no navegador.
6. **Service worker/cache:** após deploy, usuários podem ver versão antiga até o service worker atualizar. Oriente fechar/abrir ou limpar o cache em caso de comportamento estranho.
7. **Câmera:** só funciona em HTTPS (ou localhost). Teste no celular pelo domínio final, não por IP HTTP.
8. **IA:** depende de cota/modelo do Gemini. Sem chave, o fluxo manual cobre a operação. Erros de cota devem aparecer de forma amigável na interface.
9. **E-mail:** o envio de convite depende de Resend + domínio verificado; o fallback de link copiável deve ser testado.
10. **Jurídico:** termos e privacidade precisam de revisão antes do lançamento público (P-09). Não publique com essa pendência aberta.
11. **Sem repositório Git até este momento:** o primeiro commit precisa ser revisado para garantir que nenhum segredo entrou.
12. **Sem error tracking/analytics dedicado:** o MVP usa logs da Vercel/Supabase. Se o produto crescer, avalie Sentry/OpenTelemetry e alertas mais robustos.
13. **Rate limit em memória:** o `guardApi` usa um `Map` por instância de função. Em serverless, isso não é um limite distribuído; para proteção contra abuso coordenado, use o WAF/rate limiting da Vercel ou um serviço externo.

## 15. Comandos úteis

```powershell
# Qualidade
npm ci
npm run typecheck
npm run build
npm run start

# Git
git status
git log --oneline -10
git revert <SHA>
git push origin main

# Vercel
npx vercel whoami
npx vercel --prod
npx vercel rollback
npx vercel logs <DEPLOYMENT_URL>

# DNS/HTTPS
Resolve-DnsName seudominio.com -Type A
Resolve-DnsName www.seudominio.com -Type CNAME
curl.exe -I https://seudominio.com

# Postgres
psql --version
pg_dump --version
pg_restore --list .\backups\estoqueia-<DATA>.dump
```

---

**Última palavra:** este documento descreve o caminho, mas **não substitui os pareceres**. Se CEO, QA ou Segurança não aprovarem, o deploy fica parado e o bloqueio é reportado ao responsável.
