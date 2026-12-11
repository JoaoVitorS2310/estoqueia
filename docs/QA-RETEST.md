# Reteste de QA — Estoqueia

**Data da rodada:** 11/12/2026, 10h10–10h25
**Projeto:** `D:\OpenCode\estoqueia` — Next.js 15.5.29, React 19.2.0, Tailwind v4, Supabase + Gemini
**Build testado:** produção, **BUILD_ID `QUpMJzZQA5utP_Jhi1D0X`** (gerado em 11/12 10:10:33, após as alterações de código de 09h49–10h02), servido em `http://localhost:3003`
**Ambiente:** Windows 11, Edge 158.0.4370.61 headless, Playwright 1.56.0, axe-core 4.10.2, Node 26.13.1
**Modo:** demonstração (localStorage; sem credenciais Supabase/Gemini/SMTP)
**Escopo:** reteste independente dos 20 achados do `docs/QA-REPORT.md`, responsividade, acessibilidade, regressão e observações novas
**Regra seguida:** nenhum arquivo de aplicação foi alterado. Este relatório é o único artefato entregue; os scripts de teste foram usados apenas durante a rodada e descartados.

> **Nota sobre o build:** o `docs/QA-REPORT.md` foi emitido sobre o build `UW-Q-_W57WsPM_q7Zm4pJ` (03h46). Durante esta rodada o diretório `.next` foi reconstruído (10h10) e passou a ser servido na porta 3000; a porta caiu no meio da rodada e o reteste seguiu em um servidor próprio na porta 3003, a partir do mesmo build final. **Todos os resultados abaixo são do build `QUpMJzZQA5utP_Jhi1D0X`**, recoletados depois de 10h10. Resultados do build anterior foram descartados.

---

## 0. Resumo executivo

| Bloco | Verificações | Passou | Falhou |
|---|---:|---:|---:|
| Achados do QA-REPORT (BUG-01..BUG-20) | 20 | **19 corrigidos** | **1 parcial (BUG-06 → F-02)** |
| Fluxos funcionais (smoke) | 15 | 15 | 0 |
| axe (WCAG + best-practice) | 21 telas | 21 (0 violações) | 0 |
| Responsividade / overflow | 62 | 62 | 0 |
| Console / erros de página | todos os fluxos | 0 erros | 0 |
| Regressões novas | — | — | **0** |

**Parecer desta rodada: APROVADO COM RESSALVAS — modo demonstração.**
Dos 20 achados, 19 estão corrigidos e 1 é parcial (BUG-06, residual F-02, severidade baixa). Não há falha crítica ou alta e não foi observada regressão. **Para go-live a resposta é REPROVADO/NÃO APROVADO** enquanto F-02, a validação com Supabase/Gemini/SMTP reais e o backlog de segurança não forem fechados.

---

## 1. Checklist da rodada

