# Estoqueia — entrega final

Data: 21/12/2026 · Autor: CEO (orquestração) · Projeto: `D:\OpenCode\estoqueia`

Este documento consolida o que foi entregue, como rodar, o que foi testado, o que ficou pendente e o parecer final. Ele não substitui os relatórios independentes:

- [`docs/QA-RETEST.md`](QA-RETEST.md) — reteste dos 20 achados do QA.
- [`docs/QA-REPORT.md`](QA-REPORT.md) — primeira rodada de QA (histórico e evidências).
- [`docs/SECURITY-REPORT.md`](SECURITY-REPORT.md) — revisão de segurança e adendo pós-correção.
- [`docs/DEPLOY.md`](DEPLOY.md) — publicação na Vercel, domínio, backup e rollback.
- [`docs/PLAN.md`](PLAN.md) — escopo, gates e critérios de aceite.
- [`docs/DESIGN.md`](DESIGN.md) — identidade visual e design system.

## 1. O que foi entregue

SaaS **Estoqueia**: gestão de estoque multiempresa em pt-BR, mobile-first, pronta para publicar na Vercel.

| Área | Entrega |
|---|---|
| Fundação | Next.js 15.5 (App Router), React 19, TypeScript, Tailwind v4, componentes shadcn/ui sobre Radix, Zod |
| Autenticação | Login, cadastro, recuperação/redefinição de senha, convite por link/e-mail e aceite vinculado ao e-mail |
| Multiempresa | Empresa + papéis Admin/Operador, RLS em todas as tabelas, Storage isolado por empresa |
| Dashboard | Valor em estoque, itens abaixo do mínimo, entradas/saídas, giro por produto, categorias |
| Landing page | Revelações progressivas no scroll, barra de progresso de leitura, preview da dashboard que se monta sozinho na entrada, faixa de benefícios em loop infinito, flutuar suave e respeito a `prefers-reduced-motion`; conteúdo visível sem JS |
| Produtos | CRUD, foto principal + galeria, SKU/EAN, categoria, unidade, custo/preço/margem, validade, histórico, exclusão lógica |
| Movimentações | Entrada, saída, ajuste, perda e devolução com saldo anterior/posterior, filtros e exportação |
| Clientes | Cadastro por empresa com CPF/CNPJ, telefone e e-mail; importação CSV/XLSX/JSON com mapeamento de colunas; histórico completo de compras por cliente (saídas vinculadas) |
| Assistente de IA | Assistente de estoque dentro do módulo IA da Central: responde perguntas sobre produtos, movimentações, notas, clientes e fiados usando **somente os dados da empresa**, com resumo limitado, validação de prompt injection, bloqueio de vazamento de segredo e recusa de temas fora de estoque. Testado: resposta real de estoque baixo, injeção bloqueada e fora de escopo recusado |
| Cadastros auxiliares | **Fornecedores** → "Criar conta a pagar" (vence em 7 dias); **Transportadoras** → "Agendar entrega" (lembrete em 3 dias); **Representantes** → "Definir meta" (plano de vendas no mês); **Localidades** → "Definir prazo" em dias úteis; **Plano de Vendas** → "Registrar resultado" e concluir. Testado: 5/5 ações criaram ou atualizaram registros reais |
| Fisco e Sistema | **CFOP** com ação "Definir como padrão" que atualiza o parâmetro `cfop_saida` nas notas; **Livros fiscais** com "Abrir período" (evita duplicar o mês corrente); **Numerações** com "Usar próximo número" travando a sequência (testado 4822 → 4823); **Parâmetros** e **Parâmetros NF** com "Aplicar" registrando data e status Ativo. Fisco → Entradas/Saídas pré-filtradas e Sistema → E-mail/Backup nas abas corretas |
| Licitações | **Painel agregado** (`/central/licitacoes`) com licitações, em andamento, valor total, saldo de empenhos, prazos próximos e vencidos, e atalhos para os 5 cadastros. **Editais** com link de publicação clicável e ação "Publicar". **Empenhos** com saldo disponível e ação "Registrar uso" (reduz o saldo e liquidava ao zerar). **Pré-pedidos** convertidos em pedidos reais. Testado: edital com link salvo, publicação, uso de R$ 1.000 reduzindo 14.800 → 13.800, pré-pedido convertido |
| Ações de negócio (Faturamento e Finanças) | **Pedido:** "Faturar e baixar estoque" escolhe produto/quantidade, cria movimentação de saída vinculada ao cliente e marca o pedido como Faturado. **Orçamento:** "Converter em pedido" cria um pedido e marca o original como Convertido. **Contas a pagar:** "Pagar" registra a data e o status. **Contas a receber:** "Receber" pode quitar um fiado em aberto junto. Testado: 42 → 39 unidades no estoque, movimentação criada, fiado quitado |
| Relatórios e estatísticas | Páginas analíticas próprias (`/relatorios`, `/estatisticas`), com indicadores **calculados das movimentações, clientes, notas e fiados** — clientes que mais compraram, valor em estoque, fornecedores por valor, margem média, entradas vs. saídas por mês, ticket médio e crescimento. Substituem os atalhos que antes abriam cadastros ou o dashboard |
| Central operacional | **Home do painel**: o cliente entra direto na Central, sem sidebar nem barra inferior. **15 módulos** grandes (2/3/5 colunas, `min-h` 150/180px, ícone em caixa, contadores e contraste AA). **54 opções** em gavetas, todas levando a rotas válidas. **29 tipos de atividade** (22 originais + 7 especializados: cadastro de licitações, editais, empenhos, pré-pedidos, grupos de produtos, numerações, parâmetros e parâmetros NF), cada um com título, descrição do que faz, campos próprios, lista, busca, filtros (todos/em aberto/vencidos/concluídos), resumo (total, em aberto, vencidos), criação/edição/exclusão e **3 registros de teste**. Ferramentas funcionais: **calcular descontos** (6 em cascata), **consulta de preços**, **calculadora** (parser seguro, sem `Function`), **lembretes** e **calendário**. Cadastros isolados por empresa |
| Importação | CSV, XLSX, JSON e planilha compartilhada; mapeamento de colunas, validação linha a linha, duplicados (atualizar/somar/ignorar), relatório de erros |
| Nota fiscal por foto | Extração com Google Gemini no servidor, revisão humana obrigatória com **validade por item**, **busca automática de foto dos produtos** (provedor configurado ou ilustração local), **até 8 páginas/fotos por nota** lidas juntas e consolidadas sem duplicar itens, e atualização de estoque somente após confirmação |
| Configurações | Dados da empresa, alertas, categorias, depósitos opcionais, exportação CSV/PDF/JSON, exclusão de conta (LGPD) |
| PWA | Instalável, manifest, ícones, service worker com cache versionado e página offline estática |
| Qualidade | Typecheck e build verdes, 18 rotas auditadas com axe sem violações, smoke E2E de 15 fluxos |

