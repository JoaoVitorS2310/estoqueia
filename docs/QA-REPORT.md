# Relatório de QA — Estoqueia

**Data da rodada:** 11/12/2026, 02h27–09h50 (testes; revalidação final de acessibilidade às 09h46)
**Projeto:** `D:\OpenCode\estoqueia` — Next.js 15.5.29, React 19.2.0, Tailwind v4, Supabase + Gemini
**Build testado:** produção (`next build` a partir do código de 11/12 03h43), **BUILD_ID `UW-Q-_W57WsPM_q7Zm4pJ`** (gerado às 03h46), servido a partir de cópia isolada em `http://localhost:3900`
**Modo:** demonstração (localStorage; sem credenciais Supabase/Gemini/SMTP)
**Escopo:** funcional, formulários, responsividade, acessibilidade, SEO, PWA, performance, segurança (reteste) e regressão
**Autor:** QA independente
**Regra seguida:** nenhum arquivo de aplicação foi alterado. Este relatório é o único artefato entregue; os scripts de teste ficaram no diretório temporário.

> Este relatório **substitui o anterior** (veredito REPROVADO). Os 20 achados anteriores foram retestados no build final: **18 corrigidos, 1 parcial (BUG-06 → F-02) e 1 não reproduzível no demo (BUG-17)**. Os dois bloqueadores de integridade (BUG-01 e BUG-02) foram corrigidos e retestados com números.

---

## 0. Resumo executivo

| Bloco | Verificações | OK | Falhas |
|---|---:|---:|---:|
| Fluxos funcionais (smoke) | 15 | 15 | 0 |
| Formulários e regras de negócio | 11 | 11 | 0 |
| Responsividade (12 rotas × 4 larguras) | 48 | 47 | **1 (F-01)** |
| Acessibilidade automatizada (axe, 19 telas) | 19 | 19 | 0 |
| Permissões de operador | 6 | 6 | 0 |
| Rotas, SEO e PWA | 8 | 8 | 0 |
| Reteste das correções de segurança | 8 | 8 | 0 |
| Regressão dos bugs do relatório anterior | 19 | 18 | **1 (F-02)** |
| **Total** | **134** | **132** | **2** |

Nota: dos 20 achados do relatório anterior, 19 eram retestáveis (18 corrigidos + 1 parcial); BUG-17 não é reproduzível no modo demo e não entra na contagem.

**Parecer: APROVADO COM RESSALVAS — modo demonstração.** Não há falha crítica ou alta. Para **go-live, ainda NÃO aprovado**: depende de testes em staging com credenciais reais (Supabase, Gemini, SMTP), validação de RLS/dois tenants, correção de F-01/F-02 e decisão formal sobre o backlog de segurança. Console/JS: **0 erros** em todos os fluxos e formulários.

---

## 1. Ambiente, build e método

### 1.1 Ambiente

- Windows 11, Node.js **v26.13.1**, Edge do sistema **158.0.4370.61** (headless), Playwright-core **1.56.0**, axe-core **4.10.2**.
- Produção local: `next build` → `next start`. Build final **`UW-Q-_W57WsPM_q7Zm4pJ`**.
- Banco demo em `localStorage` (`estoqueia.demo.db.v4`), sessão em `estoqueia.demo.session.v1`.
- Seed: 16 produtos, 2 notas, 2 membros, 1 convite pendente; saldo total 761.

### 1.2 Isolamento do build (importante para reproduzir)

O ambiente era compartilhado com outra sessão que editou o código e executou `next build` várias vezes enquanto servidores estavam de pé. Isso produziu, em alguns momentos, **HTTP 400 em chunks estáticos** (HTML no lugar de JS) e falhas transitórias — **não é bug da aplicação**, é corrida entre `build` e `start` no mesmo `.next`.

O código mudou durante a rodada (03h24–03h41: canonical nas páginas públicas, `tabIndex` nos `main`, ajuste da tabela de produtos). Por isso, um build intermediário (03h21, `5uKWxrg7bLG0Nb6bZlnFF`) foi usado só para diagnóstico e **descartado**. O resultado final deste relatório vem do build **`UW-Q-_W57WsPM_q7Zm4pJ`**, gerado às 03h46 a partir do código de 03h43 e servido de uma cópia isolada (`estoqueia-qa-run3`), sem tocar no `.next` do projeto. Nenhum arquivo mudou depois de 03h46.

Os scripts aceitam `BASE_URL` (padrão `http://localhost:3000`). Recomendação operacional: **nunca reconstruir `.next` com o servidor de produção no ar**; build e start devem ser atômicos (deploy).

### 1.3 Método