- [x] Links internos, navegação e páginas públicas (smoke de 15 fluxos)
- [x] Formulários dos fluxos testados: criar produto, importar CSV, configurações, convite, nota por foto
- [x] Envio duplo: segunda confirmação da nota 009812 bloqueada sem alterar dados
- [x] Página 404 e status HTTP de rotas dinâmicas (F-02 residual)
- [x] Desktop Edge 1440×900
- [x] Mobile emulado 390×844; retrato 360×800 e paisagem 844×390
- [x] Sem scroll horizontal real de página (medição de `scrollX` e `scrollWidth`)
- [ ] Firefox, Safari/WebKit e dispositivo físico — indisponíveis no ambiente
- [x] axe em 21 telas com tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`
- [x] Teclado: skip link, foco do diálogo, Esc, retorno de foco, tabs
- [x] Contraste medido manualmente (4,68:1; 5,18:1; 17,12:1)
- [ ] Lighthouse / Core Web Vitals — não executado nesta rodada
- [x] Regressão dos 20 achados e dos fluxos principais
- [ ] Supabase real (RLS/RPCs/Storage), Gemini e SMTP — **BLOQUEADO** (sem credenciais)
- [ ] Leitor de tela real (NVDA/VoiceOver/JAWS) — indisponível

---

## 2. Reteste dos 20 achados

Status: **Corrigido** = comportamento esperado comprovado; **Parcial** = corrigido no caso principal, com residual documentado.

| ID | Achado | Esperado | Obtido / evidência | Status |
|---|---|---|---|---|
| BUG-01 | Import sobrescreve produto como "novo" | Duplicata por SKU bloqueada; somar apenas o saldo, sem alterar cadastro | CSV `Café Renomeado QA,CAF-500,...,777,...` → `DUPLICADAS 1`, `PRONTAS PARA IMPORTAR 0`, linha "Já existe"; saldo 42 → **819**; nome, preço (24,90), EAN, categoria e unidade inalterados | **Corrigido** |
| BUG-02 | Nota duplicada duplica estoque | Segunda confirmação bloqueada sem alterar notas/saldo | 2ª confirmação da nota 009812: toast "A nota 009812 já foi lançada para este fornecedor. Confira o histórico antes de lançar de novo."; notas 3 → 3; saldo 812 → 812 | **Corrigido** |
| BUG-03 | Remover foto principal não persiste | `imageUrl=null` e galeria sem a foto após salvar e recarregar | Produto Café: `imageUrl` `/produtos/cafe.svg` → `null`; galeria `["/produtos/cafe.svg"]` → `[]`; recarregou com `null`/`[]` | **Corrigido** |
| BUG-04 | Imagens do seed inexistentes | 6 imagens carregam | 6 SVGs (`cafe`, `agua`, `papel`, `limpeza`, `tech`, `escritorio`): HTTP 200 `image/svg+xml`; `naturalWidth=600` no DOM | **Corrigido** |
| BUG-05 | Offline não hidrata | Rota não visitada abre fallback offline mesmo sem servidor | Servidor próprio derrubado: rota dinâmica não visitada abriu `/offline` com HTTP 200, título "Sem conexão · Estoqueia", links "Tentar novamente" e "Ir para o início"; também renderizou com `_next/static` bloqueado; 0 erros de página | **Corrigido** |
| BUG-06 | Soft 404 em rotas dinâmicas | ID inexistente responde 404 | `/produtos/xyz`, `/notas/xyz`, `/produtos/nao-existe-qa`, `/notas/nao-existe-qa` → **404** com UI de 404; UUID válido inexistente (`00000000-0000-4000-8000-000000000000`) → **200** com UI de não encontrado → residual **F-02** | **Parcial** |
| BUG-07 | Contraste AA | axe `color-contrast` = 0 e textos legíveis | 0 violações de contraste em 21 telas; medidos: texto mudo **4,68:1**, tab inativa **5,18:1**, tab ativa **17,12:1** | **Corrigido** |
| BUG-08 | Inputs de arquivo sem nome | Todos com nome acessível | 5 inputs: 4 com `aria-label` e 1 com `<label for="import-file">`; axe `label` = 0 | **Corrigido** |
| BUG-09 | `aria-controls` órfão nas tabs | Todos os alvos existem e as tabs funcionam | 5 tabs; todos os `aria-controls` apontam para painéis existentes; troca de aba funcional; axe `aria-valid-attr-value` = 0 | **Corrigido** |
| BUG-10 | Foco não retorna do diálogo | Foco preso no diálogo; Esc fecha e devolve o foco | 14 Tabs sem escapar do diálogo (`escaped:false`); Esc fechou; foco voltou ao botão "Nova movimentação" | **Corrigido** |
| BUG-11 | Skip link sem alvo/foco | Primeiro Tab no skip; Enter leva ao `main` com foco | Primeiro foco: `A "Pular para o conteúdo"`; Enter → `MAIN#conteudo`, hash `#conteudo`, `tabindex="-1"`, `scrollY=64` | **Corrigido** |
| BUG-12 | Categoria duplicada "criada" | Duplicata bloqueada com aviso | "Bebidas" repetida → toast "Já existe uma categoria com este nome."; categorias 6 → 6 | **Corrigido** |
| BUG-13 | Operador vê "Equipe" na Conta | Operador sem acesso à equipe | Aba Conta do operador: apenas `Exportar` e `Conta`; 0 links "Equipe"; `/equipe` restrita | **Corrigido** |
| BUG-14 | `th` vazio | Cabeçalho de ações com nome acessível | `th` de ações com `sr-only` "Ações" em Produtos e Notas; axe `empty-table-header` = 0 | **Corrigido** |
| BUG-15 | Ordem de headings | Sem saltos de nível | axe `heading-order` = 0 nas 21 telas | **Corrigido** |
| BUG-16 | Nome acessível do menu da conta | Botões com nome | Trigger do header com `aria-label="Abrir menu da conta"`; trigger lateral nomeado por nome/e-mail; axe `button-name` = 0 | **Corrigido** |
| BUG-17 | CSV de erros do commit não condiz com a UI | Relatório baixado espelha a linha e a mensagem exibidas | Fixture `stock="0"` força erro de commit: UI "Linha 1: O saldo informado é igual ao saldo atual do produto."; CSV `Linha;Erro` / `1;O saldo informado é igual ao saldo atual do produto.`; 0 atualizados | **Corrigido** |
| BUG-18 | `/onboarding` é rota morta | 404 e fora de robots/sitemap | `/onboarding` → 404; ausente em `robots.txt`, `sitemap.xml` e no matcher do middleware | **Corrigido** |
| BUG-19 | Canonical/og:image ausentes | Landing com canonical e og:image; dashboard noindex | Landing: `canonical` e `og:image` presentes; dashboard: `noindex, nofollow`; porém a URL pública está fixada em `http://localhost:3000` (ver F-04) | **Corrigido** |
| BUG-20 | Quantidade negativa vira positiva | Linha negativa rejeitada como erro | CSV com `-5`: mensagem "Quantidade não pode ser negativa.", contador `COM ERRO 1`, linha "Erro", botão Continuar desabilitado; produtos 16 → 16 | **Corrigido** |