## 2. Como rodar

```bash
cd D:\OpenCode\estoqueia
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # produção local
```

**Modo demonstração** (sem credenciais): clique em “Entrar na demonstração” na landing ou use `demo@estoqueia.com.br` / `estoqueia123`. Os dados ficam no `localStorage` do navegador, com seed de 16 produtos, 2 notas e movimentações.

**Modo produção** (Supabase): copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL` e `GEMINI_API_KEY`. Aplique as migrations em `supabase/migrations/` na ordem numérica. O passo a passo completo está em `docs/DEPLOY.md`.

## 3. O que foi testado (e como)

- **Build/typecheck:** `npm run typecheck` limpo e `npm run build` verde no commit final.
- **E2E (Playwright + Edge, 1440×900 e 390×844):** landing, login demo, dashboard, catálogo com busca, detalhe, criação de produto, saída, importação CSV, produto importado, configurações, convite de equipe, notas, nota por foto, páginas públicas e navegação mobile — 15/15 com zero erros de console.
- **Acessibilidade:** axe-core (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa e best-practice) em 18 rotas — **0 violações**. Inclui contraste, landmarks, skip link com foco em `main#conteudo`, hierarquia de headings, `th` de ações e nome acessível do menu da conta; 0 também no diálogo de restauração.
- **Integridade de estoque:** nota confirmada duas vezes é bloqueada com mensagem clara; importação com SKU existente e EAN diferente é tratada como duplicada e, na estratégia “Somar”, não altera nome/preço/EAN/categoria/unidade; sinais negativos viram erro de linha; nota sem CNPJ seguida de nota com CNPJ não escapa da deduplicação; advisory lock fecha a corrida de duas confirmações simultâneas.
- **Importação:** CSV, XLSX e JSON; reimportação sem duplicar produto; categoria duplicada bloqueada; teto de 8 MB e 5.000 linhas por arquivo.
- **Notas:** nota de exemplo (saldo +51, 4 movimentações), nota com foto anexada e nota que cria produto novo com foto e histórico; 4 campos de validade na revisão e fotos preenchidas automaticamente.
- **Landing:** 32 blocos com reveal no scroll (4 visíveis no topo → 32 no fim), barra de progresso 0→100%, `reduced-motion` e sem JS com todo o conteúdo visível; axe 0 violações.
- **Exclusão lógica:** produto sai do catálogo, mantém 6 movimentações no histórico.
- **Clientes:** cadastro manual e importação de 2 clientes via CSV com mapeamento de colunas; saída vinculada a cliente aparece no histórico dele (1 compra, total, produtos mais comprados); axe 0 nas 3 telas; sem overflow em 360/390 px.
- **Produtos — alertas de giro:** seções “Perto do vencimento” (até 30 dias, com dias restantes ou vencido) e “Acabando e giro de vendas” (saldo no mínimo, unidades vendidas, dias até vender e selo “Vende rápido / Giro bom / Parado”); botões **Ver acabando**, **Ver esgotados** e **Baixar CSV** com todos os itens (nome, SKU, saldo, mínimo, situação, unidades vendidas, dias e giro); axe 0 e sem overflow em 390/1280 px.
- **Demonstração:** botão “Restaurar demonstração” (Configurações → Conta) volta ao seed e remove dados de teste.
- **Responsivo:** sem rolagem horizontal real em 360, 390, 640, 768, 769, 820, 1024, 1280 e 1440 px nas 9 rotas do app; `documentElement.scrollWidth` igual à viewport no catálogo (F-01 corrigida).
- **Celular (varredura final):** 320/360/390/430 px em 17 rotas — **0 overflow**, **0 imagens quebradas**, **0 erros de console**; gráficos renderizam em 246–316 px (dashboard) e 246 px (histórico do produto); stepper de importação e faixa da landing rolam dentro de seus contêineres; diálogos têm rolagem interna e botões acessíveis. Corrigido o cartão de produto no mobile: a miniatura era um elemento `inline` e o `<img>` esticava para 250 px, espremendo nome, badge e preço — agora é `block` com largura fixa.
- **PWA/offline:** manifest válido, service worker v3 e fallback “Sem conexão” com o servidor desligado; `/offline` abre sem JavaScript.
- **SEO:** `robots.txt` e `sitemap.xml` sem rotas privadas; painel com `noindex`; canonical e Open Graph nas páginas públicas; 404 real para IDs inválidos.
- **Performance (local, mobile 390×844):** LCP 0,95 s na landing, 0,56 s no login, 0,25 s no dashboard; CLS 0 nas páginas públicas.