- Playwright dirigindo Edge real (não simulado), viewport desktop 1440×900 e mobile 390×844 (toque, DPR 2).
- axe-core com `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice` em 19 telas (17 páginas + diálogo aberto + landing mobile).
- Medição de HTML/JS/CSS por `PerformanceResourceTiming` e `PerformanceNavigationTiming`, com **cache frio** (`serviceWorkers: "block"`, contexto novo por medição).
- Testes de permissão rebaixando o membro para `operador` no banco demo e recarregando.
- Reteste estático das migrations/rotas de segurança e dinâmico onde possível.

---

## 2. Checklist da rodada

- [x] 15 fluxos funcionais (smoke)
- [x] Formulários: vazio, inválido, duplo envio, regra de negócio (saldo, convite, categoria)
- [x] Página 404 e rotas dinâmicas inexistentes
- [x] `robots.txt`, `sitemap.xml`, manifest PWA, `/sw.js`
- [x] Bloqueio de `/equipe` e abas administrativas para operador
- [x] Acessibilidade automatizada (axe) em 19 telas
- [x] Teclado: skip link, foco visível, tabs, diálogo (foco preso/Esc/retorno)
- [x] Responsividade 360/768/1280/1440 (+ larguras extras no catálogo)
- [x] Performance com números medidos (HTML/JS/CSS, TTFB, DCL, load, CLS)
- [x] Reteste das correções de segurança (dinâmico + estático)
- [x] Regressão dos 20 bugs do relatório anterior
- [ ] Lighthouse (não executado — **não medido**)
- [ ] Safari/Firefox (só Edge/Chromium disponível)
- [ ] Leitor de tela real (NVDA/VoiceOver)
- [ ] Instalação PWA em iOS/Android reais
- [ ] Câmera/scanner em dispositivo real
- [ ] Supabase/Gemini/SMTP reais e dois tenants em banco real

---

## 3. Fluxos funcionais — 15/15 OK

Todos executados no build final, com login pela demonstração, viewport 1440×900. **0 erros de console/página**.

| # | Fluxo | Resultado | Observação |
|---|---|---|---|
| 1 | Landing carrega | OK | h1 contém “estoque” |
| 2 | Entrar na demonstração | OK | vai para `/dashboard`, empresa “Casa Verde Suprimentos” |
| 3 | Dashboard mostra métricas | OK | cards e período 7/30/90 dias |
| 4 | Lista de produtos com busca | OK | busca “cafe” retorna itens |
| 5 | Detalhe do produto | OK | saldo e histórico |
| 6 | Criar produto | OK | “Produto Teste QA” criado e visível |
| 7 | Movimentação de saída | OK | registro confirmado |
| 8 | Importar CSV | OK | 2 linhas, revisão e commit |
| 9 | Produto importado no catálogo | OK | busca “Importado QA” encontra |
| 10 | Configurações salvam alertas | OK | toast de sucesso |
| 11 | Equipe cria convite | OK | convite listado |
| 12 | Notas lista/detalhe | OK | lista e detalhe abrem |
| 13 | Nota por foto abre | OK | fluxo de captura renderiza |
| 14 | Páginas públicas | OK | `/privacidade`, `/termos`, `/ajuda` = 200 |
| 15 | Mobile 390px no dashboard | OK | largura real, toque, **overflow 0** |

---

## 4. Formulários e regras de negócio — 11/11 OK

| ID | Caso | Resultado | Evidência |
|---|---|---|---|
| L01 | Login vazio | OK | “Informe seu e-mail” + “Informe sua senha” |
| L02 | Login com e-mail inválido | OK | “E-mail inválido” |
| L03 | Login com senha errada (demo) | OK* | Demo aceita qualquer senha (ver riscos) |
| C01 | Cadastro sem consentimento | OK | erro de consentimento exibido |
| C02 | Cadastro válido (demo) | OK | redireciona ao dashboard |
| P01 | Produto vazio | OK | “Informe um nome…” + “Informe o SKU” |
| P02 | Duplo envio ao criar produto | OK | **1** ocorrência de `DBL-QA-1` |
| M01 | Saída maior que o saldo | OK | “Estoque insuficiente…”; saldo 8 → 8; diálogo permanece aberto |
| E01 | Convite com e-mail inválido | OK | “Informe um e-mail válido.” |
| E02 | Convite duplicado | OK | “Já existe um convite pendente para este e-mail.”; 1 convite no banco |
| S01 | Alerta com e-mail inválido | OK | “Informe um e-mail válido para receber os alertas.” |

\* L03 não é falha de produção: `signIn` do modo demo (`src/lib/auth.ts:28-32`) ignora a senha de propósito. Em produção, com Supabase, a validação é feita pelo provedor.

---

## 5. Acessibilidade

### 5.1 Antes × depois por tela (axe-core)

“Antes” = registro de 02h27 no build anterior (`a11y-log.txt`, mesmas tags WCAG + best-practice). “Depois” = build `UW-Q-_W57…` (revalidado às 09h46).