**Contagem:** 19 corrigidos, 1 parcial, 0 não reproduzíveis. O BUG-17, que o relatório anterior não havia reproduzido no demo, foi reproduzido com fixture de estado corrompido e está corrigido.

---

## 3. Falhas e observações desta rodada

### F-02 — UUID válido inexistente continua respondendo HTTP 200 (residual do BUG-06)

```
ID: F-02
O que testei: status HTTP das rotas de detalhe de produto e nota com ID inválido e com UUID válido inexistente.
Passos para reproduzir:
  1. GET /produtos/xyz e /notas/xyz.
  2. GET /produtos/nao-existe-qa e /notas/nao-existe-qa.
  3. GET /produtos/00000000-0000-4000-8000-000000000000 e /notas/00000000-0000-4000-8000-000000000000.
Esperado: HTTP 404 nas quatro situações (ID malformado e UUID válido sem registro).
Obtido: passos 1 e 2 devolvem 404 com a UI de página não encontrada; passo 3 devolve 200 com a UI de "não encontrado" renderizada no cliente. O servidor só valida o formato do UUID; no demo não há como saber a inexistência (dados em localStorage).
Ambiente: Edge 158 headless, 1440×900, http://localhost:3003 (build QUpMJzZQA5utP_Jhi1D0X)
Severidade: baixo (rotas privadas, bloqueadas no robots.txt; afeta monitoramento/cache, não SEO público)
Evidência: /produtos/xyz 404, /notas/xyz 404, /produtos/0000... 200, /notas/0000... 200; x-middleware-rewrite: /_not-found nos 404.
```

**Ação sugerida:** em produção, validar a existência no servidor (Supabase) e chamar `notFound()`; no modo demo, documentar como limitação ou validar no cliente antes da resposta.

---

### F-03 — Resposta 404 com cache de 1 ano e título da landing (observação nova)

```
ID: F-03
O que testei: cabeçalhos e metadata da resposta 404.
Passos para reproduzir:
  1. curl -D - http://localhost:3003/produtos/xyz
  2. Inspecionar <title> do HTML retornado.
Esperado: 404 não cacheável por longo prazo e título coerente com o erro.
Obtido: HTTP 404 com x-middleware-rewrite: /_not-found; Cache-Control: s-maxage=31536000 (1 ano); <title> "Estoqueia — estoque sob controle, em qualquer lugar" (título da landing). A UI exibida é a de 404 ("Esta prateleira está vazia").
Ambiente: Edge 158 headless / curl, http://localhost:3003 (build QUpMJzZQA5utP_Jhi1D0X)
Severidade: baixo
Evidência: headers HTTP acima e title capturado no HTML.
```

**Risco:** CDN pode reter o 404 por um ano para uma URL que venha a existir; título incorreto em páginas de erro. **Ação sugerida:** `Cache-Control: no-store` (ou `s-maxage` curto) para o rewrite de 404 e metadata própria de "Página não encontrada".

---

### F-04 — URL pública fixada em `localhost:3000` (condição de deploy)

```
ID: F-04
O que testei: canonical, og:image, Host do robots.txt e sitemap.
Passos para reproduzir:
  1. Abrir / e inspecionar <link rel="canonical"> e <meta property="og:image">.
  2. Abrir /robots.txt e /sitemap.xml.
Esperado: URL pública real do produto.
Obtido: canonical e og:image apontam para http://localhost:3000; robots traz Host: http://localhost:3000 e Sitemap: http://localhost:3000/sitemap.xml, mesmo com o app servido em outra porta. A variável NEXT_PUBLIC_APP_URL não está definida neste ambiente.
Ambiente: Edge 158 headless / curl, http://localhost:3003 (build QUpMJzZQA5utP_Jhi1D0X)
Severidade: baixo (configuração de deploy; não afeta o demo)
Evidência: canonical/og/Host/sitemap capturados acima.
```

**Ação sugerida:** definir `NEXT_PUBLIC_APP_URL` com o domínio de produção antes do build/deploy e validar canonical/robots.

---

## 4. Acessibilidade (axe + teclado + contraste)