## 4. O que não foi possível testar

| Item | Motivo | Como fechar |
|---|---|---|
| RLS, RPCs e Storage reais | Sem projeto Supabase/credenciais | Aplicar migrations em staging e rodar o roteiro de dois tenants (`docs/PLAN.md` §7.5) |
| IA real (Gemini) | Sem chave | Configurar `GEMINI_API_KEY` e repetir nota por foto em staging |
| E-mail transacional | Sem provedor | Configurar Resend/SMTP e testar convite e recuperação |
| Câmera física e leitores de tela | Sem dispositivos iOS/Android e NVDA/VoiceOver | Teste manual em aparelho real na homologação |
| Lighthouse autenticado | App protegido por login | Rodar com sessão em staging |

## 5. Pendências e riscos aceitos

- Credenciais de Supabase e Gemini, migrations aplicadas e SMTP são pré-requisitos de publicação.
- Revisão jurídica de termos e política de privacidade pendente (LGPD).
- **F-02 (baixo) — RESOLVIDO:** `/produtos/:id` e `/notas/:id` com UUID válido inexistente agora retornam **404 real** via validação no middleware. O demo registra em cookie os IDs criados pelo usuário, para não gerar 404 falso; IDs fora do formato também retornam 404.
- **SEC-03 (média) — RESOLVIDO:** CSP aplicada em `next.config.ts` e confirmada nos headers (`default-src 'self'`, `script-src 'self' 'unsafe-inline'`, `connect-src` limitado a Supabase, `frame-ancestors 'none'`, `object-src 'none'`). Em produção, revisar domínios finais antes do go-live.
- **SEC-29..33 (baixas):** normalização de número de nota, lost update em `sum`, teto de importação (já aplicado no cliente: 8 MB / 5.000 linhas) e detalhes de `generate_sku`. Registrados no §8 de `docs/SECURITY-REPORT.md`.
- `xlsx@0.18.5` mantido com advisories altos sem correção disponível; a importação limita tamanho, valida linha a linha e não executa macros.
- App autenticado tem CLS de ~0,33 na primeira carga (boot do shell cliente). Páginas públicas ficam em 0. Melhoria futura: renderizar o shell no servidor.

## 6. Parecer final