| Tela | Antes (regras violadas) | Depois |
|---|---:|---:|
| Landing `/` | 3 | **0** |
| Login `/login` | 3 | **0** |
| Cadastro `/cadastro` | 2 | **0** |
| Dashboard `/dashboard` | 4 | **0** |
| Produtos `/produtos` | 3 | **0** |
| Novo produto | 4 | **0** |
| Movimentações | 2 | **0** |
| Importar | 3 | **0** |
| Notas | 3 | **0** |
| Nova nota | 4 | **0** |
| Equipe | 3 | **0** |
| Configurações | 3 (8 nós de contraste) | **0** |
| Ajuda | 2 | **0** |
| Privacidade | 3 | **0** |
| Termos | 2 | **0** |
| Offline | 2 | **0** |
| 404 | 3 | **0** |
| Diálogo de movimentação | 0 | **0** |
| Landing mobile | 3 | **0** |
| **Total** | **52** | **0** |

Rodada estrita só com tags WCAG 2.0/2.1 A/AA em 8 telas: **0 violações**.

### 5.2 Correções verificadas nesta rodada

| Correção | Antes | Depois | Evidência |
|---|---|---|---|
| `text-[#98a29b]` → `text-muted-foreground` | **2,45:1** sobre `#f6f7f3` (reprovava AA) | **4,68:1** (AA) | Nenhuma ocorrência de `#98a29b` em `src`; token `--muted-foreground: #65726b`; medido no DOM |
| Contraste das abas | `#65726b` sobre `#ecefe7` = **4,32:1** | Inativo `#59665f` = **5,18:1**; ativo `#0b1f1c` = **14,72:1** | `src/components/ui/tabs.tsx:31`; 0 violações em Configurações |
| Inputs de arquivo com nome acessível | axe `label` crítico ×2 | **5 inputs**: 4 com `aria-label` explícito + 1 associado por `<label>` (`import-file`) | `product-form.tsx:540,602`, `invoice-capture.tsx:531,542`, `import-wizard.tsx:395-401`; axe `label` = 0 |
| Período do dashboard | axe `aria-valid-attr-value` crítico | `role="group"` + `aria-label="Período do dashboard"` + `aria-pressed` nos 3 botões | `src/app/(app)/dashboard/page.tsx:159-180` |
| Skip link com alvo e foco | “No skip link target”; foco ficava no `BODY` | `main#conteudo` com `tabIndex={-1}`; Enter move o foco para o `main` | `layout.tsx`, `app-shell.tsx`, `app-layout.tsx`, `not-found.tsx`; `activeElement=MAIN#conteudo` em landing e dashboard |
| Hierarquia de headings | `h1→h3` em 6 rotas | Ordem corrigida | axe `heading-order` = 0 |
| Cabeçalhos de tabela vazios | `empty-table-header` em Produtos/Notas | Corrigido | axe = 0 |
| Contraste do login | reprovava AA (4 nós `color-contrast` no axe) | **4,68:1** (texto) e **4,73:1** (credenciais demo) | Medição no DOM em `/login` |
| Contraste do 404 | reprovava AA (1 nó `color-contrast` no axe) | axe `color-contrast` = 0 | `qa-a11y.js` em `/rota-inexistente` |
| Retorno de foco do diálogo | foco ia para o `body` | Volta para “Nova movimentação” | 12 Tabs presos no diálogo; Esc fecha; foco no gatilho |

### 5.3 Teclado e foco

- Skip link é o **1º Tab** em carga limpa (`qa-keyboard2`), visível com outline 2px; Enter define `#conteudo` **e move o foco para `MAIN#conteudo`** — regressão de foco corrigida neste build (antes o foco ficava em `BODY`).
- Foco visível nos links do menu: outline 2–3px; item ativo com sombra.
- Abas de Configurações: alcançáveis por Tab, navegação por setas funciona (`Alertas → Depósitos`), `aria-selected` correto.
- Diálogo: `role="dialog"`, `aria-labelledby` presente, foco preso (12 Tabs sem escapar), Esc fecha e devolve o foco ao gatilho.
- Observação: o Radix Dialog usa `aria-hidden` no restante da página em vez de `aria-modal` (decisão da biblioteca; comportamento de modal preservado). Não é violação axe.

---

## 6. Responsividade

12 rotas × 4 larguras (360, 768, 1280, 1440) = 48 verificações; **47 OK, 1 falha (F-01)**.

| Rota | 360 | 768 | 1280 | 1440 |
|---|---|---|---|---|
| `/`, `/dashboard`, `/produtos/novo`, `/movimentacoes`, `/notas`, `/notas/nova`, `/importar`, `/equipe`, `/configuracoes`, `/ajuda`, `/privacidade` | OK | OK | OK | OK |
| `/produtos` | OK | **FALHOU (131px)** | OK | OK |

