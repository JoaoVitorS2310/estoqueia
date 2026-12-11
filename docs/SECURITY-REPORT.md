# Relatório de Segurança — Estoqueia

**Projeto:** `D:\OpenCode\estoqueia` — Next.js 15 (App Router) + Supabase + Google Gemini
**Data da revisão:** 11/12/2026
**Autor:** Especialista em Segurança (revisão independente)
**Escopo:** migrations SQL/RLS/Storage, rotas de API, middleware e sessão, cabeçalhos HTTP, XSS, uploads, segredos e LGPD, dependências.
**Método:** revisão estática linha a linha do código do repositório + `npm audit --omit=dev` + inspeção dos defaults de `@supabase/ssr` instalados. **Não** houve acesso a um projeto Supabase real, nem teste dinâmico/penetração. Nenhum arquivo de aplicação ou migration foi alterado — este documento é o único artefato produzido.

> **Atualização 11/12/2026 — revisão pós-correção:** 15 pontos foram corrigidos/avaliados pelo time em duas rodadas. O status de cada achado, as checagens de regressão e o **novo parecer** estão na [§7](#7-revisão-pós-correção-11122026). Resumo: 7 corrigidos, 3 mitigados, 1 aceito e 13 abertos (0 críticos, 0 altos).

---

## 1. Resumo executivo

**Parecer: FAVORÁVEL COM RESSALVAS.**

Não foi encontrado nenhum achado **crítico** nem **alto**. A base de segurança é sólida para um SaaS multi-tenant: RLS habilitada nas 14 tabelas e no Storage, todas as funções `security definer` com `set search_path = public`, checagem de vínculo (`is_company_member`/`is_company_admin`) nas RPCs sensíveis, bucket de notas fiscais privado com URL assinada, service role key ausente do bundle cliente, validação Zod nas rotas de API e ausência de `dangerouslySetInnerHTML`.

As ressalvas concentram-se em **defesa em profundidade e integridade**, não em vazamento entre empresas:

| Severidade | Quantidade |
|---|---|
| Crítica | **0** |
| Alta | **0** |
| Média | **7** |
| Baixa | **16** |
| **Total** | **23** |

> Números da revisão inicial. Após a reavaliação de 11/12/2026 (duas rodadas): **24 achados** (7 médios + 17 baixos), sendo 7 corrigidos, 3 mitigados, 1 aceito e 13 abertos — ver §7.

### Os 5 pontos de maior atenção

1. **SEC-01 — Rate limit ineficaz e com crescimento de memória** (`src/lib/api/guard.ts:5,19-23,41,54`): contador em `Map` por processo, chaveado por `x-forwarded-for` (cabeçalho controlável fora de um proxy confiável) e sem expurgo de chaves. Em serverless cada instância tem seu próprio contador; o limite real pode ser muito maior que 30/h, permitindo abuso de custo nas rotas de Gemini.
2. **SEC-06 — `stock` pode ser alterado direto, sem trilha** (`supabase/migrations/20261211000300_rls.sql:122-126`): qualquer membro (inclusive operador) pode `UPDATE products SET stock=...` via PostgREST, contornando `apply_stock_movement` e a tabela `stock_movements`. É falha de integridade/auditoria, não de isolamento.
3. **SEC-02 — Corpo da requisição é carregado inteiro antes da validação de tamanho** (`src/app/api/ai/extract-invoice/route.ts:106-120`, `src/app/api/ai/product-suggest/route.ts:38-45`, `src/app/api/import/sheets/route.ts:84-87`): DoS de memória/custo em host sem limite de body (na Vercel há teto de ~4,5 MB, o que mitiga parcialmente).
4. **SEC-05 — HTML injection no e-mail de convite** (`src/app/api/team/invite/route.ts:40-51`): `companyName` e `inviterName` entram no HTML sem escape. Qualquer pessoa pode registrar uma empresa com nome malicioso e disparar e-mail de phishing a partir do remetente verificado do produto.
5. **SEC-03 — CSP permissiva** (`next.config.ts:29-32`): `script-src 'self' 'unsafe-inline'`, `img-src ... https:` e `connect-src https://*.supabase.co`. Não há XSS conhecido, mas a política neutraliza boa parte da defesa em profundidade e permite exfiltração ampla caso apareça uma injeção.

---

## 2. Tabela de achados

| ID | Severidade | Local (arquivo:linha) | Descrição | Status |
|---|---|---|---|---|
| SEC-01 | Média | `src/lib/api/guard.ts:5,7-18,36-40,58,71` | Rate limit em memória, por instância, com IP vindo de `x-forwarded-for` | Mitigado |
| SEC-02 | Média | `src/lib/api/guard.ts:29-34`; `.../extract-invoice:105`; `.../product-suggest:37`; `.../import/sheets:84-87` | Corpo/arquivo lido por inteiro antes de checar tamanho | Mitigado |
| SEC-03 | Média | `next.config.ts:31-35` | CSP com `unsafe-inline` em scripts e origens amplas em `img-src`/`connect-src` | Aberto |
| SEC-04 | Média | `src/lib/export.ts:6-13` | CSV/formula injection na exportação (nome de produto/fornecedor iniciando com `=`, `+`, `-`, `@`) | Corrigido |
| SEC-05 | Média | `src/app/api/team/invite/route.ts:28-35,49-51,75` | HTML injection no e-mail transacional de convite (corpo e assunto) | Corrigido |
| SEC-06 | Média | `supabase/migrations/20261211000300_rls.sql:133-157` | `products.stock` gravável direto por qualquer membro, sem movimento/auditoria | Corrigido |
| SEC-07 | Média | `package.json:45`; `src/lib/import.ts:184-197` | `xlsx@0.18.5` com advisories *high* (prototype pollution e ReDoS), sem correção no npm | Aceito |
| SEC-08 | Baixa | `supabase/migrations/20261211000200_functions.sql:792-817,949` | `get_invite` exposta a `anon` devolve e-mail do convidado, empresa e papel | Aberto |
| SEC-09 | Baixa | `supabase/migrations/20261211000400_storage.sql:31-44` | Bucket `product-images` público e SELECT sem restrição de role (enumeração anônima) | Corrigido |
| SEC-10 | Baixa | `src/middleware.ts:69` (vs. `:5-14`) | Matcher exclui `/produtos/*`; proteção dessas rotas fica só no client | Corrigido |
| SEC-11 | Baixa | `public/sw.js:2,40-46,63-65` | Service worker cacheia navegações autenticadas e a URL do convite; não limpa no logout | Corrigido |
| SEC-12 | Baixa | `src/components/settings/settings-view.tsx:334-340,659,733-830`; `...functions.sql:873-926` | Exclusão de conta só na área admin, sem limpeza de objetos no Storage | Mitigado |
| SEC-13 | Baixa | `src/components/auth/login-form.tsx:22-25`; `src/app/auth/callback/route.ts:39-43` | Sanitização de `next` aceita `/\` e não usa allowlist | Aberto |
| SEC-14 | Baixa | `src/lib/data/supabase-client.ts:32-59` | Mensagens cruas do Postgres repassadas ao usuário | Aberto |
| SEC-15 | Baixa | `src/lib/auth.ts:59-64`; `...functions.sql:164,203-206` | Consentimento LGPD gravado a partir de `user_metadata` controlado pelo cliente | Aberto |
| SEC-16 | Baixa | `...functions.sql:357,427`; `...rls.sql:253-260` | RPCs aceitam `warehouse_id`/`invoice_id` sem validar a empresa (warehouse coberto por trigger) | Aberto |
| SEC-17 | Baixa | `src/lib/supabase/admin.ts:1-19`; `.env.example:20-22` | Módulo com service role sem `server-only`; chave ociosa (não usada) | Aberto |
| SEC-18 | Baixa | `...storage.sql:5-29`; `src/lib/files.ts:12-29` | Upload valida MIME declarado, não o conteúdo real (magic bytes) | Aberto |
| SEC-19 | Baixa | `src/app/api/import/sheets/route.ts:16,30-31,63` | Proxy aceita `http://`, devolve URL do usuário em `/export` e segue redirects | Aberto |
| SEC-20 | Baixa | `src/lib/auth.ts:14,25` | Enumeração de e-mail no cadastro ("Este e-mail já tem conta") | Aberto |
| SEC-21 | Baixa | `...rls.sql:32-35`; `...functions.sql:35-51` | Qualquer membro lê e-mail/telefone de todos os colegas (minimização de dados) | Aberto |
| SEC-22 | Baixa | `...rls.sql:156-160,173-176` | Notas/itens editáveis por qualquer membro sem trilha de auditoria | Aberto |
| SEC-23 | Baixa | `src/lib/supabase/browser.ts:13-17` | Cookie de sessão `httpOnly=false`, `maxAge` de 400 dias (default do `@supabase/ssr`) | Aberto |
| SEC-24 | Baixa | `supabase/migrations/20261211000300_rls.sql:143-179` | **Residual do SEC-06 (corrigido):** INSERT aceitava `stock` arbitrário e operador soft-deletava via UPDATE | Corrigido |

> **Reteste (11/12/2026):** SEC-04, SEC-05, SEC-06, SEC-09, SEC-10, SEC-11 e SEC-24 foram reverificados no código atual e estão **Corrigidos**. SEC-01, SEC-02 e SEC-12 estão **Mitigados** com residual descrito na §7. `npm run typecheck` passou limpo nas duas rodadas. Itens não tocados permanecem **Abertos**.

---

## 3. Detalhamento

### 3.1 Banco de dados, RLS e RPCs

#### SEC-06 — `products.stock` alterável sem passar pela RPC (Média)

- **Evidência:** `20261211000300_rls.sql:122-126` cria `products_update_member` (`using`/`with check` = `is_company_member(company_id)`), sem restrição de coluna. O comentário de `:183` diz que `stock_movements` é escrita "somente via RPC security definer", mas `products.stock` não tem trava equivalente. A RPC `apply_stock_movement` (`20261211000200_functions.sql:351-369`) grava o movimento e só então atualiza o saldo.
- **Reprodução (conceitual):** com sessão de operador, `PATCH /rest/v1/products?id=eq.<id>` `{"stock": 9999}` é aceito pela política e não gera linha em `stock_movements`.
- **Impacto:** quebra da trilha de auditoria e do controle de inventário (saldo pode ser inflado ou zerado sem registro). Não cruza tenants.
- **Correção:** `revoke update(stock) on public.products from authenticated;` (grant explícito das demais colunas) **ou** trigger `before update` que rejeite `new.stock <> old.stock` quando uma flag de sessão não tiver sido setada pela RPC (`set_config('estoqueia.stock_rpc','1',true)`).
- **Status:** Aberto.

#### SEC-08 — `get_invite` exposta a `anon` (Baixa)

- **Evidência:** `...functions.sql:792-817` retorna `company_name`, `email`, `role`, `status`, `expired` para qualquer token; `:949` concede `execute` a `anon, authenticated`. O front chama a RPC antes do login (`src/components/auth/invite-accept.tsx:63`).
- **Impacto:** quem tiver o link (encaminhamento, histórico, scanner corporativo, logs de proxy) lê o **e-mail do convidado** e o nome da empresa sem autenticação. O token é UUID v4 (122 bits), portanto não é enumerável — o risco é de vazamento do link, não de força bruta. Exposição de dado pessoal sob LGPD.
- **Correção:** para `anon`, devolver apenas `company_name` + `role` + `status` (mascarar o e-mail, ex.: `ma***@dominio.com`) ou exigir sessão cujo `email` case com o convite; manter a versão completa somente para `authenticated` com e-mail correspondente.
- **Status:** Aberto.

#### SEC-16 — Parâmetros cruzados em RPCs (Baixa / defesa em profundidade)

- **Evidência:** `...functions.sql:427` (`v_warehouse := p_payload->>'warehouse_id'`) é usado em `:564` sem validar a empresa. O trigger `stock_movements_tenant_guard` (`...rls.sql:253-260`) bloqueia o caso, elevando exceção — **não é explorável hoje**, mas a proteção é indireta e o erro aborta a nota inteira. Em `apply_stock_movement`, `p_invoice_id` (`:357`) não é validado quanto à empresa (FK só exige existência).
- **Impacto:** falha de robustez; se o trigger for removido/alterado, abre escrita com referência cruzada.
- **Correção:** validar `warehouse_id` e `invoice_id` contra `company_id` dentro das RPCs, como já é feito com `product_id` e `category_id`.
- **Status:** Aberto.

#### SEC-22 — Notas e itens editáveis sem trilha (Baixa)

- **Evidência:** `...rls.sql:156-160` (`invoices_update_member` para qualquer membro) e `:173-176` (INSERT de itens por qualquer membro). Não há política de UPDATE para `invoice_items`, então o total pode divergir dos itens.
- **Impacto:** integridade contábil; um operador pode alterar fornecedor/valor de uma nota já lançada sem registro.
- **Correção:** restringir UPDATE de `invoices` a admin (ou a `created_by` + admin) e criar trilha (`updated_by`/tabela de auditoria); recalcular `total` no servidor.
- **Status:** Aberto.

### 3.2 Storage

#### SEC-09 — `product-images` público com SELECT irrestrito (Baixa)

- **Evidência:** `...storage.sql:5-16` cria o bucket com `public = true`; `:31-34` cria `estoqueia_product_images_read` com `using (bucket_id = 'product-images')` sem `to authenticated` — aplica-se ao role `public`.
- **Impacto:** qualquer anônimo com a anon key (pública por design) pode listar objetos do bucket e enumerar `company_id`/`product_id` de todos os tenants, além de confirmar a existência de produtos. As imagens em si já são públicas por decisão de produto.
- **Correção:** manter leitura pública por URL, mas trocar a política para `for select to authenticated using (bucket_id='product-images' and <mesma checagem de pasta>)`; se precisar de leitura anônima por URL, use o endpoint público de objeto (não depende de RLS) e remova a política de SELECT ampla.
- **Status:** Aberto.

#### SEC-18 — Validação de upload baseada no MIME declarado (Baixa)

- **Evidência:** `...storage.sql:5-29` usa `allowed_mime_types`; `src/lib/files.ts:12-29` valida `file.type` no cliente; não há verificação de assinatura de arquivo (magic bytes). O caminho de upload usa UUID (`src/lib/data/supabase-client.ts:650,810,834,855`), o que **elimina path traversal**.
- **Impacto:** conteúdo arbitrário pode ser rotulado como imagem e servido como `image/png`; com `nosniff` do lado do app e `Content-Type` fixo do Storage, a execução de script é improvável, mas o risco residual é hospedar conteúdo inesperado.
- **Correção:** validar magic bytes no servidor (ex.: rota própria de upload) antes de gravar; manter limites de 5 MB/10 MB do bucket.
- **Status:** Aberto.

### 3.3 Rotas de API e `guard.ts`

#### SEC-01 — Rate limit ineficaz e com memória crescente (Média)

- **Evidência:** `src/lib/api/guard.ts:5` (`new Map`), `:19-23` (`x-forwarded-for` cru), `:41`/`:54` (30/h por usuário, 20/h por IP no demo) e nenhuma remoção de chaves antigas. Em `src/app/api/images/search/route.ts:13,138` há outro `Map` de cache sem expiração de entradas. O comentário `:41` promete limite por usuário; em múltiplas instâncias cada uma conta separado.
- **Impacto:** abuso de custo/quota das rotas de Gemini e de busca de imagens por usuário autenticado (ou por IP, no demo); em execução longa, crescimento de memória proporcional ao número de IPs/consultas distintos. Não há vazamento de dados.
- **Correção:** limitador compartilhado (Redis/Upstash) com janela deslizante; usar o IP confiável da plataforma (ex.: `x-vercel-forwarded-for` com validação de proxy) e limitar também por `company_id`; expurgar entradas e usar TTL.
- **Status:** Aberto.

#### SEC-02 — Body sem limite antes da leitura (Média)

- **Evidência:** `src/app/api/ai/extract-invoice/route.ts:106` chama `request.formData()` e só em `:115` compara `file.size` com 4 MB. O mesmo padrão em `product-suggest/route.ts:38` vs `:45` e em `import/sheets/route.ts:84` (`response.text()`) vs `:85` (`MAX_CHARS`).
- **Impacto:** requisição grande é bufferizada em memória antes da checagem; pode derrubar a função/instância (DoS) e consumir banda. Na Vercel o teto de body (~4,5 MB) reduz o impacto; em self-host/proxy sem limite, o risco é real.
- **Correção:** checar `Content-Length` antes de ler; impor limite no proxy/host; para o proxy de planilhas, validar `Content-Length` da resposta e abortar o stream ao passar do limite.
- **Status:** Aberto.

#### SEC-05 — HTML injection no e-mail de convite (Média)

- **Evidência:** `src/app/api/team/invite/route.ts:40-51` interpola `input.inviterName`, `input.companyName` e `input.link` em HTML sem escape; `:178-184` monta os valores a partir de `companies.name` (definido por qualquer admin no cadastro) e `users.full_name` (editável pelo próprio usuário).
- **Impacto:** um atacante registra uma empresa com nome contendo HTML/links e convida um endereço de outra organização; o e-mail sai do domínio/remetente verificado do produto com conteúdo de phishing (marca, botão, link). Não é XSS no app (o e-mail não executa script em geral), mas é abuso de canal confiável.
- **Correção:** escapar `& < > " '` dos valores interpolados (ou montar o e-mail em texto puro/template com escape), validar `companyName`/`fullName` contra um allowlist de caracteres e nunca interpolar o link sem `encodeURI`.
- **Status:** Aberto.

#### SEC-19 — Proxy de planilhas segue redirects e aceita `http://` (Baixa)

- **Evidência:** `src/app/api/import/sheets/route.ts:16` aceita `http:`; `:30-31` devolve a URL do usuário quando o path contém `/export` (host ainda restrito a `docs.google.com`); `:63` usa `redirect: "follow"`.
- **Impacto:** downgrade para HTTP no caminho de exportação e possibilidade de seguir redirecionamento para host fora do allowlist caso o Google passe a redirecionar (hoje não ocorre). Não há SSRF para rede interna comprovável.
- **Correção:** aceitar apenas `https:`; revalidar `response.url` após o fetch; usar `redirect: "manual"` e validar o `Location` antes de seguir.
- **Status:** Aberto.

#### SEC-17 — Service role sem `server-only` e ociosa (Baixa)

- **Evidência:** `src/lib/supabase/admin.ts:1-19` lê `SUPABASE_SERVICE_ROLE_KEY` e cria client admin, mas o módulo **não é importado em lugar nenhum** (a rota de convite usa o client do usuário com RLS). `.env.example:20-22` orienta corretamente que a chave é server-only.
- **Impacto:** nenhum vazamento hoje (não está no bundle). O risco é futuro: um import acidental em componente client varreria a chave para o navegador, pois não há barreira `import "server-only"`.
- **Correção:** adicionar `import "server-only";` em `admin.ts`; se a chave não for usada, removê-la do ambiente (menor privilégio).
- **Status:** Aberto.

#### SEC-14 — Erros do banco repassados ao usuário (Baixa)

- **Evidência:** `src/lib/data/supabase-client.ts:32-59` mapeia alguns casos, mas o fallback é `throw new Error(message)` com a mensagem crua do Postgres/PostgREST (nomes de constraints, colunas, detalhes de política).
- **Impacto:** reconhecimento interno facilitado (nomes de índice/coluna) e mensagens potencialmente confusas; não expõe dados de outra empresa.
- **Correção:** mapear o restante para mensagens genéricas e registrar o detalhe apenas no servidor/observabilidade.
- **Status:** Aberto.

### 3.4 Middleware, sessão e cookies

#### SEC-10 — `/produtos/*` fora do middleware (Baixa)

- **Evidência:** `src/middleware.ts:69` exclui `produtos/` do matcher (necessário para `/produtos/*.svg` em `public/`), mas `PROTECTED` inclui `/produtos` (`:6`). Como `/produtos/novo`, `/produtos/[id]` e `/produtos/[id]/editar` começam com `produtos/`, não passam pelo middleware. A proteção efetiva é o gate client-side `AppGate` (`src/app/(app)/layout.tsx:33-42`) + RLS nas consultas.
- **Impacto:** um não autenticado recebe o shell da página (sem dados, pois as consultas são client-side e a RLS bloqueia). Hoje não há vazamento; o risco é uma futura página server-side nesse prefixo nascer desprotegida.
- **Correção:** restringir a exclusão a assets (`/produtos/.*\\.svg$`) ou mover os assets para `/public/assets`; manter o matcher cobrindo todas as rotas de app.
- **Status:** Aberto.

#### SEC-13 — Sanitização de `next` sem allowlist (Baixa)

- **Evidência:** `src/components/auth/login-form.tsx:22-25` e `src/app/auth/callback/route.ts:39-43` bloqueiam `//` e caminhos que não começam com `/`, mas aceitam `/\evil.com`. No callback o valor é concatenado a `${origin}` (permanece same-origin); no login o `router.replace` usa URL relativa, e o `pushState` rejeita origem cruzada — **não há open redirect explorável hoje**.
- **Impacto:** robustez; pequenas mudanças de implementação podem transformar em redirect aberto.
- **Correção:** usar allowlist de rotas internas (`/^\/(dashboard|produtos|notas|...)(\/|$)/`) ou `new URL(next, origin).origin === origin` com rejeição de `\`, `%5c` e `:`.
- **Status:** Aberto.

#### SEC-11 — Service worker cacheia páginas autenticadas (Baixa)

- **Evidência:** `public/sw.js:41-53` grava toda navegação same-origin em `PAGES_CACHE` e, em falha de rede, serve o cache sem checar sessão (`:50`); `:57-70` cacheia estáticos/imagens. Não há limpeza no logout (`src/lib/auth.ts:110-115` apenas encerra a sessão).
- **Impacto:** em dispositivo compartilhado, o shell de `/dashboard`, `/notas/...` e `/convite/<token>` (token na URL) permanece no CacheStorage após o logout. Como os dados são buscados no cliente e não há SSR com dados, o vazamento de conteúdo é limitado — mas o token do convite fica persistido.
- **Correção:** não cachear navegações autenticadas (NetworkOnly para rotas do app), limpar `caches.delete(...)` no logout e excluir `/convite/` e `/api/` do cache.
- **Status:** Aberto.

#### SEC-23 — Cookie de sessão legível por JS e de longa duração (Baixa)

- **Evidência:** `src/lib/supabase/browser.ts:13-17` define `sameSite: "lax"`/`secure` em produção; o `@supabase/ssr` aplica por padrão `httpOnly: false` e `maxAge: 400 dias` (`node_modules/@supabase/ssr/dist/main/utils/constants.js`).
- **Impacto:** qualquer XSS futura permite ler/exfiltrar o token de sessão; a janela de 400 dias amplia o impacto de um dispositivo comprometido. É o modelo padrão do Supabase SSR (o cliente precisa do token no JS), não um bug isolado.
- **Correção:** reduzir `JWT expiry` e habilitar rotação de refresh token no Supabase; considerar sessão httpOnly com BFF/server actions; manter CSP estrita (SEC-03) como mitigação principal.
- **Status:** Aberto.

### 3.5 Cabeçalhos HTTP e CSP

#### SEC-03 — CSP fraca para o padrão de segurança pretendido (Média)

- **Evidência:** `next.config.ts:26-41`:
  - `:29` `script-src 'self' 'unsafe-inline'` — sem nonce/hash, qualquer injeção de `<script>` inline executa.
  - `:31` `img-src 'self' data: blob: https:` — permite imagem de qualquer host (beacon/exfiltração por `<img>` e rastreamento de IP).
  - `:32` `connect-src 'self' https://<host> wss://<host> https://*.supabase.co` — o curinga permite conexão com **qualquer** projeto Supabase (exfiltração em caso de XSS).
- **O que está correto:** `default-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva e HSTS com `includeSubDomains; preload` (`:13-24`).
- **Impacto:** a CSP reduz pouco o impacto de um XSS; combinada com cookie `httpOnly=false` (SEC-23), um XSS levaria a sessão. Não há sink de XSS conhecido (ver §3.6), por isso **Média** e não Alta.
- **Correção:** gerar nonce por request no middleware e usar `script-src 'self' 'nonce-...' 'strict-dynamic'` (Next 15 suporta via header + `nonce`); trocar `img-src https:` pelo host do Supabase + `data:`/`blob:`; remover `https://*.supabase.co` quando o host específico estiver configurado; adicionar `Cross-Origin-Opener-Policy: same-origin` e `Cross-Origin-Resource-Policy: same-origin`; opcionalmente `Content-Security-Policy-Report-Only` para monitorar.
- **Status:** Aberto.

### 3.6 XSS e saída

Não foi encontrado `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` ou `srcdoc` em `src/` (busca dedicada). Todo conteúdo de nota fiscal/CSV é renderizado como texto (React escapa). `href` externos usam `rel="noreferrer"` (`invoice-detail-view.tsx:306,321`). Pontos de atenção pontuais:

- `invoice.fileUrl` em `<a href>` (`invoice-detail-view.tsx:302-321`): no modo Supabase vem de `createSignedUrl` (`https://...supabase.co/...`); no demo, de `data:image/...`. Não há caminho para `javascript:` — **correto**, mas vale validar esquema (`https:`/`data:image`) antes de renderizar.
- `product.imageUrl` aceita qualquer string (`src/lib/validations.ts:105`; URL manual em `image-search-dialog.tsx:190` só exige `startsWith("http")`). Renderizado apenas em `<img src>` (inerte para `javascript:`), mas permite imagem de host arbitrário (rastreamento/exfiltração passiva). Recomenda-se validar `https:` no schema.
- Conteúdo rico não existe no produto (sem editor HTML), o que reduz a superfície.

**Achado associado:** SEC-04 (CSV injection) é o único problema de "saída" com impacto prático.

#### SEC-04 — CSV/formula injection (Média)

- **Evidência:** `src/lib/export.ts:6-10` só escapa `; " \n \r`; não neutraliza valores iniciados por `= + - @ \t \r`. As exportações incluem nome de produto (`settings-view.tsx:208`), fornecedor e histórico (`movements-view.tsx:141`, `invoices-view.tsx:91`).
- **Impacto:** um operador cadastra produto/fornecedor com `=HYPERLINK("http://...","clique")` ou `=cmd|...`; quando o admin abre o CSV no Excel/LibreOffice, a fórmula é avaliada (phishing/execução de macro dependendo da configuração). Clássico CSV injection.
- **Correção:** prefixar `'` (ou tab) quando o valor começar com `= + - @ \t \r`, e documentar que a exportação é para reimportação, não para execução.
- **Status:** Aberto.

### 3.7 Uploads

- **Tamanho/tipo no servidor:** buckets impõem `file_size_limit` (5 MB imagens, 10 MB notas) e `allowed_mime_types` (`storage.sql:5-29`) — **bom**, é a barreira que realmente vale. No cliente, `files.ts:12-29` repete a validação (UX).
- **Path traversal:** caminhos montados com `companyId/uuid.ext` (`supabase-client.ts:650,810,834,855`) e `extFor` restrito a `[a-z0-9]{2,5}` (`:188-195`) — **correto**. As políticas de Storage usam `(storage.foldername(name))[1]` e exigem membership ativa na empresa (`storage.sql:36-56,58-95`), bloqueando escrita/leitura por prefixo de outra empresa.
- **Bucket de notas:** privado (`storage.sql:18-29`) com URL assinada de 1 h (`supabase-client.ts:356-362,860`) — **correto**.
- **Ressalvas:** SEC-09 (bucket de imagens público/listável) e SEC-18 (MIME declarado).

### 3.8 Segredos e LGPD

- **Segredos:** nenhum segredo versionado. `.gitignore:14-18` ignora `.env`, `.env.local`, `.env*.local`, `.env.production`; só existe `.env.example` com placeholders. `.env.example:20-22` documenta que a service role é server-only. `GEMINI_API_KEY` só é lida em `src/lib/ai/gemini.ts:3-7` (server). `NEXT_PUBLIC_*` contém apenas URL e anon key, que são públicas por design.
- **Logs:** não há `console.log/error/warn` em `src/` (busca dedicada), então não há gravação de PII em log de aplicação. Logs de plataforma (Vercel/Supabase) podem conter IP/URL — declarado na política.
- **Consentimento:** SEC-15 — `auth.ts:59-64` envia `consent_version` e `consent_accepted_at` no `user_metadata` (controlado pelo cliente, forjável) e `handle_new_user` (`functions.sql:164,203-206`) confia nisso para gravar `user_consents`. A UI exige o checkbox (`validations.ts:35-37`), mas a prova não é confiável. Correção: gravar o consentimento em rota server-side autenticada, com versão vinda do servidor.
- **Exclusão de conta:** SEC-12 — a RPC `delete_my_account` (`functions.sql:873-926`) promove outro admin, apaga `auth.users` (cascata) e registra `data_deletion_requests`. **Porém**: (a) a UI de exclusão está dentro do bloco admin-only de Configurações (`settings-view.tsx:334-352`), então um **operador não consegue excluir a própria conta** pela interface (a RPC existe, mas não é acessível); (b) **não remove objetos do Storage** (PDFs de nota e fotos), contrariando `docs/PLAN.md:233` (LGPD-05: "limpeza de storage"); (c) não exige reautenticação. Correção: mover "Conta" para uma página acessível a todos, apagar objetos por prefixo da empresa/usuário antes da exclusão e exigir senha/reauth.
- **Retenção:** a política (`/privacidade`) descreve retenção e direitos, mas não define prazos concretos por categoria (produtos, notas, imagens de IA). Recomenda-se fixar prazos e um job de expurgo; hoje não há expurgo automático.
- **Cookies:** apenas cookies essenciais de sessão (Supabase) — não há analytics/ads, então a ausência de banner é coerente. O `localStorage` do modo demo fica no navegador do usuário.

### 3.9 Dependências (`npm audit --omit=dev`)

Saída: **3 vulnerabilidades (2 high, 1 moderate, 0 critical)**.

| Pacote | Severidade | Advisory | Explorável neste contexto? | Correção |
|---|---|---|---|---|
| `xlsx@0.18.5` | High (CVSS 7.8 e 7.5) | Prototype Pollution (GHSA-4r6h-8v6p-xvw6) e ReDoS (GHSA-5pgg-2g8v-p4x9) | **Parcialmente.** O parse é 100% client-side (`src/lib/import.ts:184-197`), sobre arquivo que o próprio usuário escolhe no seu navegador; não há upload de XLSX para o servidor. Serve para poluir o próprio contexto/DoS da própria aba. | Não há correção no npm. Instalar SheetJS 0.20.3+ pelo CDN oficial (`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`) ou migrar para `exceljs`. |
| `postcss` (dentro de `next`) | High/Moderate | Leitura de `.map` via `sourceMappingURL` e XSS no stringify | **Não** em runtime: o PostCSS do Next roda no build, sobre CSS do próprio projeto; não há processamento de CSS de usuário. | Atualizar Next para ≥ 16.5.1 (major) quando o projeto migrar; não há ação urgente. |
| `next@15.5.29` | Moderate | Herda o `postcss` acima | **Não** (mesma justificativa). | Idem. |

Nenhuma dependência de runtime recebe CSS/planilha de terceiros no servidor, então nenhum advisory é explorável remotamente contra a aplicação hoje. Ainda assim, `xlsx` merece troca por ser um pacote sem manutenção no npm.

---

## 4. O que está correto (verificado)

1. **RLS habilitada em todas as tabelas**: `companies`, `users`, `memberships`, `invites`, `categories`, `warehouses`, `products`, `product_images`, `invoices`, `invoice_items`, `stock_movements`, `company_settings`, `user_consents`, `data_deletion_requests` (`rls.sql:4-17`), além de `storage.objects`.
2. **Todas as funções `security definer` têm `set search_path = public`** (`functions.sql:8-9,23-24,39-40,56-57,89-90,149-150,220-221,280-281,378-379,598-599,796-797,822-823,876-877`; `rls.sql:222-223`).
3. **Checagem de vínculo nas RPCs sensíveis**: `commit_invoice` (`:415`), `import_stock` (`:630`), `apply_stock_movement` (`:309`), `create_company` (`:93`), `accept_invite` (`:835-851` com match de e-mail), `delete_my_account` (`:886`).
4. **Privilégio mínimo nas RPCs**: `revoke all ... from public` + `grant execute` só para `authenticated` (`:929-948`); a única exceção anônima é `get_invite` (SEC-08).
5. **Guarda do último admin**: `guard_admin_membership` impede remover/rebaixar o último admin ativo (`:217-267`).
6. **Invites só por admin**: política `invites_admin_all` exige `is_company_admin` para INSERT/UPDATE/DELETE (`rls.sql:71-75`) — não há auto-convite para escalar papel.
7. **`memberships` INSERT/UPDATE/DELETE exigem admin** (`rls.sql:54-68`).
8. **`invoices` INSERT exige `created_by = auth.uid()`** (`rls.sql:151-154`).
9. **`stock_movements` sem política de INSERT/UPDATE/DELETE** — escrita só via RPC (`rls.sql:183-187`).
10. **Triggers de consistência de tenant** para `products.category_id`, `product_images.product_id`, `invoice_items.invoice_id` e `stock_movements.warehouse_id` (`rls.sql:219-280`).
11. **Storage de notas privado** com policy por pasta/empresa e URL assinada de 1 h (`storage.sql:18-95`; `supabase-client.ts:356-362`).
12. **Caminhos de upload sem traversal** (`uuid` + extensão normalizada).
13. **Service role key não está no bundle** (módulo não importado) e a rota de convite usa o client do usuário com RLS.
14. **Todas as rotas de API autenticam** via `guardApi` e **validam entrada com Zod** (`extract-invoice`, `product-suggest`, `team/invite`); `import/sheets` valida host/ID do Google Sheets; `images/search` restringe URL a `https:`.
15. **Erros de IA amigáveis** sem stack trace/chave (`extract-invoice:76-91`, `product-suggest:68-77`).
16. **Sem `dangerouslySetInnerHTML`/`eval`** e sem log de PII.
17. **Headers essenciais presentes**: HSTS, `frame-ancestors 'none'` + `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` com `camera=(self)`, `base-uri`, `form-action 'self'`, `object-src 'none'`.
18. **CSRF**: cookies `SameSite=Lax`, mutações por `fetch` JSON com bearer token para o Supabase e nenhuma server action — não há vetor CSRF prático nas rotas analisadas.
19. **Open redirect**: `next` é validado para caminho interno (com a ressalva SEC-13).
20. **Modo demo isolado**: dados em `localStorage` com chave versionada, sem chamadas externas e sem credenciais reais.

---

## 5. Configurações de produção a conferir (fora do código)

- [ ] **Confirm email** habilitado no Supabase Auth (sem isso, cadastro com e-mail de terceiros cria empresa).
- [ ] **JWT expiry** curto (ex.: 3600 s) e **refresh token rotation** habilitados.
- [ ] **Leaked password protection** habilitado no Supabase Auth.
- [ ] `NEXT_PUBLIC_APP_URL` com o domínio HTTPS real (link de convite/redirect).
- [ ] `NEXT_PUBLIC_DEMO_MODE` **ausente** em produção.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` removida do ambiente se não for usada (SEC-17).
- [ ] Rate limit de borda (Vercel/WAF/Upstash) para `/api/ai/*`, `/api/import/sheets`, `/api/team/invite` e login.
- [ ] Backup/PITR do Supabase ativos e testados; retenção de logs definida.
- [ ] Buckets conferidos no painel: `invoice-files` privado; `product-images` com limite 5 MB.
- [ ] Teste de RLS com dois tenants em staging (CA-04 de `docs/PLAN.md:307`), incluindo SELECT/INSERT/UPDATE/DELETE e `storage.objects`.
- [ ] Revisão jurídica da política/termos e do fluxo de exclusão (LGPD-07).

---

## 6. Checklist final de aprovação

> Esta tabela registra a fotografia da revisão inicial. O status atualizado de cada achado após as correções está na [§7](#7-revisão-pós-correção-11122026).

| Item | Situação |
|---|---|
| Existe achado crítico aberto? | **Não** |
| Existe achado alto aberto? | **Não** |
| Multi-tenant comprovadamente isolado por RLS (leitura estática)? | **Sim** (com ressalvas de integridade em SEC-06/SEC-22) |
| Segredos fora do repositório e do cliente? | **Sim** (SEC-17 é higiene) |
| Service role/Gemini key no bundle? | **Não** |
| Upload com limite e bucket privado para PII? | **Sim** para notas; imagens públicas por design (SEC-09) |
| Cabeçalhos de segurança mínimos? | **Sim**; CSP precisa endurecer (SEC-03) |
| XSS conhecido? | **Não**; há CSV injection (SEC-04) e HTML injection em e-mail (SEC-05) |
| LGPD: consentimento, exclusão, retenção | **Parcial** (SEC-12, SEC-15, SEC-23; prazos de retenção a definir) |
| Dependências sem advisory explorável em runtime? | **Sim**; trocar `xlsx` (SEC-07) |

**Conclusão:** o projeto está **aprovado com ressalvas**. As correções de 11/12/2026 fecharam o vetor de integridade do `stock` via UPDATE, o CSV/e-mail injection e as brechas de middleware/SW/Storage; o novo parecer e as pendências estão na §7.

---

## 7. Revisão pós-correção (11/12/2026)

**Escopo desta rodada:** somente os 10 pontos informados pelo time. Releitura do código atual, checagem de regressão nas mudanças de RLS/grant e `npm run typecheck` (limpo). Nenhum código foi alterado por esta revisão; as mudanças de SQL **não** foram executadas (sem Supabase acessível), então a validação de comportamento em banco é estática + itens de teste em staging.

### 7.1 Status por achado

| ID | Severidade | Status | Evidência da correção e residual |
|---|---|---|---|
| SEC-01 | Média | **Mitigado** | `guard.ts:7-14` adiciona `pruneBuckets` (chamado em `:18`), resolvendo o crescimento sem limite do `Map`. Permanecem: contador **por processo** (limite efetivo = 30/h × nº de instâncias serverless), chave por `x-forwarded-for` sem validar proxy (`:36-40`) e ausência de limite por `company_id`. Continua **Média**; falta limitador distribuído + IP confiável. |
| SEC-02 | Média | **Mitigado** | `guard.ts:29-34` cria `oversized`; aplicado **antes** de `request.formData()` em `extract-invoice:105` (4 MB + 64 KB de multipart) e `product-suggest:37` (3 MB + 64 KB); `import/sheets:84-87` compara o `content-length` da resposta antes de `response.text()` (`:89`). Residual: requisição/ resposta **sem** `Content-Length` (chunked) ainda é lida sem teto local — na Vercel o teto de ~4,5 MB cobre o caso. Mitigação suficiente para o host atual; impor limite no proxy para self-host. |
| SEC-03 | Média | **Aberto** | Segunda rodada adicionou `frame-src 'none'` e `manifest-src 'self'` (`next.config.ts:39-40`) — hardening real, mas o núcleo do achado persiste: `script-src 'self' 'unsafe-inline'` (`:31`), `img-src ... https:` (`:34`) e `connect-src ... https://*.supabase.co` (`:35`). `unsafe-eval` só em desenvolvimento (`:32`) é aceitável (Fast Refresh; produção não usa eval). |
| SEC-04 | Média | **Corrigido** | `export.ts:6-13`: `escapeCsv` prefixa `'` quando o valor é string e começa com `= + - @ \t \r` (`:9-10`), preservando `number` puro. Cobre os exports de produtos (`settings-view.tsx:208`), movimentações e notas. Sem regressão para valores numéricos/negativos. |
| SEC-05 | Média | **Corrigido** | `team/invite/route.ts:28-35` cria `escapeHtml` e aplica a `companyName`, `inviterName` e `link` (`:49-51`); o `subject` (`:75`) agora remove CR/LF e trunca em 120 caracteres — residual da rodada anterior fechado. O assunto é texto puro (não HTML), então `&`/`<` não são problema nele. |
| SEC-06 | Média | **Corrigido** | `rls.sql:133-140`: `revoke update on public.products from authenticated, anon` + `grant update` por coluna, **sem `stock`** (UPDATE direto fechado). `rls.sql:143-157`: trigger `products_zero_initial_stock` força `new.stock := 0` no INSERT. `commit_invoice` (`functions.sql:519-533`) e `import_stock` (`:753-763`) já inserem `0` e lançam o saldo via `apply_stock_movement`/UPDATE com movimento. RPCs `security definer` seguem gravando `stock` (validar em staging). |
| SEC-07 | Média | **Aceito** | Justificativa procede: o parse de XLSX é 100% client-side (`src/lib/import.ts:184-197`, importado só por `import-wizard.tsx`, componente `"use client"`), sobre arquivo escolhido pelo próprio usuário; não há upload de planilha ao servidor. O impacto é no próprio contexto/aba do usuário. **Condições:** manter `xlsx` fora de qualquer rota server e revisar se surgir import de arquivo de terceiro. Troca por SheetJS 0.20.3+/`exceljs` recomendada, não bloqueante. |
| SEC-08 | Baixa | **Aberto** | `functions.sql:792-817` e o `grant ... to anon` (`:949`) não foram alterados. Segue expondo e-mail do convidado a quem tiver o link. |
| SEC-09 | Baixa | **Corrigido** | `storage.sql:31-44`: SELECT agora é `to authenticated` e exige membership ativa na pasta da empresa. O bucket continua `public = true` (`:9`), e `getPublicUrl` segue funcionando porque o endpoint público de objeto não passa por RLS — apenas a **listagem** anônima foi bloqueada, como pretendido. |
| SEC-10 | Baixa | **Corrigido** | `middleware.ts:69`: a exclusão `produtos/` saiu do matcher; assets continuam fora por extensão (`svg|png|jpg|...`). `/produtos/<id>` e `/produtos/novo` agora passam pelo middleware (defesa em profundidade sobre o gate client-side). |
| SEC-11 | Baixa | **Corrigido** | `sw.js:2` sobe para `v2`; navegação não é mais cacheada (`:40-46`, fallback só `/offline`), `PAGES_CACHE` foi removido, `/storage/v1/` fica fora do cache de imagens (`:63-65`) e o `activate` apaga os caches v1 (`:17-30`). Sem HTML autenticado nem token de convite em CacheStorage. |
| SEC-12 | Baixa | **Mitigado** | `settings-view.tsx:334-340` marca Exportar/Conta como `admin: false`; `:357-365` mostra o aviso ao operador; `:376-657` mantém Alertas/Depósitos/Categorias dentro de `isAdmin`, e `:659`/`:733-830` renderizam Exportar/Conta para todos. A exclusão continua via `client.deleteAccount()` → `rpc("delete_my_account")` (`supabase-client.ts:892-897`), sem parâmetro e baseada em `auth.uid()` (`functions.sql:886`). **Residual:** sem limpeza de objetos no Storage e sem reautenticação (LGPD-05). |
| SEC-13 | Baixa | **Aberto** | Não tratado nesta rodada (`login-form.tsx:22-25`, `auth/callback:39-43`). |
| SEC-14 | Baixa | **Aberto** | Não tratado (`supabase-client.ts:32-59`). |
| SEC-15 | Baixa | **Aberto** | Não tratado (`auth.ts:59-64`; `functions.sql:164,203-206`). |
| SEC-16 | Baixa | **Aberto** | Não tratado (`functions.sql:357,427`; trigger em `rls.sql:253-260`). |
| SEC-17 | Baixa | **Aberto** | Não tratado (`admin.ts:1-19`). |
| SEC-18 | Baixa | **Aberto** | Não tratado (`storage.sql:5-29`; `files.ts:12-29`). |
| SEC-19 | Baixa | **Aberto** | Não tratado (`import/sheets:16,30-31,63`). |
| SEC-20 | Baixa | **Aberto** | Não tratado (`auth.ts:14,25`). |
| SEC-21 | Baixa | **Aberto** | Não tratado (`rls.sql:32-35`; `functions.sql:35-51`). |
| SEC-22 | Baixa | **Aberto** | Não tratado (`rls.sql:156-160,173-176`). |
| SEC-23 | Baixa | **Aberto** | Não tratado (`browser.ts:13-17`; default do `@supabase/ssr`). |
| SEC-24 | Baixa | **Corrigido** | `rls.sql:143-157` (`products_zero_initial_stock`, BEFORE INSERT, `search_path` fixo) zera qualquer saldo de INSERT — inclusive dos RPCs, que já gravavam `0`; `createProduct` (`supabase-client.ts:443-460`) já envia `stock: 0`, sem regressão. `rls.sql:160-179` (`products_guard_soft_delete`, `security definer`, `search_path = public`) exige `is_company_admin(old.company_id)` quando `deleted_at` muda; `is_company_admin` (`functions.sql:19-31`) resolve o papel via `auth.uid()` e `memberships.status='active'`, sem parâmetro controlável. `deleteProduct` (`supabase-client.ts:534-541`) continua funcionando para admin; operador recebe exceção. |

### 7.2 Checagens de regressão e respostas objetivas

1. **A lista de colunas concedidas cobre o que o app atualiza?** Sim. `updateProduct` (`supabase-client.ts:499-511`) envia `name, description, sku, barcode, category_id, unit, cost, price, min_stock, expiry_date, image_url, updated_at`; `deleteProduct` (`:539`) envia `deleted_at`; `uploadProductImage` (`:820`) envia `image_url`. Todos estão em `rls.sql:137-140`. Nenhum update do cliente envia `stock`; `createProduct` insere `stock: 0` e usa `apply_stock_movement` para o saldo inicial (`:443-460,476-488`). **Sem regressão funcional esperada.**
2. **As RPCs `security definer` continuam gravando `stock`?** Sim, por construção: `apply_stock_movement`, `commit_invoice` e `import_stock` executam como owner da função (role que aplicou a migration, normalmente `postgres`), e o `revoke` atinge apenas `authenticated`/`anon`. **Validar em staging** com uma entrada, uma saída e uma importação, pois `tsc` não cobre SQL.
3. **O grant permite alterar `deleted_at` de outra empresa?** Não. `deleted_at` é concedido, mas `products_update_member` (`rls.sql:122-126`) exige `is_company_member(company_id)` no `USING` e no `WITH CHECK`, e `company_id` **não** está no grant — não é possível mover a linha para outro tenant. O risco intra-tenant apontado aqui (SEC-24) foi fechado na segunda rodada (§7.3).
4. **`get_invite` e `delete_my_account` foram alterados?** Não. SEC-08 segue aberto. `delete_my_account` continua sem parâmetros, usando `auth.uid()` (`functions.sql:886`) e promovendo outro admin apenas quando quem sai é admin.
5. **Exportar/Conta para operador criam escalonamento?** Não. As abas admin não são renderizadas para operador (`:334-340,376-657`) e, mesmo via chamada direta, `company_settings`, `categories` e `warehouses` exigem `is_company_admin` (`rls.sql:88-109,195-199`). A exportação usa o client do usuário (RLS), logo não amplia o conjunto de dados já legível por um membro. Decisão de produto aceitável; documentar que operador pode exportar o dataset da empresa.
6. **Typecheck:** `npm run typecheck` → **sem erros** (verificado nas duas rodadas).

### 7.3 Segunda rodada de correções (11/12/2026)

**SEC-24 — `stock` no INSERT (corrigido).** `products_zero_initial_stock` (`rls.sql:143-157`) é `before insert`, `set search_path = public`, e força `new.stock := 0`. Os dois INSERTs de produto das RPCs já gravavam saldo zero antes de movimentar: `commit_invoice` (`functions.sql:519-533`, coluna `stock` = `0`) e `import_stock` (`:753-763`, `0` seguido de `update ... set stock = v_qty` com registro em `stock_movements`). Nenhum fluxo legítimo do app insere saldo inicial direto: `createProduct` (`supabase-client.ts:443-460`) envia `stock: 0` e o saldo inicial é feito por RPC; com a trigger, o valor é idempotentemente zerado — **sem regressão funcional**. Efeito colateral intencional: seed/restauração de backup que insira saldo direto será zerado e precisará passar por movimento.

**SEC-24 — soft delete (corrigido).** `products_guard_soft_delete` (`rls.sql:160-179`) é `security definer`, `set search_path = public`, e dispara quando `new.deleted_at is distinct from old.deleted_at`, exigindo `is_company_admin(old.company_id)`. `is_company_admin` (`functions.sql:19-31`) também é `security definer` com `search_path` fixo e resolve o vínculo por `auth.uid()` + `memberships` (`role='admin' and status='active'`); não há parâmetro de papel e a RLS de `memberships` impede auto-promoção. `deleteProduct` (`supabase-client.ts:534-541`) atualiza apenas `deleted_at` na própria empresa — admin continua funcionando, operador recebe a exceção (a UI já ocultava a ação). Restaurar (`deleted_at := null`) também exige admin, o que é coerente.

**SEC-05 residual — assunto do e-mail (corrigido).** `team/invite/route.ts:75` aplica `.replace(/[\r\n]+/g, " ").slice(0, 120)` ao `companyName` do `subject`: elimina injeção de cabeçalho e limita o tamanho. Assunto é texto puro, não HTML — o escape de `&`/`<` não é necessário ali.

**SEC-03 — CSP (segue aberta).** `frame-src 'none'` e `manifest-src 'self'` (`next.config.ts:39-40`) são hardening válido (iframe de terceiros bloqueado; manifest restrito ao próprio host e compatível com o PWA), mas não mudam o núcleo: `script-src 'self' 'unsafe-inline'` em produção (`:31`), `img-src ... https:` (`:34`) e `connect-src ... https://*.supabase.co` (`:35`). O `'unsafe-eval'` exclusivo de desenvolvimento (`:32`) é aceitável e é o padrão do Next (Fast Refresh) — produção não o recebe. **Única média sem mitigação.**

**`robots.ts` / `sitemap.ts` (sem achado).** `src/app/robots.ts` permite apenas `/`, `/ajuda`, `/privacidade`, `/termos`, `/login`, `/cadastro` e marca `Disallow` para `/dashboard`, `/produtos`, `/movimentacoes`, `/notas`, `/importar`, `/equipe`, `/configuracoes`, `/onboarding`, `/convite`, `/api/` e `/auth/`; `src/app/sitemap.ts` lista só as seis rotas públicas. Nenhuma rota privada, token ou dado de tenant é exposto. Ressalva conceitual: `robots.txt`/`sitemap.xml` são informativos, não controle de acesso — a proteção real segue sendo middleware + RLS (e o `Disallow` de `/convite` ajuda a evitar indexação de tokens).

### 7.4 Novo placar

| Situação | Média | Baixa | Total |
|---|---|---|---|
| Corrigido | 3 (SEC-04, SEC-05, SEC-06) | 4 (SEC-09, SEC-10, SEC-11, SEC-24) | **7** |
| Mitigado | 2 (SEC-01, SEC-02) | 1 (SEC-12) | **3** |
| Aceito (com justificativa) | 1 (SEC-07) | 0 | **1** |
| Aberto | 1 (SEC-03) | 12 (SEC-08, SEC-13..SEC-23) | **13** |
| **Total** | **7** | **17** | **24** |

**Pendências por severidade:** 0 críticas, 0 altas, **4 médias não encerradas** — 1 aberta (SEC-03), 2 mitigadas (SEC-01, SEC-02) e 1 aceita com justificativa (SEC-07) — e **13 baixas** (12 abertas + 1 mitigada).

### 7.5 Parecer final (11/12/2026)

**FAVORÁVEL COM RESSALVAS** (mantido).

As correções eliminaram os vetores de maior impacto operacional: fórmula em CSV, HTML injection em e-mail (corpo e assunto), gravação de `stock` fora da RPC (UPDATE revogado + INSERT forçado a zero), soft delete por operador, enumeração anônima no Storage, bypass de middleware e cache de HTML autenticado. Não há achado crítico nem alto, e o isolamento multi-tenant por RLS permanece íntegro após as mudanças (o grant por coluna não inclui `company_id`; as policies seguem exigindo vínculo; as duas triggers novas não ampliam privilégios).

**Recomendações antes do go-live público (não são bloqueios de segurança crítica):**

1. **SEC-03** — CSP com nonce/hash, `img-src` restrito ao host do Supabase e remoção de `https://*.supabase.co` do `connect-src`. É a única média sem mitigação.
2. **SEC-01** — limitador distribuído (Redis/Upstash) e IP confiável da plataforma; manter limite de borda nas rotas de IA.
3. **SEC-02** — limite de corpo no proxy/WAF, independente de `Content-Length`, para self-host.
4. **SEC-12** — apagar objetos do Storage na exclusão de conta (LGPD-05) e exigir reautenticação.
5. **§5** — confirm email, JWT/refresh rotation, demo mode desligado e service role removida do ambiente.

**Condição de validação:** executar as migrations em staging e testar (a) dois tenants (CA-04), (b) entrada/saída/importação para confirmar que as RPCs `security definer` seguem gravando `stock` após o `revoke` de coluna, e (c) exclusão de produto como admin (deve passar) e como operador (deve falhar) — `tsc` não cobre SQL. Feito isso, o parecer pode evoluir para **favorável** com o backlog baixo registrado.

## 8. Revisão pós-correção (rodada 2)

**Escopo e método (independente):** releitura somente-leitura de `supabase/migrations/20261211000200_functions.sql`, `src/lib/import.ts`, `src/lib/data/{demo,supabase}-client.ts`, `src/middleware.ts`, `src/app/**` e `public/sw.js` v3; testes HTTP no build de produção em `localhost:3000` (headers e status 404) antes do restart do servidor. Nenhum código, migration ou build foi alterado por esta revisão; as migrations **não** foram executadas (sem Supabase acessível), então o comportamento SQL é estático + roteiro de staging.

> **Nota de estado:** o repositório mudou durante a revisão (09:53): `functions.sql` recebeu advisory lock, predicado de duplicidade simétrico, reset de `v_cat` e `revoke ... from anon`; `demo-client.ts` espelhou o predicado. Este adendo vale para esse estado. A versão anterior deste §8 (09:52) ficou desatualizada e é substituída.

**Veredito: APROVADO COM RESSALVAS** — 0 críticos, 0 altos; 1 médio aberto (SEC-03, CSP) e 5 baixos residuais (SEC-29..33). As quatro correções centrais desta rodada (SEC-25..28) foram retestadas no código e estão **corrigidas**; a validação em banco real continua pendente, então o parecer é condicional à aplicação da migration atual e aos testes de staging em 8.5.

### 8.1 Correções verificadas (SEC-25..28)

| ID | Status | Evidência no código atual |
|---|---|---|
| SEC-25 — corrida na nota duplicada | **Corrigido** | `functions.sql:442-444` adquire `pg_advisory_xact_lock(hashtextextended(company|lower(number)))` antes do `exists` (`:446-458`) e do `insert` (`:461-467`). Duas chamadas com a mesma empresa/número serializam; a segunda adquire o lock após o commit da primeira, vê a linha e recebe a exceção. Residual: não há índice único (`schema.sql:133-149`) e um `INSERT` direto em `invoices` via PostgREST (`rls.sql:199-202`) não passa pela RPC — não move estoque, mas cria nota sem a checagem (SEC-29). |
| SEC-26 — assimetria de CNPJ | **Corrigido** | O predicado agora é `lower(trim(supplier_name)) = lower(v_supplier) OR (v_cnpj_digits <> '' and digits(stored) = v_cnpj_digits)` (`:446-458`): a 1ª nota sem CNPJ e a 2ª com CNPJ, mesmo fornecedor/nome, colidem pelo nome. `demo-client.ts:372-388` foi alinhado (nome normalizado primeiro, CNPJ depois). |
| SEC-27 — `v_cat` vazando entre itens | **Corrigido** | `functions.sql:472` faz `v_cat := null` no topo do loop; item sem `category_id` não herda mais a categoria do anterior. |
| SEC-28 — `execute` para `anon` | **Corrigido** | `functions.sql:973-984` revoga explicitamente de `anon` (`commit_invoice`, `import_stock`, `apply_stock_movement`, `generate_sku`, `create_company`, `accept_invite`, `delete_my_account`, `is_*`); `:986-994` concede só a `authenticated`; `:995` mantém `get_invite` para `anon` (SEC-08, por design). Validar em staging com `has_function_privilege('anon','public.commit_invoice(jsonb)','execute')` = false. |

### 8.2 Achados abertos

| ID | Sev. | Local | Impacto | Correção | Status |
|---|---|---|---|---|---|
| SEC-03 | Média | `next.config.ts:30-35` | CSP: `script-src 'self' 'unsafe-inline'` (`:31`) e `img-src ... https:` (`:34`). `connect-src` agora é host-específico quando `NEXT_PUBLIC_SUPABASE_URL` existe (`:3-10,35`); no build demo (sem env) cai em `*.supabase.co` (visto no header). Sem sink de XSS conhecido; o risco é de defesa em profundidade. | nonce/hash em `script-src`, `img-src` restrito ao host do Supabase + `data:`/`blob:`, COOP/CORP; manter `frame-ancestors`/`object-src`/`form-action`. | Aberto |
| SEC-29 | Baixa | `functions.sql:421,446-458`; `schema.sql:133-149`; `rls.sql:199-202`; `demo-client.ts:366-388` | A guarda de duplicidade ainda é contornável por normalização: `lower(trim(number))` não iguala `"123"` a `"000123"`, nem espaços internos/TAB/NBSP; `lower(trim(supplier_name))` não remove acentos/espaços internos. `INSERT` direto em `invoices` via PostgREST ignora a RPC (sem movimento de estoque) e não há índice único. Sem cruzar tenants. | Normalizar número para chave canônica (ex.: `regexp_replace(lower(number), '[^a-z0-9]', '', 'g')`), nome com `unaccent` + colapso de espaços; criar índice único de expressão por empresa/chave (após limpar duplicatas) e mapear a violação; espelhar no demo. | Aberto |
| SEC-30 | Baixa | `functions.sql:660,727-760` | `p_strategy = NULL` não é rejeitado: `NULL not in (...)` é `NULL`, e os `if p_strategy = 'ignore'/'sum'` também são falsos → cai no ramo `'update'` (`:749-760`), que sobrescreve nome/preço/código/validade/mínimo. Um membro já pode escolher `'update'`; não há escalada, só o default seguro virar destrutivo. | `if p_strategy is null or p_strategy not in ('update','sum','ignore') then raise ...`. | Aberto |
| SEC-31 | Baixa | `functions.sql:730-739` (`sum`), `:578-586` (`commit_invoice`) | `v_prev := stock` seguido de `update stock = v_prev + qty` (ou `= v_new`) é read-modify-write: movimento/importação concorrente pode perder incremento; `previous_stock`/`new_stock` ficam inconsistentes com o saldo. `apply_stock_movement` já usa `for update` (`:300-303`); `commit_invoice`/`import_stock` não. | `update ... set stock = stock + v_qty returning stock into v_new` + `previous_stock = v_new - v_qty`, ou `select ... for update` antes do cálculo. | Aberto |
| SEC-32 | Baixa | `src/lib/import.ts:176-200`; `import-wizard.tsx:135`; `functions.sql:663-669` | `parseFile` lê o arquivo inteiro (`text()`/`arrayBuffer()`) sem teto de tamanho; o limite de 5.000 linhas é aplicado **depois** do parse. No servidor, `import_stock` não limita `jsonb_array_length(p_items)`. Planilha enorme/zip bomb trava a aba do próprio usuário; um membro pode prender CPU do banco com um JSON grande. Sem execução remota. | Rejeitar `file.size` acima de um teto (ex.: 10 MB) antes de ler; limitar linhas durante o parse; `if jsonb_array_length(p_items) > 5000 then raise`. | Aberto |
| SEC-33 | Baixa | `functions.sql:53-84,988` | `generate_sku` é `security definer` e **não** checa vínculo; está concedida a `authenticated`. Qualquer usuário autenticado pode chamá-la com o `uuid` de outra empresa e inferir existência de SKU (retorno sem sufixo vs. `-2`) e forçar até 500 consultas por chamada (CPU). `anon` já está revogado (`:978`); o app não chama a RPC (grep). | Revogar `execute` de `authenticated` (chamadas internas rodam como owner, então continuam) ou adicionar `if not public.is_company_member(p_company) then raise ...`. | Aberto |

### 8.3 Regressões e retestes (sem achado novo)

1. **`commit_invoice` — autorização e isolamento:** `auth.uid()` (`:412-414`) antes de `is_company_member` (`:417-419`) e de qualquer leitura/escrita; `security definer` + `search_path = public` (`:378-379`); a query de duplicidade e o insert filtram `company_id = v_company`; a mensagem (`:458`) só ecoa o número informado — **não vaza dados de outra empresa**. `anon` sem execute (`:981`). O residual é de integridade (SEC-29/31), não de autorização.
2. **`import_stock` — `sum` sem sobrescrever cadastro:** vínculo antes do loop (`:657`); negativos rejeitados no servidor (`:692-694`); `sum` (`:731-747`) só soma saldo e custo (custo só se > 0) e grava movimento, sem tocar em nome/SKU/EAN/categoria/unidade/validade/mínimo; categorias são buscadas/criadas na empresa (`:715-724`) e o unique `(company_id, lower(name))` (`schema.sql:73-74`) impede duplicata/lateral. Ressalvas: SEC-30/31/32.
3. **`import.ts`:** chaves `sku` + `barcode` (≥8 dígitos) + `name` normalizado (`:277-299`, `:221-223`), precedência para `"existing"` (`:286-296`); negativos viram erro (`:256-271`) e `validRows` (`import-wizard.tsx:110`) não envia a linha; o SQL também rejeita. **Sem ReDoS:** regex lineares/ancoradas (`:101-103,242`; `utils.ts:75-104`). **Sem prototype pollution explorável:** não há merge recursivo, `IMPORT_FIELDS` tem chaves fixas, `normalizeJsonRows` só lê chaves conhecidas (`:152-157`) e o caso `__proto__` vira valor inerte/descartado. `xlsx` segue client-only (`:184-197`; SEC-07 aceito). Falta teto (SEC-32).
4. **`updateProduct` (demo/Supabase):** payload montado campo a campo (`supabase-client.ts:497-510`; `demo-client.ts:252-275`); `stock`, `companyId` e `deletedAt` não são copiados de `input`. A última linha é o banco: `revoke update` de tabela + grant por coluna sem `stock`/`company_id` (`rls.sql:136-140`), `products_update_member` (`:122-126`) e trigger de soft delete só admin (`:160-179`). `image_url: null` limpa a foto (`supabase-client.ts:510`; `demo-client.ts:268-273`) e `image_url` está no grant (`rls.sql:139`). `image_url` continua string livre (só renderizada em `<img>`, inerte).
5. **Middleware/rotas de detalhe:** a premissa de remoção da checagem de UUID **não confere com o código atual** — `middleware.ts:19-41` valida `/produtos|/notas/<id>` (preserva `novo`/`nova`, trata `decodeURIComponent` inválido) e as páginas também (`produtos/[id]/page.tsx:5,13,23`; `notas/[id]/page.tsx:5,13,23`). Teste no build: `/produtos/nao-e-uuid` e `/notas/abc` → **404**; UUID válido sem sessão → 200 shell sem dados (RLS). `/produtos/<id>/editar` não é coberto por nenhum dos dois, mas só compara o id com `data.products` local (`edit-product-view.tsx:14`) → soft 404 sem consulta/injeção; não reabre SEC-10.
6. **SEO/UI:** `generateMetadata` dos detalhes retorna títulos estáticos (`page.tsx:7-15`), sem PII; `(app)/layout.tsx:11-14` é `noindex, nofollow`; `/convite/[token]` é noindex (`convite/[token]/page.tsx:7`); `robots.ts` mantém `Disallow` para rotas privadas/convite/api. `id="conteudo"`/`tabIndex={-1}` (10 ocorrências) são acessibilidade, sem sink; não há `dangerouslySetInnerHTML`/`innerHTML`/`eval` em `src/`.
7. **`sw.js` v3:** navegação NetworkOnly com fallback `/offline` (`:40-46`), `/api/` fora (`:38`), `_next/static`/ícones em cache estático (`:48-61`), imagens exceto `/storage/v1/` (`:63-65`), `activate` limpa versões antigas (`:17-30`). Sem HTML autenticado, token de convite ou URL assinada no CacheStorage. Sem limpeza explícita no logout, mas não há conteúdo sensível a limpar (SEC-11 segue corrigido).
8. **Headers/CSP (live):** HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e `frame-ancestors 'none'` presentes; `connect-src` acompanha o host configurado. SEC-03 permanece pelo `unsafe-inline`/`img-src https:`.

### 8.4 Observações (fora da classificação de segurança)

- **Custo zerado no `update`:** `import_stock` faz `cost = v_cost` (`:752`); se a planilha não mapeia custo, `v_cost = 0` e o custo do produto é zerado. Usar `case when v_item ? 'cost' then v_cost else cost end` ou ignorar 0.
- **Categoria > 80:** busca pelo nome completo (`:717`) mas insere `left(v_cat_name, 80)` (`:721`) → nomes longos nunca casam e geram erro de unique por linha. Truncar antes da busca.
- **Demo `"S/N"`:** `demo-client.ts:366-395` permite número vazio (vira `"S/N"` e não passa pela checagem); o SQL rejeita vazio (`:421-424`). Divergência só do demo.
- **SEC-14 residual:** `import_stock` devolve `sqlerrm` cru por linha (`:808-812`) e `app-layout.tsx:108` mostra `error.message` de `create_company` em toast. No próprio tenant; padronizar.
- **SEC-16 residual:** `commit_invoice` não valida `warehouse_id` (trigger `stock_movements_tenant_guard`, `rls.sql:301-308`) nem `file_path` (URL assinada passa pela RLS de `storage.objects`; não encontrei leitura cruzada). Manter validação explícita.
- **SEC-08** (`get_invite` para `anon`) e **SEC-13..23** seguem como na §7; **SEC-07/xlsx** segue aceito (client-only).

### 8.5 Placar e parecer

| Situação | Média | Baixa | Total |
|---|---|---|---|
| Aberto | 1 (SEC-03) | 17 (12 da §7 + SEC-29..33) | 18 |
| Encerrado | 6 | 9 (5 da §7 + SEC-25..28) | 15 |
| **Total** | **7** | **26** | **33** |

**Parecer: APROVADO COM RESSALVAS** para publicação. Não há achado crítico nem alto. As correções desta rodada fecharam a corrida da nota (advisory lock), a assimetria de CNPJ, o vazamento de categoria entre itens e o `execute` para `anon`; as duas RPCs continuam `security definer` com `search_path` fixo, checagem de vínculo antes de qualquer leitura/escrita e sem caminho de escrita cruzada entre empresas. O que resta é backlog: **SEC-03** (CSP) e os baixos SEC-29..33. **Condição:** aplicar a migration atual em staging e testar (a) duas chamadas concorrentes de `commit_invoice` com o mesmo número (a 2ª deve falhar), (b) `has_function_privilege('anon', ...)` = false, (c) `import_stock` com `p_strategy = null` (deve falhar) e importação concorrente no `sum` (sem perder incremento), (d) nota com `"000123"` vs `"123"` e com TAB/NBSP. `tsc` não cobre SQL.