**APROVADO para o modo demonstração e para seguir ao staging.** O QA independente fechou 19 dos 20 achados (um parcial, BUG-06/F-02) e apontou duas ressalvas: a **F-01** (scroll horizontal no catálogo) foi corrigida na raiz e revalidada em 640/768/769/820/1024 px; a **F-02** (soft 404 para UUID inexistente) permanece como limitação conhecida de baixo impacto. A Segurança revalidou o código final como **APROVADO COM RESSALVAS**: zero achados críticos ou altos, com CSP e itens baixos documentados para o deploy.

**Reteste do QA independente (26/12/2026):** o QA aprovou navegação, renderização, ferramentas, responsividade e console, mas reprovou a "estruturação completa" por encontrar 22 destinos ainda com cadastro genérico e 3 achados médios. Todos os 3 achados foram corrigidos e revalidados: **QA-01** ("Concluir" em Lembretes agora marca `status=done` e mantém o registro), **QA-02** (`?tipo=` desconhecido agora mostra aviso explícito em vez de cair para fornecedores) e **QA-03** (Relatórios e Estatísticas viraram páginas analíticas reais). Também atendidas as ressalvas baixas: Fisco → Entradas/Saídas pré-filtradas, e Configurações → E-mail/Backup abrem as abas "Alertas" e "Exportar". Reteste: 5/5 relatórios, 4/4 estatísticas, lembrete concluído preservado, tipo inválido sinalizado, pré-filtro e aba corretos, axe 0 e scrollX 0 em 390/1280 px, 0 erros de console.

**Aprofundamento priorizado pelo usuário (26/12/2026):** Faturamento e Finanças ganharam ações reais — o QA foi atendido nessa frente. Reteste: pedido #1043 faturado, estoque do Café 500g de 42 para 39 unidades, movimentação "Baixa do Pedido #1043" criada; orçamento convertido em pedido; conta a pagar marcada como paga; conta a receber recebida com fiado de R$ 1.480,00 quitado; 0 erros de console. **Licitações aprovadas em seguida (26/12/2026):** painel agregado no ar; link de edital salvo e clicável; "Publicar edital" funcional; "Registrar uso" em empenho reduziu o saldo de R$ 14.800,00 para R$ 13.800,00; pré-pedido convertido em pedido; axe 0 e scrollX 0 no painel em 390/1280 px; 0 erros de console. **Fisco e Sistema aprovados em seguida (26/12/2026):** CFOP 5600 definido como padrão nas notas, período fiscal aberto sem duplicata, numeração de nota de 4822 para 4823 e parâmetro aplicado com data; axe 0 e scrollX 0 em 390/1280 px, 0 erros de console. **Cadastros auxiliares aprovados por último (26/12/2026):** fornecedor gerou conta a pagar, transportadora gerou lembrete de entrega, representante gerou meta, localidade recebeu prazo de 5 dias úteis e plano de vendas foi concluído com resultado — 5/5 verificados, axe 0 e scrollX 0 em 390/1280 px, 0 erros de console. Com isso, **todas as 29 atividades da central passaram a ter estrutura completa e ação de negócio compatível**, encerrando o achado estrutural do QA independente.

**Rodada central (26/12/2026):** nova estruturação aprovada. Checklist: 15 tiles ✓; 54 opções navegadas sem 404 ✓; `/fiados` (404) corrigido para `/clientes/devedores` ✓; 29/29 tipos de atividade com 3 registros de teste ✓; desconto 100 − 10% = R$ 90,00 ✓; consulta de preços, calculadora 2+2, lembretes e calendário (navegar/fechar) ✓; bug do overlay da gaveta que bloqueava as ferramentas corrigido ✓; axe 0 e scrollX 0 em 390/1280 px ✓; 0 erros de console ✓; typecheck e build limpos. Nenhuma chave, segredo, rota de API nova nem mudança de RLS nesta rodada; a calculadora passou a usar parser recursivo restrito, sem `Function(...)`. Evidências: `docs/evidencias/rodada3/22-central-nova-mobile.png` e `23-edital-mobile.png`.

**Rodada de automação (21/12/2026):** assistente de IA na Central respondendo com dados reais (estoque baixo), com prompt injection bloqueado e tema fora de escopo recusado; F-02 corrigido com 404 real e CSP confirmada nos headers. Pendências restantes para produção: credenciais reais, migrations, dois tenants, Lighthouse autenticado, SMTP e revisão jurídica.
**Go-live em produção: pendente de staging**, condicionado a credenciais reais, migrations, teste de dois tenants, Gemini/SMTP, Lighthouse autenticado, CSP e revisão jurídica — exatamente os portões de `docs/DEPLOY.md`.