Mobile real (390×844, toque): dashboard sem overflow, navegação presente. Fora da matriz padrão, o catálogo também apresenta overflow em **640px (15px)**, **769px (130px)**, **820px (79px)** e **1024px (141px)** — todos detalhados em F-01.

---

## 7. Nota fiscal e importação — números observados

### 7.1 Nota fiscal (nota de exemplo → revisão → confirmação)

| Métrica | Antes | Depois | Δ |
|---|---:|---:|---:|
| Produtos | 16 | 16 | 0 |
| Notas | 2 | 3 | +1 |
| Saldo total | 761 | 812 | **+51** |
| Movimentações | 78 | 82 | **+4** |
| Nota criada | — | 009812 (Distribuidora Aurora) | — |

Revisão abriu, “Confirmar entrada no estoque” concluiu, nota aparece na lista e no detalhe. **0 erros**.

**Deduplicação de nota (regressão BUG-02):** a segunda confirmação da mesma nota 009812 em nova visita foi **bloqueada** com o toast *“A nota 009812 já foi lançada para este fornecedor. Confira o histórico antes de lançar de novo.”* — apenas 1 nota criada e saldo +51 uma única vez.

### 7.2 Importação de CSV

- Arquivo com 3 linhas → **18 produtos** (16 do seed + 2 únicos), sendo 1 linha duplicada no próprio arquivo mesclada.
- Reimportação do mesmo arquivo: **1 ocorrência** do SKU `DUP-001` (não duplica produto); o saldo passa de 10 para 5 porque a estratégia padrão **“Atualizar”** grava o saldo da planilha — comportamento **documentado na própria UI** (“o saldo passa a ser o da planilha”).
- **Regressão BUG-01:** CSV com SKU existente (`CAF-500`), EAN diferente e nome novo → tela mostra **“PRONTAS PARA IMPORTAR 0 / DUPLICADAS 1”** e a linha **“Já existe”**; após o commit, `CAF-500` permaneceu com nome e saldo 42. **Nenhuma alteração silenciosa.**

---

## 8. Permissões de operador

| Verificação | Resultado |
|---|---|
| Abas de Configurações para operador | **Exportar** e **Conta** apenas |
| Conteúdo admin (Alertas/Depósitos/Categorias) no DOM | Não renderizado (0 tabpanels admin; apenas o aviso informativo e o payload RSC) |
| `/equipe` | “Área restrita ao administrador” |
| Atalho “Equipe” na aba Conta | **Ausente** (regressão BUG-13 OK) |
| Exportação JSON como operador | Permitida (decisão de produto registrada no SECURITY-REPORT; em produção a RLS limita ao que o membro já lê) |
| Excluir minha conta (aba Conta) | Visível (autoatendimento; SEC-12 mitigado) |
| Erros de console | 0 |

**Ressalva:** no demo o papel é client-side (`localStorage`); não é fronteira de segurança. Em produção, a proteção é middleware + RLS — não exercitada nesta rodada.

---

## 9. Rotas, SEO e PWA

| Verificação | Resultado |
|---|---|
| `/rota-inexistente` | **HTTP 404** correto, página própria |
| `/produtos/<id não-UUID>` e `/notas/<id não-UUID>` | **HTTP 404** correto (corrigido nesta rodada) |
| `/produtos/<UUID válido inexistente>` e `/notas/<UUID válido inexistente>` | **HTTP 200** com UI “não encontrado” no cliente → **F-02** |
| `/robots.txt` | 200; `Allow` público, `Disallow` dashboard/produtos/movimentações/notas/importar/equipe/configurações/convite/api/auth |
| `/sitemap.xml` | 200; **6 URLs públicas** (sem rotas privadas) |
| `/manifest.webmanifest` | 200; nome, `start_url=/dashboard`, `standalone`, `pt-BR`, 3 ícones + 3 atalhos |
| `/sw.js` | 200, 2.382 B, `application/javascript`; SW **ativo e controlando**; caches `estoqueia-v3-static/images`; **nenhum HTML autenticado** em cache |
| Fallback offline | Com servidor **realmente derrubado**, `/dashboard` serviu `/offline` **200**, texto completo, links “Tentar novamente”/“Ir para o início”, **0 erros** (regressão BUG-05 OK) |
| Sem sessão | `/dashboard`, `/produtos`, `/equipe`, `/notas/nova` → `/login` (redirecionamento no cliente no demo; em produção o middleware protege) |
| Metadados | canonical em `/`, `/ajuda`, `/login`, `/cadastro`, `/termos` e `/privacidade`; `og:image` presente; dashboard com `robots: noindex, nofollow` |

Observação: `Host`/`Sitemap` do robots e as URLs canônicas apontam para `http://localhost:3000` porque `NEXT_PUBLIC_APP_URL` não está definido; em produção deve ser a URL pública.

---

## 10. Performance — números medidos

Medição local, Edge headless, **cache frio** (SW bloqueado, contexto novo), sem latência de rede. **Não são Core Web Vitals de campo.**