**Configuração:** axe-core 4.10.2, `runOnly` por tag: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`.

| Tela | Violações |
|---|---:|
| Landing | 0 |
| Login | 0 |
| Cadastro | 0 |
| Recuperar senha | 0 |
| Ajuda | 0 |
| Privacidade | 0 |
| Termos | 0 |
| Offline | 0 |
| 404 | 0 |
| Dashboard | 0 |
| Produtos | 0 |
| Novo produto | 0 |
| Movimentações | 0 |
| Importar | 0 |
| Notas | 0 |
| Nova nota | 0 |
| Equipe | 0 |
| Configurações | 0 |
| Movimentação (diálogo) | 0 |
| Landing mobile (390×844) | 0 |
| Dashboard mobile (390×844) | 0 |
| **Total** | **0** |

- **Teclado:** skip link é o primeiro Tab e leva a `MAIN#conteudo` com foco; diálogo prende o foco (14 Tabs sem escapar); Esc fecha e devolve o foco; tabs respondem à troca.
- **Contraste medido:** 4,68:1 (texto mudo), 5,18:1 (tab inativa), 17,12:1 (tab ativa) — todos ≥ 4,5:1.
- **Nomes acessíveis:** 5 inputs de arquivo nomeados; trigger do menu da conta com `aria-label`; `th` de ações com `sr-only`.

---

## 5. Responsividade e regressão

**Matriz base:** 14 rotas × 3 larguras (390, 768, 1440) = **42/42 sem overflow de página** (`scrollX=0`, `documentElement.scrollWidth == clientWidth`).

**Complementos no build final:**

| Verificação | Resultado |
|---|---|
| `/produtos` em 640, 768, 820, 1024, 1280 | `scrollX=0` e `docSW=clientWidth` em todas; em 768/820/1024 a tabela rola **dentro** do wrapper (898px), sem esticar o documento |
| 360×800, 390×844 e 844×390 em dashboard, produtos, movimentações, notas e configurações | 15/15 sem overflow |
| Landscape 844×390 (antes com 55px no build antigo) | 0 |

**F-01 do relatório anterior:** **fechado neste build.** O overflow em 768/820/1024 não se reproduz; a correção do `sr-only` absoluto e/ou do wrapper eliminou o scroll do documento. O scroll interno da tabela permanece por design e não afeta a página.

**Smoke funcional (15 fluxos):** landing, entrar na demonstração, dashboard com métricas, lista/busca de produtos, detalhe, criar produto, movimentação de saída, importar CSV, produto importado no catálogo, configurações salvam, convite de equipe, lista de notas, nota por foto, páginas públicas e dashboard mobile — **15/15 OK, 0 erros de console/página**.

---

## 6. Não testado / bloqueado

| Item | Motivo |
|---|---|
| Supabase real (auth, RLS, RPCs, Storage, convites) | Sem projeto/credenciais; demo usa localStorage — **BLOQUEADO** |
| Gemini real (extração de nota) | Sem `GEMINI_API_KEY` — **BLOQUEADO** |
| SMTP / e-mail / WhatsApp reais | Sem provedor configurado — **BLOQUEADO** |
| Dois tenants em banco real | Depende de Supabase — **BLOQUEADO** |
| Firefox, Safari/WebKit, iOS/Android físicos | Só Edge/Chromium headless disponível |
| Leitor de tela (NVDA/VoiceOver/JAWS) | Não disponível; a11y foi automatizada + teclado + contraste |
| Lighthouse / Core Web Vitals | Não executado nesta rodada |
| Câmera/scanner em dispositivo real | Sem aparelho; só upload de arquivo |
| Carga/estresse/concorrência | Fora do escopo |

**Nota de segurança:** o reteste dos 20 achados não substitui o `SECURITY-REPORT.md`; RLS, rate limit e demais itens de segurança continuam dependentes de staging. Nesta rodada foi feito apenas o spot-check de exportação CSV (fórmula neutralizada com apóstrofo) e a restrição de operador (BUG-13), ambos OK.

---

## 7. Veredito

**APROVADO COM RESSALVAS — modo demonstração.**

- **19 dos 20 achados corrigidos** e comprovados no build final; **1 parcial** (BUG-06), com residual **F-02** de severidade baixa.
- **0 regressões novas**; **F-01 fechado** neste build; **0 violações axe** em 21 telas; **0 erros de console** nos fluxos.
- **Go-live: REPROVADO/NÃO APROVADO** até: (1) resolver F-02; (2) validar Supabase/Gemini/SMTP reais e isolamento entre tenants; (3) fechar ou aceitar formalmente o backlog de segurança; (4) rodar Lighthouse/CWV e testes em dispositivo/leitor de tela; (5) configurar `NEXT_PUBLIC_APP_URL` e revisar o cache/título do 404 (F-03/F-04).