| Página | HTML (transfer / decodificado) | JS (arquivos / transfer / decodificado) | CSS | Total | TTFB | DCL | load | CLS | Nós DOM |
|---|---|---|---|---|---:|---:|---:|---:|---:|
| Home desktop 1440 | 21,6 KB / 125,3 KB | 17 / 258,6 KB / 867,1 KB | 14,2 KB | **327,0 KB** | 12 ms | 395 ms | 427 ms | 0 | 548 |
| Dashboard desktop 1440 | 5,0 KB / 19,6 KB | 31 / 479,8 KB / 1.585,6 KB | 14,2 KB | **550,1 KB** | 6 ms | 85 ms | 189 ms | 0 | 856 |
| Home mobile 390 | 21,6 KB / 125,3 KB | 17 / 258,6 KB / 867,1 KB | 14,2 KB | **326,6 KB** | 7 ms | 46 ms | 196 ms | 0 | 553 |
| Dashboard mobile 390 | 5,0 KB / 19,6 KB | 28 / 454,2 KB / 1.502,6 KB | 14,2 KB | **511,7 KB** | 5 ms | 67 ms | 168 ms | 0 | 850 |

- HTML sem compressão: home **128.268 bytes**; dashboard **20.071 bytes** (o dashboard hidrata no cliente no demo; DCL/load não capturam a renderização dos dados).
- Relatório do `next build` (First Load JS): `/` **124 kB**, `/dashboard` **353 kB**, compartilhado **103 kB**.
- Login demo → dashboard (SPA, 3 execuções locais): URL muda em **91–101 ms**; o conteúdo da empresa (“Casa Verde Suprimentos”) renderiza em **294–308 ms**.
- **LCP: não medido** (sem `PerformanceObserver` com buffer). **Lighthouse: não executado nesta rodada — “não medido”.** Números de Lighthouse de builds anteriores **não foram revalidados** e não são usados neste parecer.
- Leitura: o dashboard carrega ~1,59 MB de JS decodificado (480 KB comprimidos) — aceitável em desktop, mas pesado para 3G; candidato a code-splitting do editor de produtos/galeria.

---

## 11. Segurança — reteste das correções

| Item | Status no código | Reteste nesta rodada |
|---|---|---|
| SEC-04 — CSV/formula injection | Corrigido (`escapeCsv` prefixa `'`) | **Dinâmico:** produto `=HYPERLINK(...)` exportado como `"'=HYPERLINK(...)"` — neutralizado |
| SEC-05 — HTML injection no e-mail de convite | Corrigido (`escapeHtml` em corpo/assunto) | Estático (sem SMTP) |
| SEC-06 — `stock` gravável direto | Corrigido (`revoke update` + grants por coluna) | Estático (migration) |
| SEC-24 — INSERT com saldo / soft delete por operador | Corrigido (trigger zera saldo; guard exige admin) | Estático (migration) |
| SEC-09 — enumeração anônima no Storage | Corrigido (policies por membro) | Estático |
| SEC-10 — matcher do middleware | Corrigido (matcher cobre `/produtos`) | Estático + redirect sem sessão no browser |
| SEC-11 — SW cacheando HTML autenticado | Corrigido | **Dinâmico:** cache contém só `/_next/static`, ícones e `/offline`; nenhum HTML |
| SEC-12 — exclusão de conta | Mitigado (Conta para todos; admin tabs ocultas) | **Dinâmico:** operador vê Conta, não vê admin |

**Pendências de segurança (SECURITY-REPORT, revisão de 11/12):** 13 abertos — SEC-03 (CSP com `unsafe-inline`), SEC-08 (`get_invite` para `anon`) e SEC-13..23 —; 3 mitigados com residual (SEC-01 rate limit em memória, SEC-02 corpo lido antes do limite, SEC-12 exclusão de conta); 1 aceito (SEC-07, `xlsx` com advisories high). 0 críticos e 0 altos; todos exigem decisão antes do go-live.

---

## 12. Regressão dos bugs do relatório anterior

| Bug anterior | Status neste build | Evidência |
|---|---|---|
| BUG-01 — import sobrescreve produto como “novo” | **Corrigido** | “Duplicadas 1 / Prontas 0”, linha “Já existe”; CAF-500 intacto (42, mesmo nome) |
| BUG-02 — nota duplicada duplica estoque | **Corrigido** | 2ª confirmação bloqueada por toast; 1 nota 009812; saldo +51 uma vez |
| BUG-03 — remover foto principal não persiste | **Corrigido** | `imageUrl` `null` após salvar e recarregar |
| BUG-04 — imagens do seed inexistentes | **Corrigido** | `/produtos/cafe.svg` 200 `image/svg+xml`; `naturalWidth=600` |
| BUG-05 — offline não hidrata | **Corrigido** | Servidor derrubado: `/offline` 200, conteúdo e links, 0 erros |
| BUG-06 — soft 404 em rotas dinâmicas | **Parcial** | Não-UUID agora 404; UUID válido inexistente ainda 200 → **F-02** |
| BUG-07 — contraste AA | **Corrigido** | axe `color-contrast` = 0 em 19 telas |
| BUG-08 — inputs de arquivo sem nome | **Corrigido** | 4 `aria-label` + 1 `<label>`; axe `label` = 0 |
| BUG-09 — `aria-controls` órfão nas tabs | **Corrigido** | axe `aria-valid-attr-value` = 0; setas funcionam |
| BUG-10 — foco não retorna do diálogo | **Corrigido** | Esc → foco em “Nova movimentação” |
| BUG-11 — skip link sem alvo/foco | **Corrigido** | `main#conteudo tabIndex={-1}`; Enter → `activeElement=MAIN#conteudo` |
| BUG-12 — categoria duplicada “criada” | **Corrigido** | Toast “Já existe uma categoria com este nome.”; 1 categoria |
| BUG-13 — operador vê “Equipe” na Conta | **Corrigido** | 0 links “Equipe” na aba Conta |
| BUG-14 — `th` vazio | **Corrigido** | axe `empty-table-header` = 0 |
| BUG-15 — heading order | **Corrigido** | axe `heading-order` = 0 |
| BUG-16 — label-content-name-mismatch | **Corrigido** | axe = 0 |
| BUG-17 — “Baixar relatório de erros” | **Não reproduzível no demo** | Sem coleção de erros no localStorage; não retestado |
| BUG-18 — `/onboarding` rota morta | **Corrigido** | Fora do middleware e do robots |
| BUG-19 — canonical/og:image ausentes | **Corrigido** | canonical em todas as 6 páginas públicas; `og:image`; dashboard `noindex, nofollow` |
| BUG-20 — quantidade negativa vira positiva | **Corrigido** | `import.ts:256-258` rejeita negativa com erro |

---

## 13. Falhas abertas

### F-01 — Catálogo causa scroll horizontal em tablets e em 1024px

```
ID: F-01
O que testei: overflow horizontal em 360/768/1280/1440 nas 12 rotas principais e larguras extras (640/769/820/1024) no catálogo.
Passos para reproduzir:
  1. Entrar na demonstração.
  2. Abrir /produtos.
  3. Ajustar a viewport para 768×900 (repetir em 640, 820, 1024).
  4. Medir document.documentElement.scrollWidth - clientWidth.
Esperado: nenhum scroll horizontal (≤ 2px), como nas demais 11 rotas.
Obtido: 131px em 768 (doc 899 vs 768), 130px em 769, 79px em 820 e 141px em 1024 (doc 1.165); 0 em 360/390/900/1280/1440. A tabela em si agora rola dentro do wrapper `overflow-x-auto` (clientWidth 718, scrollWidth 898) — correção aplicada pelo time às 03h40 —, mas o documento continua esticado por um `<span class="sr-only">` com posição absoluta no cabeçalho, que escapa do container de scroll (right=899 em 768; right=1.165 em 1.024). Ao ocultar `.sr-only` via DevTools, o documento volta a 768. Em 640px há um overflow separado de 15px no toolbar de filtros (`div.flex items-center gap-2`, right=655).
Ambiente: Edge 158 headless · 768×900 (e larguras extras) · http://localhost:3900 (build UW-Q-_W57WsPM_q7Zm4pJ)
Severidade: médio (scroll horizontal em tablets e em notebooks de 1024px; não afeta dados)
Evidência: qa-f01-768-final.png; doc 899 / body 768 / main 768; sr-only right=899; tabela right=923 dentro do wrapper; 1024 doc 1.165.
Sugestão (não aplicada): aplicar `relative` (ou `contain: paint`) no wrapper da tabela/Card para conter o `sr-only` absoluto, ou trocar o `sr-only` do `th` por `aria-label`; e revisar o toolbar de filtros em 640px (wrap/min-w-0).
```

### F-02 — UUID válido inexistente em produto/nota responde HTTP 200 (soft 404 residual)

```
ID: F-02
O que testei: status HTTP de /produtos|/notas com ID não-UUID e com UUID válido inexistente.
Passos para reproduzir:
  1. GET /produtos/nao-existe-qa e /notas/nao-existe-qa  -> 404 correto.
  2. GET /produtos/00000000-0000-4000-8000-000000000000  -> 200.
  3. GET /notas/00000000-0000-4000-8000-000000000000     -> 200.
Esperado: HTTP 404 nas quatro URLs.
Obtido: não-UUID devolve 404 (corrigido nesta rodada). UUID válido inexistente devolve 200 com a UI “Produto/Nota não encontrado” renderizada no cliente; não há como o servidor saber a inexistência no demo (localStorage).
Ambiente: Edge 158 headless · 1280×900 · build UW-Q-_W57WsPM_q7Zm4pJ
Severidade: baixo (rotas privadas e já bloqueadas no robots.txt; impacto em monitoramento/cache, não em SEO público)
Evidência: status 404/404/200/200; (2) title "Detalhe do produto · Estoqueia" e h1 "Produto não encontrado"; (3) title "Detalhe da nota · Estoqueia"; `src/app/(app)/produtos/[id]/page.tsx:13,23` e `notas/[id]/page.tsx:13,23` só validam o formato do UUID.
Sugestão (não aplicada): em produção, validar a existência no servidor (consulta ao Supabase) e chamar notFound(); no demo, documentar o soft 404 como limitação do modo.
```

---

## 14. O que não foi testado e por quê

| Item | Por quê |
|---|---|
| Supabase real (auth, RLS, RPCs, Storage, convites) | Sem projeto/credenciais; o modo demo usa localStorage |
| Gemini real (extração de nota por IA) | Sem `GEMINI_API_KEY`; a rota não é exercitada no demo |
| SMTP / e-mail / WhatsApp reais | Sem provedor configurado; o demo não envia |
| Dois tenants em banco real | Depende de Supabase; não há como validar isolamento sem banco |
| Instalação PWA em iOS/Android reais | Só Edge headless em desktop; sem dispositivo |
| Lighthouse / Core Web Vitals de campo | Não executado nesta rodada (**não medido**); sem campo |
| Safari/Firefox | Ambiente só tem Edge/Chromium; sem WebKit/Gecko |
| Câmera/scanner em dispositivo real | Sem aparelho; só `input[capture]` e upload de arquivo |
| Leitor de tela (NVDA/VoiceOver/JAWS) | Não disponível; a11y foi automatizada + teclado |
| Exportação PDF (conteúdo) | O botão foi exercitado; o conteúdo do PDF não foi validado nesta rodada |
| Carga/estresse/concorrência | Fora do escopo; não há teste de k6/JMeter |
| Offline em dispositivo real/rede instável | Fallback testado derrubando o servidor local, não em rede móvel |
| BUG-17 (relatório de erros) | Não reproduzível no demo; sem coleção de erros no localStorage |

---

## 15. Riscos e condições para go-live

1. **Integrações reais não validadas** — Supabase/RLS/RPCs/Storage, Gemini e SMTP são o maior risco residual; o demo não prova isolamento multi-tenant nem idempotência no banco.
2. **F-01 (overflow horizontal)** — catálogo rola horizontalmente em tablets (768/820) e em 1.024px; corrigir antes de vender como responsivo.
3. **F-02 (soft 404 residual)** — só para UUID válido inexistente; impacto baixo, correção recomendada junto com a checagem server-side em produção.
4. **Backlog de segurança aberto** — CSP com `unsafe-inline` (SEC-03), rate limit em memória (SEC-01, mitigado), `xlsx` com advisories high (SEC-07, aceito), `get_invite` anônimo (SEC-08), enumeração de e-mail (SEC-20), cookie de sessão (SEC-23). Nenhum crítico/alto, mas exigem decisão.
5. **Modo demo não é autenticação** — aceita qualquer senha e guarda tudo em localStorage (~55 KB de seed; fotos podem estourar a cota). Não deve ser confundido com o produto real.
6. **Peso do dashboard** — ~1,59 MB de JS decodificado; sem Lighthouse/CWV não há como afirmar conformidade de performance em 3G.
7. **Cobertura de browser/dispositivo** — só Chromium headless; Safari/iOS e leitores de tela não testados.
8. **Operação de deploy** — rebuild de `.next` com `next start` no ar quebra chunks (400). Build e start devem ser atômicos.

**Condições para go-live:** corrigir F-01 e F-02; executar staging com Supabase/Gemini/SMTP reais e dois tenants; validar RLS/RPCs; Lighthouse/CWV em mobile; Safari/iOS e leitor de tela; teste em dispositivo real (câmera/PWA); fechar ou aceitar formalmente o backlog SEC.

---

## 16. Parecer final

**APROVADO COM RESSALVAS — modo demonstração.**

- **Para demonstração comercial:** aprovado. Os 15 fluxos passam, os formulários validam, a acessibilidade automatizada está limpa (0 violações em 19 telas), o PWA/SEO básico funciona, o skip link agora move o foco, e os dois bloqueadores de integridade do relatório anterior (importação e nota duplicada) foram corrigidos e retestados com números.
- **Para go-live:** **NÃO aprovado ainda.** A aprovação depende de testes em **staging com credenciais reais** (Supabase, Gemini, SMTP), validação de RLS e dois tenants, correção de **F-01** e **F-02**, e tratamento formal do backlog de segurança e de performance (Lighthouse/CWV). O modo demo não substitui essas validações.

---

## 17. Scripts e como reproduzir

Diretório: `C:\Users\Joao Vitor\AppData\Local\Temp\opencode\e2e-estoqueia` (Playwright-core + Edge do sistema + axe-core).

```powershell
# 1. Build e servidor (não reconstruir com o servidor no ar)
cd D:\OpenCode\estoqueia
npm run build
npx next start -p 3000

# 2. Testes (em outro terminal)
cd "C:\Users\Joao Vitor\AppData\Local\Temp\opencode\e2e-estoqueia"
$env:BASE_URL = "http://localhost:3000"   # opcional; padrão é 3000

node smoke.js               # 15 fluxos funcionais
node breakpoints.js         # overflow em 360/768/1280/1440
node axe.js                 # axe WCAG A/AA em 8 telas internas
node qa-a11y.js             # axe + best-practice em 19 telas
node invoice-test.js        # nota de exemplo -> revisão -> confirmação
node duplicados.js          # reimportação do mesmo CSV
node auth-test.js           # login, cadastro e recuperação (demo)
node export-test.js         # exportação JSON admin/operador
node operator.js            # abas e /equipe para operador
node operator2.js           # Conta e exportação do operador
node qa-forms.js            # vazio, inválido, duplo envio, regras
node qa-keyboard.js         # skip link, foco, tabs, diálogo
node qa-keyboard2.js        # foco do skip link em carga limpa
node qa-security.js         # CSV injection, cache do SW, permissões
node qa-seo-perf.js         # 404, robots, sitemap, manifest, sw, redirects
node qa-perf2.js            # HTML/JS/CSS e navigation timing (cache frio)
node qa-bugs.js             # regressão BUG-01..06
node qa-seo2.js             # status 404/200, canonical, robots, sitemap, manifest
node qa-404-detail.js       # conteúdo renderizado nas rotas inexistentes
node qa-overflow2.js        # overflow do catálogo em 9 larguras
node qa-overflow3.js        # causa do overflow (sr-only) em 640/768/820/1024
node qa-overflow640.js      # detalhe do overflow de 15px em 640
node qa-invite-check.js     # convite duplicado (toast)
node qa-op-dom.js           # DOM do operador (abas/painéis)
node qa-final2.js           # sem sessão, SPA timing, print de F-01
node qa-offline3.js         # sobe servidor próprio (3910), derruba e testa /offline
```

Observações de execução:
- `qa-offline3.js` sobe o próprio servidor (porta 3910) a partir do snapshot; não precisa do 3000.
- `qa-perf2.js` e `qa-seo-perf.js` devem rodar sozinhos (concorrência de browsers altera timings/estabilidade).
- O snapshot usado no build final foi `C:\Users\Joao Vitor\AppData\Local\Temp\opencode\estoqueia-qa-run3` (build `UW-Q-_W57WsPM_q7Zm4pJ`, porta 3900).

### Ajustes feitos nos scripts (somente testes; produção intocada)

1. `BASE` passou a aceitar `process.env.BASE_URL` (padrão `http://localhost:3000`) para rodar no snapshot isolado.
2. `qa-forms.js`: limpar os campos do login (no demo eles vêm preenchidos); escopo do botão “Entrar” para `form button[type=submit]`; o seletor de produto do diálogo é lista de botões, não `<select>`; erros de convite/alerta aparecem em toast/alerta customizado, não em `p.text-destructive`; label correto “E-mail para alertas”.
3. Nenhum arquivo em `src`, `public` ou migrations foi alterado.

---

## 18. Evidências

Principais artefatos da rodada (diretório temporário):
- `qa-f01-768-final.png` (F-01 no build final)
- `qa-axe.json` (axe após correções, build final), `a11y-log.txt` (axe antes, 02h27)
- `qa-bug01-validacao.png`, `qa-bug01-estrategia.png` (regressão BUG-01)
- `shot-operador-config.png`, `shot-operador-conta.png`
- `shot-dashboard.png`, `shot-produto.png`, `shot-movimentacao.png`, `shot-import-1.png`, `shot-import-2.png`, `shot-mobile.png`
- `shot-nota-revisao.png`, `shot-nota-done.png`
- `docs/evidencias/` contém capturas de rodadas anteriores (dashboard desktop/mobile, importação, nota, conta de operador, offline)

Ferramenta: Edge `158.0.4370.61` headless via Playwright-core `1.56.0`; axe-core `4.10.2`.

---

## 19. Conclusão em uma linha

O Estoqueia está **pronto para demonstração** (15/15 fluxos, 0 violações axe em 19 telas, integridade de importação/nota corrigida) e evoluiu de REPROVADO para **APROVADO COM RESSALVAS (modo demo)**; o **go-live** continua condicionado a staging com credenciais, RLS/dois tenants, Lighthouse/CWV, Safari/iOS e correção de F-01/F-02.
