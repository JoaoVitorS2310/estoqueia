# Estoqueia — Plano de Projeto e Escopo do MVP

**Versão:** 1.0 · **Status:** implementado (MVP) com pendências de validação em produção · **Atualizado em:** 11/12/2026
**Produto:** Estoqueia — gestão de estoque multiempresa, pt-BR, mobile-first
**Responsável:** PM · **Aprovação final:** Product Owner (usuário)

> **Status da entrega (11/12/2026):** código implementado em `D:\OpenCode\estoqueia`, `npm run typecheck` e `npm run build` limpos, modo demonstração validado por smoke E2E. Relatórios em `docs/QA-REPORT.md` e `docs/SECURITY-REPORT.md`; publicação em `docs/DEPLOY.md`; visão geral em `README.md`.
> **Bloqueado para go-live:** validação ponta a ponta com Supabase e Gemini reais, revisão jurídica das políticas e aceite do Product Owner.


> Este documento define objetivo, escopo, critérios de aceite, riscos e sequência de trabalho. Não define preço, prazo comercial nem garantia.

---

## 1. Briefing

### 1.1 Objetivo

Centralizar o controle de estoque de pequenas e médias empresas em um SaaS simples e mobile-first, com três formas de entrada: cadastro/edição de produtos, importação de planilhas e leitura de nota fiscal por foto com revisão humana.

O problema que o produto resolve: planilhas dispersas, saldo desatualizado, retrabalho de digitação e pouca visibilidade de ruptura.

O MVP é considerado bem-sucedido quando:

- Pode ser avaliado sem nenhuma credencial, pelo Modo Demonstração local.
- Opera ponta a ponta em produção, com isolamento rígido por empresa.
- Permite entrada em lote com prévia e relatório de erros.
- Usa IA para acelerar a nota fiscal, mas nunca grava estoque sem revisão e confirmação humana.
- Entrega base operacional confiável: PWA, acessível, responsivo e com trilha de LGPD.

### 1.2 Público e papéis

| Papel | Quem é | O que pode fazer |
|---|---|---|
| **Admin** | Dono, sócio ou gestor da empresa | Tudo: configurações, equipe, importação, notas, produtos, movimentações, exportações e exclusão de dados. |
| **Operador** | Funcionário do estoque, balcão ou retaguarda | Rotina: dashboard, produtos (criar/editar), movimentações, importação e revisão de notas. Sem configurações, equipe ou exclusão da empresa. |
| **Avaliador** | Potencial cliente ou convidado | Explora o produto no Modo Demonstração, sem cadastro e sem credenciais. Não é um papel de produção. |

Público: pequenas e médias empresas com estoque físico — comércio, distribuição, lojas e serviços com peças ou insumos. Uso principal em celular, no balcão ou no estoque; desktop para gestão e importação. Idioma pt-BR, moeda BRL.

### 1.3 Decisões fechadas

| Decisão | Implicação no plano |
|---|---|
| Next.js App Router + TypeScript | Server Components para leitura; ilhas client para interação; rotas server para operações privilegiadas. |
| Tailwind + shadcn/ui | Design system proprietário sobre componentes acessíveis; tokens próprios, sem identidade de terceiros. |
| Supabase (Postgres, Auth, Storage) | RLS por empresa em todas as tabelas; storage privado por empresa; Auth SSR por cookies. |
| IA Google Gemini somente no servidor | Nenhuma chave no bundle cliente; extração via rota autenticada, com revisão humana. |
| Vercel | Deploy de produção e previews; rotas serverless com limites de execução documentados. |
| Identidade visual criada do zero | Logo, paleta, tipografia, tom de voz e assets entregues antes do polimento final. |
| Dois modos de operação | **Produção** (Supabase, RLS, Gemini server) e **Demonstração** (localStorage, sem credenciais e sem chamadas externas). |
| Sem credenciais hoje | O Modo Demonstração é requisito de primeira classe, não um extra; a avaliação não pode depender de Supabase ou Gemini. |

### 1.4 Premissas e pendências

| ID | Premissa / pendência | Impacto se mudar |
|---|---|---|
| P-01 | **“Planilha compartilhada”** será tratada como importação única, somente leitura, a partir de link público (Google Sheets publicado ou link direto de arquivo). Sem OAuth e sem sincronização contínua. **Confirmar com o usuário antes da fase 3.** | Se a intenção for sincronização bidirecional, vira change request e não cabe no MVP. |
| P-02 | Limite inicial de importação: 5 MB e 5.000 linhas por arquivo, configurável por ambiente. | Ajustar limites e mensagens; processamento server-side fica pós-MVP. |
| P-03 | Nota fiscal no MVP é **imagem** (JPG, PNG ou WebP). PDF de nota fica fora do MVP. | Inclui nova etapa de parsing de PDF e aumenta o risco de extração. |
| P-04 | Convites e recuperação de senha dependem de SMTP configurado; haverá fallback de link copiável para o Admin. | Sem SMTP, o convite precisa ser entregue manualmente. |
| P-05 | Sem analytics de marketing, anúncios ou cookies não essenciais no MVP. | Exigiria consentimento e revisão de LGPD. |
| P-06 | pt-BR e BRL fixos; timezone padrão America/Sao_Paulo, configurável por empresa. | Multi-idioma/moeda fica pós-MVP. |
| P-07 | Dados do Modo Demonstração são fictícios e vivem apenas no navegador. | Não servem como base real nem migram para produção. |
| P-08 | PDF e CSV são gerados no cliente, a partir dos dados já filtrados, para funcionar igual nos dois modos. | Relatórios muito grandes podem exigir geração no servidor no futuro. |
| P-09 | Política de privacidade e termos passam por revisão jurídica externa antes do lançamento público. | Sem parecer, o go-live fica bloqueado. |
| P-10 | Prazo comercial e orçamento não foram definidos. Este plano sequencia por dependência, sem estimar datas ou valores. | Não transformar fases e gates em compromisso de data; qualquer previsão exige definição à parte. |

### 1.5 Páginas e conteúdo

| Área | Páginas | Conteúdo principal |
|---|---|---|
| Pública | `/` | Proposta de valor, benefícios, como funciona, CTA “Testar demonstração” e “Entrar”. Sem depoimentos ou números inventados. |
| Conta | `/login`, `/cadastro`, `/recuperar-senha` | Autenticação; cadastro com aceite de termos e privacidade; recuperação por e-mail. |
| Demonstração | `/demo` | Entrada direta, aviso de dados fictícios, alternância Admin/Operador, reset. |
| Onboarding | `/onboarding` | Criação da primeira empresa (nome e segmento opcional). |
| App | `/app/dashboard` | KPIs, gráfico de 30 dias, baixo estoque, últimas movimentações e atalhos. |
| App | `/app/produtos`, `/app/produtos/[id]` | Lista, busca, filtros, cadastro/edição, foto, saldo e histórico do produto. |
| App | `/app/movimentacoes` | Histórico, filtros e registro de entrada, saída e ajuste. |
| App | `/app/importar` | Upload ou link, mapeamento, prévia, resultado e relatório de erros. |
| App | `/app/notas`, `/app/notas/nova`, `/app/notas/[id]` | Captura da foto, extração, revisão, confirmação e consulta. |
| App | `/app/alertas` | Itens abaixo do estoque mínimo. |
| App | `/app/relatorios` | Exportação CSV e PDF com filtros. |
| App | `/app/configuracoes` | Dados da empresa, alertas, zona de perigo e reset da demonstração. |
| App | `/app/equipe` | Membros, convites e papéis. |
| Legal | `/privacidade`, `/termos` | Versões públicas, com data e histórico de versão. |
| Sistema | `404`, `erro`, `offline` | Estados de exceção claros, sem vazar detalhes técnicos. |

Conteúdo: textos e microcopy por `ux-ui`, com aprovação do Product Owner; dados da empresa são fornecidos no onboarding; textos legais têm revisão jurídica externa; seed e materiais da demo são fictícios, criados pelo time.

### 1.6 Integrações

| Integração | Uso | Observações |
|---|---|---|
| Supabase Auth / Postgres / Storage | Produção | RLS por empresa, storage privado, sessão SSR por cookies. |
| Google Gemini API | Extração de nota fiscal | Apenas no servidor; modelo configurável por ambiente; revisão humana obrigatória. |
| Vercel | Hospedagem e previews | Rotas serverless; limites de tempo documentados. |
| SMTP | Convites e recuperação de senha | Provedor a definir; fallback de link copiável. |
| Link público de planilha | Importação | Somente leitura, sem OAuth; sujeito a P-01. |
| Fora do MVP | Billing, fiscal, WhatsApp, analytics | Ver seção 3. |

---

## 2. Escopo do MVP

### 2.1 Arquitetura e modos

- **Modo Produção:** Next.js na Vercel, Supabase para Auth/Postgres/Storage, RLS por empresa e rotas server para IA, importação por link, convites e operações privilegiadas. Chaves de serviço nunca chegam ao cliente.
- **Modo Demonstração:** mesma UI, com um contrato único de dados e implementação em `localStorage`; seed fictício, aviso permanente, reset e **zero chamadas** a Supabase, Gemini ou SMTP. Fotos são comprimidas e limitadas para não estourar a cota.
- **Resolução de modo:** demo explícito (`NEXT_PUBLIC_DEMO_MODE=true`) ou ausência de credenciais em ambiente local. Em produção sem credenciais, o app falha de forma visível e segura — nunca cai silenciosamente em demo nem mistura dados.
- **Fonte da verdade do estoque:** livro-razão de movimentações. Saldo é derivado; não existe edição direta de quantidade. Correções geram ajuste, não exclusão de histórico.
- **Multi-tenant:** todas as tabelas de negócio carregam `company_id`; unicidade de SKU/EAN é por empresa; storage usa caminho prefixado pela empresa; funções de membership/admin e políticas deny-by-default.
- **Storage e consultas:** buckets privados com URLs assinadas de curta duração; views expostas usam `security_invoker` ou RPC com checagem de membership, para não furar a RLS.
- **IA:** foto → rota autenticada no servidor → extração estruturada → tela de revisão → confirmação transacional. Falha da IA nunca impede o registro manual.
- **PWA:** instalável, com shell e página offline; nenhum HTML autenticado ou dado de empresa é cacheado.
- **Qualidade:** uma única suíte de critérios de aceite (seção 4) vale para os dois modos, com exceções registradas na matriz de paridade.

### 2.2 Como ler o backlog

Cada entrega é uma tarefa pequena, com responsável, dependência e critério de aceite. `[ ]` = pendente. Quando houver dois papéis, o primeiro é o dono da tarefa e o segundo apoia. A ordem de execução está na seção 7; a ordem abaixo é por domínio. O estado real da execução está consolidado em **2.2.1** — os checkboxes abaixo preservam o planejamento original e não são atualizados um a um.

**Regra de paridade:** toda funcionalidade de UI deve funcionar nos dois modos, salvo exceção explícita (e-mail real, IA real, autenticação real). A auditoria final é a tarefa `DEMO-05`.

### 2.2.1 Status de execução (11/12/2026)

**Entregue e validado no Modo Demonstração:** UI-01 a UI-06, MT-01 a MT-04 e MT-07, DEMO-01 a DEMO-05, PRD-01 a PRD-05, MOV-01 a MOV-03, DASH-01 a DASH-04, IMP-01 a IMP-03 e IMP-06, NF-01 a NF-07 (com fallback manual), CFG-01 a CFG-05, EQ-01 a EQ-04, LGPD-02 a LGPD-06, PWA-01 a PWA-03, PLAT-02 e SEC-01/SEC-02 (revisão independente em `docs/SECURITY-REPORT.md`).

**Entregue, com validação pendente de ambiente real:** MT-05 (suíte de isolamento entre dois tenants), MOV-04 (concorrência), IMP-04 (planilha pública), IMP-05 (fixtures de arquivos grandes/maliciosos), PLAT-03/PLAT-04 (projetos Supabase/Vercel, domínio e monitoramento), EQ-05 (envio real de e-mail) e QA-03 (staging com dois tenants).

**Não entregue nesta rodada:** MT-06 (log de auditoria dedicado; o MVP registra movimentações e convites, sem trilha append-only), PLAT-01 (repositório Git e CI), SEC-03 (runbook de incidente), PWA-04 e QA-04 em iOS/Safari e Android/Chrome reais, LGPD-01 (mapa de dados formal), LGPD-07 (revisão jurídica) e QA-05 (sign-off de release, depende dos itens anteriores).

### 2.3 Identidade visual e design system

- [ ] **UI-01** · Direções visuais, logo, paleta, tipografia e tom de voz; aprovação do Product Owner · `ux-ui` · dep: — · aceite: CA-17
- [ ] **UI-02** · Tokens de cor/espaço/tipografia e tema shadcn/Tailwind · `ux-ui`, `frontend` · dep: UI-01 · aceite: CA-17
- [ ] **UI-03** · Wireframes e protótipo navegável mobile-first dos fluxos críticos · `ux-ui` · dep: UI-01 · aceite: CA-17
- [ ] **UI-04** · Biblioteca de padrões: navegação, formulários, tabelas, estados vazio/carregando/erro · `ux-ui`, `frontend` · dep: UI-02 · aceite: CA-16, CA-17
- [ ] **UI-05** · Especificação de acessibilidade, contraste e responsividade (360/768/1280) · `ux-ui`, `qa` · dep: UI-04 · aceite: CA-16
- [ ] **UI-06** · Assets finais: favicon, ícones PWA, imagem social e versões monocromáticas · `ux-ui` · dep: UI-01 · aceite: CA-15, CA-17

### 2.4 Multi-tenant, autenticação e RLS

- [ ] **MT-01** · Modelo de dados e migrations: empresas, vínculos, produtos, movimentações, notas/itens, importações, convites, configurações e auditoria, com índices por empresa · `backend` · dep: — · aceite: CA-04
- [ ] **MT-02** · RLS deny-by-default, funções de membership/admin e políticas de storage privado por empresa · `backend`, `security` · dep: MT-01 · aceite: CA-04
- [ ] **MT-03** · Auth SSR: cadastro, login, logout, recuperação de senha e onboarding que cria empresa + Admin · `backend`, `frontend` · dep: MT-01 · aceite: CA-05
- [ ] **MT-04** · Proteção de rotas, renovação de sessão, troca de empresa e invalidação de dados ao trocar · `frontend`, `backend` · dep: MT-02, MT-03 · aceite: CA-21
- [ ] **MT-05** · Suíte automatizada de isolamento: duas empresas, todos os papéis, SELECT/INSERT/UPDATE/DELETE e storage · `security`, `qa` · dep: MT-02 · aceite: CA-04
- [ ] **MT-06** · Auditoria append-only: convites, papéis, exclusões, importações, notas e exportações; consulta pelo Admin · `backend`, `security` · dep: MT-01 · aceite: CA-23
- [ ] **MT-07** · Helpers de autorização no servidor e validação de entrada (schemas por operação) · `backend`, `security` · dep: MT-02 · aceite: CA-05, CA-19

### 2.5 Modo Demonstração

- [ ] **DEMO-01** · Contrato único de dados e implementação `localStorage`, com a mesma interface usada pela UI · `frontend` · dep: UI-02 · aceite: CA-01, CA-03
- [ ] **DEMO-02** · Seed fictício realista (produtos, movimentações, alertas, nota), seletor Admin/Operador e reset · `frontend`, `ux-ui` · dep: DEMO-01 · aceite: CA-01, CA-02
- [ ] **DEMO-03** · Resolução de modo, banner permanente, bloqueio de chamadas externas e falha segura em produção sem chaves · `frontend`, `security` · dep: DEMO-01 · aceite: CA-01, CA-03
- [ ] **DEMO-04** · Versionamento do estado demo, tratamento de cota e mensagens de erro; reset restaura o seed · `frontend` · dep: DEMO-01 · aceite: CA-02
- [ ] **DEMO-05** · Matriz de paridade demo × produção e E2E do roteiro de avaliação · `qa`, `frontend` · dep: DEMO-02, DEMO-03 · aceite: CA-02, CA-03

### 2.6 Plataforma, ambientes e operação

- [ ] **PLAT-01** · Repositório, padrões de código e CI com lint, typecheck, testes e build · `devops` · dep: — · aceite: CA-18
- [ ] **PLAT-02** · Validação de variáveis de ambiente, `.env.example` e separação estrita server/client · `devops`, `security` · dep: PLAT-01 · aceite: CA-19
- [ ] **PLAT-03** · Projetos Supabase e Vercel (staging e produção), migrations, seed e rotina de backup/restauração · `devops` · dep: PLAT-01 · aceite: CA-18, CA-22
- [ ] **PLAT-04** · Domínio, previews, headers de segurança, monitoramento de erros e alertas operacionais · `devops`, `security` · dep: PLAT-02, PLAT-03 · aceite: CA-18, CA-22

### 2.7 Produtos

- [ ] **PRD-01** · Modelo, CRUD, validação e permissões de produtos (SKU/EAN, unidade, categoria, custo, preço, mínimo, ativo) · `backend` · dep: MT-02, MT-07 · aceite: CA-10
- [ ] **PRD-02** · Lista, busca, filtros, paginação e estados vazio/carregando/erro · `frontend` · dep: PRD-01, UI-04 · aceite: CA-10, CA-16
- [ ] **PRD-03** · Foto do produto: compressão no cliente, upload privado, troca e remoção com política de storage · `frontend`, `backend`, `security` · dep: PRD-01, MT-02 · aceite: CA-10
- [ ] **PRD-04** · Leitura de código de barras no celular, preenchendo EAN, com entrada manual como fallback · `frontend` · dep: PRD-02 · aceite: CA-10
- [ ] **PRD-05** · Unicidade de SKU/EAN por empresa e tratamento claro de conflito na UI e na importação · `backend` · dep: PRD-01 · aceite: CA-10

### 2.8 Movimentações

- [ ] **MOV-01** · Livro-razão transacional de entrada/saída/ajuste, view de saldo e índices de consulta · `backend` · dep: PRD-01 · aceite: CA-09
- [ ] **MOV-02** · UI de entrada, saída e ajuste com validação, resumo do impacto e confirmação · `frontend` · dep: MOV-01, PRD-02 · aceite: CA-09
- [ ] **MOV-03** · Histórico com filtros, detalhe e exportação CSV · `frontend`, `backend` · dep: MOV-01 · aceite: CA-09, CA-12
- [ ] **MOV-04** · Testes de consistência, concorrência e correção via ajuste (sem apagar histórico) · `backend`, `qa` · dep: MOV-01 · aceite: CA-09

### 2.9 Dashboard

- [ ] **DASH-01** · Consultas agregadas: SKUs ativos, valor a custo, abaixo do mínimo, movimentações em 30 dias e série diária · `backend` · dep: PRD-01, MOV-01 · aceite: CA-11
- [ ] **DASH-02** · Cards, gráfico de entradas/saídas, últimas movimentações e atalhos · `frontend`, `ux-ui` · dep: DASH-01, UI-04 · aceite: CA-11
- [ ] **DASH-03** · Estados vazio/carregando/erro, responsivo e orçamento de performance · `frontend` · dep: DASH-02 · aceite: CA-11, CA-16
- [ ] **DASH-04** · Lista e badge de estoque baixo, com navegação para o produto e atualização após movimentação · `frontend`, `backend` · dep: DASH-01 · aceite: CA-20

### 2.10 Importação de arquivos e planilha compartilhada

- [ ] **IMP-01** · Parser de CSV/XLSX/JSON em worker, sem avaliar fórmulas, + modelo de planilha para download · `frontend` · dep: PRD-01 · aceite: CA-06
- [ ] **IMP-02** · Mapeamento de colunas, prévia, validação linha a linha e detecção de duplicidade · `frontend` · dep: IMP-01 · aceite: CA-06
- [ ] **IMP-03** · Importação em lotes idempotente, criação de produtos e saldo inicial como movimentação, com relatório de erros baixável · `backend`, `frontend` · dep: IMP-02, MOV-01 · aceite: CA-06
- [ ] **IMP-04** · Importação por link público de planilha, baixada no servidor, com bloqueio de IP privado, limite de tamanho, timeout e redirects controlados (premissa P-01) · `backend`, `security` · dep: IMP-03, PLAT-02 · aceite: CA-07
- [ ] **IMP-05** · Fixtures de arquivos grandes, inválidos, duplicados e maliciosos; mensagens e limites testados · `qa`, `security` · dep: IMP-03, IMP-04 · aceite: CA-06, CA-07
- [ ] **IMP-06** · Paridade do fluxo no Modo Demonstração, incluindo relatório de erros · `frontend` · dep: IMP-03 · aceite: CA-02

### 2.11 Nota fiscal por foto com IA e revisão

- [ ] **NF-01** · Captura/upload, compressão, validação de tipo/tamanho e armazenamento privado da imagem · `frontend`, `backend`, `security` · dep: PRD-01, MT-02 · aceite: CA-08
- [ ] **NF-02** · Rota server autenticada para o Gemini, com schema estruturado, timeout, retry e rate limit · `backend`, `security` · dep: NF-01, PLAT-02 · aceite: CA-19
- [ ] **NF-03** · Prompt versionado, normalização de CNPJ/datas/valores, validação de totais e marcação de campos incertos · `backend` · dep: NF-02 · aceite: CA-08, CA-09
- [ ] **NF-04** · Tela de revisão lado a lado, campos editáveis, destaque de inconsistências e vínculo/criação de produto · `ux-ui`, `frontend` · dep: NF-03, PRD-02 · aceite: CA-08
- [ ] **NF-05** · Confirmação transacional: nota + itens + entradas, tudo ou nada, com chave de idempotência · `backend` · dep: NF-04, MOV-01 · aceite: CA-08, CA-09
- [ ] **NF-06** · Detecção de nota duplicada (CNPJ + número + data) e fallback de digitação manual sem IA · `backend`, `frontend` · dep: NF-03 · aceite: CA-08
- [ ] **NF-07** · Fluxo no Modo Demonstração com revisão manual e amostra explicitamente rotulada, sem chamada externa · `frontend` · dep: NF-04, DEMO-03 · aceite: CA-02, CA-19

### 2.12 Configurações, alertas, exportação e PDF

- [ ] **CFG-01** · Dados da empresa e preferências: nome, documento, timezone e limite global de alerta · `frontend`, `backend` · dep: MT-03 · aceite: CA-12
- [ ] **CFG-02** · Motor de alertas in-app de estoque mínimo, global e por produto, sem duplicidade · `backend`, `frontend` · dep: PRD-01, CFG-01 · aceite: CA-20
- [ ] **CFG-03** · Exportação CSV de produtos e movimentações com filtros e proteção contra injeção de fórmulas · `frontend`, `backend` · dep: MOV-03 · aceite: CA-12
- [ ] **CFG-04** · PDF de inventário gerado sob demanda no cliente, com cabeçalho, período, filtros, totais e data · `frontend` · dep: CFG-03 · aceite: CA-12
- [ ] **CFG-05** · Zona de perigo: reset da demo (somente no demo), exportação e exclusão de dados (produção), com confirmação e auditoria · `frontend`, `backend`, `security` · dep: MT-06, LGPD-05 · aceite: CA-12, CA-14, CA-23

### 2.13 Equipe e convites

- [ ] **EQ-01** · Convite no servidor com token hasheado, expiração, envio por e-mail e link copiável de fallback · `backend`, `security` · dep: MT-03, MT-07 · aceite: CA-13
- [ ] **EQ-02** · Aceite do convite, criação/vínculo de conta e validação do e-mail convidado · `backend`, `frontend` · dep: EQ-01 · aceite: CA-13
- [ ] **EQ-03** · Gestão de membros: listar, trocar papel, remover e proteger o último Admin · `frontend`, `backend` · dep: EQ-02, MT-02 · aceite: CA-13
- [ ] **EQ-04** · Matriz de permissões Admin/Operador aplicada em UI, servidor e RLS · `backend`, `frontend`, `security` · dep: EQ-03 · aceite: CA-05, CA-13
- [ ] **EQ-05** · SMTP para convites e recuperação de senha; teste de entrega e mensagens de falha · `devops`, `backend` · dep: EQ-01, PLAT-02 · aceite: CA-13

**Matriz de permissões (referência para EQ-04):**

| Ação | Admin | Operador |
|---|---|---|
| Dashboard, alertas e própria conta | Sim | Sim |
| Produtos: ver, criar e editar | Sim | Sim |
| Produtos: excluir/inativar | Sim | Não |
| Movimentações: registrar e consultar | Sim | Sim |
| Importação de arquivos e link | Sim | Sim |
| Notas: enviar, revisar e confirmar | Sim | Sim |
| Exportar produtos/movimentos e PDF | Sim | Sim |
| Configurações da empresa e alertas | Sim | Não |
| Equipe, convites e papéis | Sim | Não |
| Auditoria e exportação LGPD | Sim | Não |
| Exclusão de dados da empresa | Sim | Não |

### 2.14 LGPD e privacidade

- [ ] **LGPD-01** · Mapa de dados, finalidades, retenção, subprocessores, transferência internacional e bases legais documentados · `security` · dep: — · aceite: CA-14
- [ ] **LGPD-02** · Política de privacidade e termos versionados, páginas públicas e histórico de versão · `ux-ui`, `frontend` · dep: LGPD-01, UI-02 · aceite: CA-14
- [ ] **LGPD-03** · Consentimento no cadastro com registro de versão, data e usuário · `backend`, `frontend` · dep: MT-03, LGPD-02 · aceite: CA-14
- [ ] **LGPD-04** · Exportação dos dados da empresa em JSON, restrita ao Admin · `backend` · dep: MT-02 · aceite: CA-14
- [ ] **LGPD-05** · Exclusão de conta/empresa com confirmação forte, limpeza de storage e registro de auditoria · `backend`, `security` · dep: MT-06, LGPD-04 · aceite: CA-14
- [ ] **LGPD-06** · Aviso de uso da IA, retenção e exclusão de imagens de nota; diretriz de minimização de dados · `security`, `backend` · dep: NF-02, LGPD-01 · aceite: CA-14
- [ ] **LGPD-07** · Revisão jurídica externa da política, termos e fluxo de exclusão · `security` (coordena) · dep: LGPD-02, LGPD-05 · aceite: CA-14

### 2.15 PWA

- [ ] **PWA-01** · Manifest, ícones, tema, nome curto e experiência de instalação · `frontend` · dep: UI-06 · aceite: CA-15
- [ ] **PWA-02** · Service worker com cache apenas de estáticos/shell; nenhum HTML autenticado ou dado de empresa em cache · `frontend`, `security` · dep: PWA-01, MT-04 · aceite: CA-15
- [ ] **PWA-03** · Página offline, tratamento de reconexão e aviso de nova versão sem quebrar sessão · `frontend` · dep: PWA-02 · aceite: CA-15
- [ ] **PWA-04** · Testes de instalação e atualização em iOS/Safari e Android/Chrome, além de auditoria PWA · `qa` · dep: PWA-03 · aceite: CA-15

### 2.16 Segurança transversal

- [ ] **SEC-01** · Modelo de ameaças e checklist cobrindo auth, tenant, upload, IA, links e exportações · `security` · dep: MT-01, NF-01 · aceite: CA-04, CA-19
- [ ] **SEC-02** · Hardening: CSP/headers, rate limit, validação de upload, proteção SSRF e varredura de dependências/segredos no CI · `security`, `backend`, `devops` · dep: PLAT-02, NF-02, IMP-04 · aceite: CA-07, CA-19
- [ ] **SEC-03** · Runbook de incidente e de vazamento de dados, com papéis, comunicação e contenção · `security`, `devops` · dep: LGPD-01, PLAT-04 · aceite: CA-14, CA-22

### 2.17 Qualidade e testes

- [ ] **QA-01** · Estratégia de testes, matriz de cobertura e fixtures (produtos, arquivos, notas sintéticas, dois tenants) · `qa` · dep: UI-03 · aceite: CA-18
- [ ] **QA-02** · E2E do roteiro de demonstração, incluindo reload, reset e ausência de chamadas externas · `qa`, `frontend` · dep: DEMO-05 · aceite: CA-01, CA-02, CA-03
- [ ] **QA-03** · E2E de produção em staging: dois tenants, Admin/Operador, importação, nota e exportação · `qa`, `backend` · dep: EQ-02, IMP-03, NF-05 · aceite: CA-04, CA-05, CA-21
- [ ] **QA-04** · Acessibilidade, responsividade e cross-browser (iOS Safari, Android Chrome, desktop) · `qa`, `ux-ui` · dep: UI-04, PWA-03 · aceite: CA-15, CA-16
- [ ] **QA-05** · Regressão, evidências de aceite e sign-off de release · `qa` · dep: G1–G6 · aceite: CA-18

---

## 3. Fora de escopo (explícito)

| Item | Decisão |
|---|---|
| Billing, assinaturas, planos, trial, cobrança e paywall | Fora do MVP. Nenhuma tela ou integração de pagamento. |
| Emissão fiscal (NF-e/NFC-e/CF-e), SEFAZ, assinatura digital | Fora. O produto lê uma nota recebida; não emite nem transmite documento fiscal. |
| Integração fiscal, contábil ou ERP | Fora. Sem exportação para sistema fiscal. |
| App nativo iOS/Android | Fora. A entrega mobile é PWA instalável. |
| WhatsApp real (API oficial, bot, disparo, importação de conversas) | Fora enquanto não houver provedor configurado. Nenhuma automação ou integração não oficial. |
| Sincronização bidirecional de planilhas, OAuth Google/Microsoft, importação agendada | Fora. Apenas importação única de link público ou arquivo. |
| Escrita offline e fila de sincronização | Fora. Offline cobre shell e página de indisponibilidade; não cobre lançamentos. |
| IA preditiva, recomendações de compra, chatbot ou agente | Fora. IA apenas para extração de nota. |
| Tempo real colaborativo e notificações push | Fora. Alertas são in-app. |
| BI, relatórios personalizados e dashboards configuráveis | Fora. Dashboard e relatórios padrão apenas. |
| Integração com e-commerce, PDV, marketplace ou hardware dedicado | Fora. |
| Multi-idioma, multi-moeda e tema escuro | Fora. pt-BR e BRL. |
| SSO, MFA e certificações SOC 2/ISO | Fora do MVP; recomendar como evolução. |
| Migração de dados legados além da importação | Fora. |
| Analytics de marketing, anúncios e cookies não essenciais | Fora. |
| SLA, preço, prazo comercial e garantia | Não definidos neste documento e não devem ser inferidos dele. |

---

## 4. Critérios de aceite

### 4.1 Rastreabilidade com o briefing

| Objetivo do briefing | Onde é entregue | Critérios |
|---|---|---|
| Avaliar sem credenciais | Demo, UI, Plataforma | CA-01, CA-02, CA-03 |
| Isolar empresas e papéis | Multi-tenant, Equipe | CA-04, CA-05, CA-21, CA-23 |
| Entrada rápida por planilha | Importação | CA-06, CA-07 |
| Nota por foto com IA e revisão | Nota fiscal | CA-08, CA-09, CA-19 |
| Estoque confiável no dia a dia | Produtos, Movimentações, Dashboard | CA-09, CA-10, CA-11, CA-20 |
| Administração, relatórios e LGPD | Configurações, Equipe, LGPD | CA-12, CA-13, CA-14 |
| Mobile, identidade e acessibilidade | Identidade, PWA | CA-15, CA-16, CA-17 |
| Entrega sustentável | Plataforma, Segurança, QA | CA-18, CA-22 |

### 4.2 Critérios verificáveis

Os critérios abaixo são a definição objetiva de “pronto” do produto. Cada tarefa referencia um ou mais CA; a aceitação final exige evidência para todos os CA aplicáveis.

| ID | Critério verificável | Como verificar |
|---|---|---|
| **CA-01** | Em clone limpo, sem `.env`, após `npm install` e `npm run dev`, o app abre em Modo Demonstração, com seed, banner visível e nenhum erro bloqueante de credencial. | E2E + inspeção manual do console. |
| **CA-02** | No demo funcionam: CRUD de produto com foto, movimentação, importação de arquivo, revisão manual de nota, exportação CSV/PDF e reset; os dados persistem após reload e o reset restaura o seed. | E2E do roteiro de demonstração. |
| **CA-03** | O demo não faz requisições a Supabase, Gemini ou SMTP; a produção não lê o estado `localStorage` do demo; produção sem chaves falha de forma explícita, sem fingir ser demo. | E2E com interceptação de rede + revisão de código. |
| **CA-04** | Com duas empresas de teste, usuário da empresa A não lê nem grava dados da B por UI, URL direta, API ou storage; a suíte cobre SELECT/INSERT/UPDATE/DELETE de todas as tabelas e políticas de storage. | Testes SQL de RLS no CI + tentativa manual. |
| **CA-05** | Cadastro cria empresa e vínculo Admin; convite aceito cria vínculo do papel correto; a matriz Admin/Operador é aplicada em UI, servidor e RLS; o último Admin não pode ser removido ou rebaixado. | E2E + testes de autorização. |
| **CA-06** | CSV/XLSX/JSON passam por mapeamento, prévia e relatório de erros; linhas válidas são importadas; duplicidade por SKU/EAN é tratada; arquivo inválido não deixa gravação parcial; limites e mensagens são claros. | E2E com fixtures válidas, duplicadas e inválidas. |
| **CA-07** | Link público de planilha é baixado no servidor e processado; URL privada, inválida, lenta ou acima do limite falha com mensagem clara; IPs privados/link-local são bloqueados; não há OAuth. | Testes de SSRF e limites + teste manual com planilha publicada. |
| **CA-08** | Foto de nota é aceita, extraída no servidor e aberta em revisão com campos editáveis e destaque de baixa confiança; nada é gravado antes de confirmar; confirmar cria nota, itens e entradas de forma atômica, criando produtos quando marcado; duplicidade é sinalizada; fallback manual funciona sem IA. | E2E com resposta mockada + teste manual com nota sintética. |
| **CA-09** | Saldo é sempre a soma das movimentações; entrada, saída e ajuste refletem corretamente; não existe edição direta de saldo; correção gera ajuste; operações concorrentes não corrompem o saldo; divergência de total da nota exige confirmação explícita. | Testes de domínio + integração SQL + E2E. |
| **CA-10** | Produtos têm CRUD, foto comprimida e privada, busca/filtros/paginação e leitura de código de barras com fallback manual; SKU/EAN são únicos por empresa e o conflito é explicado. | E2E + teste em dispositivo com câmera. |
| **CA-11** | KPIs do dashboard batem com consultas de conferência sobre o seed; há gráfico de 30 dias, últimas movimentações e baixo estoque; estados vazio/carregando/erro estão implementados; LCP ≤ 2,5 s em 4G simulado na home autenticada com seed. | Teste de dados + Lighthouse mobile. |
| **CA-12** | Configurações da empresa e preferências persistem; alertas in-app de mínimo funcionam; CSV respeita filtros e neutraliza injeção de fórmulas; PDF abre em leitor comum, com acentuação correta, cabeçalho, período, filtros, totais e data. | E2E + abertura dos arquivos gerados. |
| **CA-13** | Convite por e-mail ou link copiável, com expiração e aceite; Admin lista membros, troca papel e remove; último Admin protegido; ações registradas em auditoria. | E2E com caixa de e-mail de teste e cenário de falha de envio. |
| **CA-14** | Política e termos públicos e versionados; consentimento registrado; Admin exporta dados da empresa em JSON; exclusão de conta/empresa executável com confirmação e limpeza de storage; subprocessores listados; revisão jurídica registrada; sem rastreamento não essencial. | Inspeção, E2E e parecer jurídico anexado. |
| **CA-15** | PWA instalável em Android/Chrome e iOS/Safari; manifest e ícones corretos; offline exibe shell/página de indisponibilidade; nenhum dado autenticado em cache; atualização do service worker avisa e não quebra a sessão. | Dispositivos reais + DevTools + revisão de cache. |
| **CA-16** | Telas principais funcionam em 360, 768 e 1280 px sem scroll horizontal; navegação por teclado; foco visível; labels e erros associados; contraste AA; axe sem violações críticas ou sérias. | axe + inspeção manual + teste de teclado. |
| **CA-17** | Logo, paleta, tipografia e tokens aplicados; nenhuma cor fora dos tokens; componentes shadcn consistentes; assets exportados (SVG, favicon, ícones PWA, imagem social). | Design review + inspeção de código. |
| **CA-18** | Lint, typecheck, build, testes unitários, integração e E2E verdes no CI; preview deploy acessível; migrations aplicáveis do zero. | Pipeline de CI + deploy de preview. |
| **CA-19** | Chaves Gemini e service role ausentes do bundle cliente; rotas de IA, importação por link e convite exigem sessão e membership; rate limit ativo; erros não expõem payload, chaves ou dados de outra empresa. | Varredura de bundle + testes 401/403 + revisão de segurança. |
| **CA-20** | Estoque mínimo global e por produto configurável; lista e badge de alertas sem duplicidade; alerta desaparece ou é atualizado após movimentação; sem push ou e-mail no MVP. | E2E de configuração e movimentação. |
| **CA-21** | Usuário com vínculos em duas empresas alterna sem dados residuais; listas e contadores recarregam; manipulação de URL não cruza tenant. | E2E com dois vínculos. |
| **CA-22** | README cobre setup demo e produção; `.env.example` sem segredos; migrations/seed; runbook de deploy/rollback; roteiro de demonstração; ADRs das decisões relevantes. | Revisão de documentação. |
| **CA-23** | Convites, papéis, exclusões, importações, confirmações de nota e exportações registram autor, empresa, ação e data; Admin consulta; logs não são editáveis pela aplicação. | E2E + consulta SQL. |

---

## 5. Riscos e mitigação

| Risco | Prob. | Impacto | Mitigação | Plano B |
|---|---|---|---|---|
| **Credenciais ausentes ou inválidas** (Supabase, Gemini, SMTP, Vercel) | Alta | Alto | Modo Demonstração completo, validação de env no boot e checklist de go-live; demo não depende de chave. | Avaliar pelo demo; bloqueio apenas do go-live de produção, com mensagem de configuração. |
| **Câmera/arquivo no iOS Safari** | Média | Médio | Captura nativa por input de arquivo, compressão no cliente, HTTPS e teste em dispositivo real; upload pela galeria como alternativa. | Fluxo somente upload, sem dependência de câmera ao vivo. |
| **PWA no iOS: instalação manual e offline limitado** | Alta | Baixo | Instruções claras de “Adicionar à Tela de Início”, shell offline enxuto e teste em dispositivo real; não prometer paridade com Android. | Manter o produto plenamente utilizável no navegador; PWA como melhoria progressiva. |
| **Leitura de nota imprecisa** | Alta | Médio | Revisão humana obrigatória, destaque de inconsistências, conferência de totais, detecção de duplicidade, modelo configurável e conjunto de notas sintéticas para regressão. | Desligar extração e usar digitação assistida, mantendo a imagem arquivada. |
| **RLS mal configurada / vazamento entre empresas** | Média | Crítico | Políticas deny-by-default, funções de membership, testes com dois tenants no CI, gate de segurança e service role apenas no servidor. | Reverter migration, bloquear release e acionar runbook de incidente. |
| **Importação grande ou maliciosa** | Média | Médio | Limite de 5 MB/5.000 linhas, parser em worker, prévia, lotes idempotentes, rejeição de fórmulas e validação de tipo; testar zip bomb e neutralização de fórmulas na exportação. | Dividir arquivo ou orientar uso do modelo; processamento server-side fica pós-MVP. |
| **Timeout/limite da IA na Vercel** | Média | Médio | Comprimir imagem, limitar tamanho, timeout e retry, progresso explícito e limite de execução documentado. | Usuário conclui a revisão manualmente; IA permanece opcional. |
| **Convites não entregues (SMTP/cota)** | Média | Médio | SMTP próprio antes do lançamento, teste de entrega e link copiável com token de uso único. | Admin compartilha o link por canal seguro. |
| **Cota ou perda de dados no demo** | Média | Baixo | Seed enxuto, fotos comprimidas, tratamento de quota e aviso de que os dados são locais; reset claro. | Reduzir seed/fotos ou avaliar IndexedDB em evolução. |
| **Escopo ambíguo de “planilha compartilhada”** | Média | Médio | Premissa P-01 registrada e confirmação antes da fase 3; importação única e somente leitura. | Change request para sincronização, fora do MVP. |
| **Concorrência e saldo negativo** | Média | Médio | Operação transacional, bloqueio de linha, regra explícita de saldo negativo e testes de concorrência. | Bloquear saída sem saldo, com ajuste autorizado pelo Admin. |
| **LGPD / revisão jurídica** | Média | Alto | Mapa de dados, minimização, retenção definida, subprocessores, aviso de IA e revisão externa antes do go-live. | Restringir retenção de imagens e adiar lançamento público. |
| **Performance em inventário grande** | Baixa | Médio | Índices por empresa, agregações no banco, paginação e PDF sob demanda com aviso de volume. | Gerar relatório no servidor em evolução. |
| **Indisponibilidade de Supabase/Gemini/Vercel** | Baixa | Alto | Tratamento de erro, retry, backup testado, status page dos provedores e modo de manutenção. | Página de manutenção e comunicação; IA desabilitada sem bloquear estoque. |

---

## 6. Definição de Pronto

### 6.1 Por tarefa / pull request

- [ ] Critérios de aceite da tarefa demonstrados com evidência (teste, print ou link).
- [ ] `npm run lint` sem erros.
- [ ] `npm run typecheck` sem erros.
- [ ] `npm run build` concluído.
- [ ] Testes unitários, de integração e E2E afetados verdes no CI.
- [ ] RLS: políticas e testes atualizados para toda tabela ou bucket tocado; nenhuma service role no cliente.
- [ ] Migration revisada, aplicável do zero e com rollback documentado.
- [ ] Acessibilidade: teclado, foco visível, labels/erros e contraste AA; axe sem crítico/sério.
- [ ] Responsivo em 360, 768 e 1280 px, sem scroll horizontal.
- [ ] Estados vazio, carregando e erro implementados.
- [ ] Modo Demo funcional ou exceção registrada na matriz de paridade.
- [ ] Segurança: entrada validada, autorização no servidor e nenhum segredo/log sensível.
- [ ] Documentação atualizada (README, `.env.example`, ADR ou roteiro), quando aplicável.
- [ ] Revisão por outro papel e aprovação do responsável do módulo.

### 6.2 Por release

- [ ] Todos os CA da seção 4 verificados e arquivados.
- [ ] Suíte de RLS com dois tenants verde em staging.
- [ ] E2E do demo e E2E de produção verdes.
- [ ] Teste manual em iOS Safari e Android Chrome; PWA instalável e offline correto.
- [ ] Backup disponível restaurado com sucesso em ambiente de teste.
- [ ] Variáveis de produção, SMTP, domínio, headers e rate limits conferidos.
- [ ] Política de privacidade e termos aprovados pela revisão jurídica.
- [ ] Monitoramento de erros e alertas operacionais ativos.
- [ ] Plano de rollback e tag de release definidos.
- [ ] Product Owner executou o roteiro de aceite e assinou o aceite final.

---

## 7. Sequência de trabalho e responsáveis

### 7.1 Responsabilidades por papel

| Papel | Entrega | Não decide sozinho |
|---|---|---|
| `ux-ui` | Identidade, fluxos, wireframes, protótipo, design system, microcopy, especificação de acessibilidade e responsividade. | Escopo, prioridade e regras de negócio. |
| `frontend` | App Router, UI shadcn/Tailwind, formulários, contrato de dados, Modo Demo, PWA, estados, validação no cliente e exportações/PDF no cliente. | Políticas de RLS, regras de autorização e modelagem. |
| `backend` | Modelo, migrations, RPC, rotas server, Auth, Storage, IA, importação, convites e exportações. | Identidade visual e prioridade de produto. |
| `security` | Modelo de ameaças, revisão de RLS/autorização, segredos, SSRF/upload, rate limit, LGPD técnica, runbook de incidente. | Escopo funcional e prazos comerciais. |
| `qa` | Estratégia, fixtures, E2E, acessibilidade, responsivo, cross-browser, regressão e sign-off de release. | Design e arquitetura; aponta bloqueio, não altera escopo. |
| `devops` | Repositório, CI, ambientes Supabase/Vercel, env, SMTP, backups, monitoramento, deploy e rollback. | Regras de negócio e prioridade. |

O PM mantém backlog, dependências, riscos, mudanças e status; não substitui a decisão técnica de cada papel. O Product Owner aprova identidade, marcos e aceite final.

### 7.2 Fases e gates

| Fase | Objetivo | Responsável principal | Apoio | Depende de | Gate de saída |
|---|---|---|---|---|---|
| **0. Alinhamento e identidade** | Fechar fluxos, identidade e protótipo mobile. | `ux-ui` | PM, `frontend` | — | **G0:** identidade e protótipo aprovados pelo Product Owner. |
| **1. Fundação + demo navegável** | Repo/CI, schema, RLS inicial, auth, contrato de dados e demo com seed. | `backend`, `devops` | `frontend`, `security` | G0 | **G1:** app sobe sem credenciais; RLS inicial testada; CI verde. |
| **2. Núcleo de estoque** | Produtos, movimentações, dashboard e design system aplicado. | `backend`, `frontend` | `ux-ui`, `qa` | G1 | **G2:** E2E do núcleo no demo; saldo consistente. |
| **3. Entradas em lote** | Importação de arquivos e link público com relatório de erros. | `backend`, `frontend` | `security`, `qa` | G2, P-01 confirmada | **G3:** fixtures de importação aprovadas; limites testados. |
| **4. Nota fiscal com IA** | Captura, extração server-side, revisão e confirmação transacional. | `backend`, `frontend` | `security`, `ux-ui` | G2, credencial Gemini | **G4:** nota sintética revisada e confirmada; nenhuma gravação automática. |
| **5. Administração e conformidade** | Configurações, alertas, exportações/PDF, equipe, LGPD e auditoria. | `backend`, `frontend` | `security`, `devops`, `ux-ui` | G2, G3 | **G5:** convites, permissões, exportação e exclusão aceitos. |
| **6. PWA e polimento** | Instalação, offline, responsividade, acessibilidade e identidade final. | `frontend`, `ux-ui` | `qa`, `devops` | G2, UI-06 | **G6:** PWA instalável e axe limpo nas telas principais. |
| **7. Hardening e lançamento** | Segurança, regressão, staging, produção, docs e aceite. | `qa`, `security`, `devops` | Todos | G3–G6 | **G7:** critérios de release e aceite final. |

**Trilhas paralelas:** identidade (fase 0) alimenta o design system enquanto a fundação avança; textos legais começam na fase 0 e seguem até a revisão jurídica; a nota fiscal pode ser construída com mock e só é aceita na fase 4 com credencial Gemini real; PWA depende de ícones e auth prontos.

**Credenciais:** Supabase e Vercel são necessários para staging/produção a partir da fase 1; Gemini, para o aceite da fase 4; SMTP, para o aceite de convites e o go-live. Nenhum desses itens bloqueia a avaliação no Modo Demonstração.

### 7.3 Ordem recomendada de acionamento

1. **`ux-ui`** — abrir com UI-01/UI-03: fluxos, identidade e protótipo mobile. Sem isso, frontend não aplica design system nem telas.
2. **`devops` + `backend` + `security`** — em paralelo, montar PLAT-01/02, MT-01/02/07 e a suíte de RLS. Segurança revisa o schema antes de qualquer dado real.
3. **`frontend`** — entra com o shell do app, contrato de dados e DEMO-01/02/03 para tornar o produto avaliável sem credenciais.
4. **`backend` + `frontend`** — seguir o núcleo (produtos, movimentações, dashboard) e, depois, importação e nota fiscal.
5. **`ux-ui` + `frontend`** — aplicar design system, estados, acessibilidade e PWA.
6. **`qa`** — começa na fase 2 com fixtures/E2E; assume o gate final junto de `security` e `devops`.

### 7.4 Roteiro de aceite do Modo Demonstração

Executar em navegador limpo, sem `.env`, e registrar evidências:

1. Abrir o app e confirmar banner de demonstração e seed.
2. Navegar pelo dashboard e conferir KPIs e alerta de mínimo.
3. Criar um produto com foto, editar e recarregar a página.
4. Importar o modelo CSV com uma linha válida e uma inválida; conferir relatório.
5. Registrar uma saída e conferir o saldo e o alerta.
6. Abrir uma nota, revisar os campos manualmente e confirmar a entrada.
7. Exportar CSV e PDF e abrir os arquivos.
8. Alternar para Operador e confirmar bloqueio de configurações/equipe.
9. Resetar a demonstração e confirmar o retorno ao seed.

### 7.5 Roteiro de aceite de produção

Executar em staging, com dois tenants e papéis distintos:

1. Admin cria empresa, configura dados e convida Operador.
2. Operador aceita o convite e registra movimentações.
3. Admin importa planilha e revisa uma nota fiscal.
4. Empresa B não vê nada da empresa A, inclusive por URL direta e storage.
5. Exportações e PDF refletem os filtros e totais.
6. PWA instala, abre offline e não exibe dados de outra conta.

---

## 8. Governança do plano

- **Plano vivo:** o PM marca os checkboxes, atualiza dependências e registra riscos e decisões conforme as entregas retornam. Nenhuma tarefa é considerada concluída sem evidência de aceite.
- **Mudanças:** toda inclusão ou alteração passa por uma solicitação com motivo, impacto em escopo, dependências, riscos e critérios de aceite. Só entra com aprovação do Product Owner; o que não for aprovado vai para a lista pós-MVP.
- **Decisões técnicas:** registrar ADRs para escolhas relevantes — contrato de dados e modos, geração de PDF, limites de importação, convite/token, configuração do modelo Gemini, política de cache do PWA.
- **Gates:** G0 identidade, G1 fundação/demo, G2 núcleo, G3 importação, G4 nota fiscal, G5 administração, G6 PWA e G7 lançamento. Um gate só fecha com o checklist da seção 6 e os CA correspondentes verificados.
- **Status:** relatório por fase com entregue, próximo, riscos, decisões e bloqueios. Bloqueio de credencial ou de revisão jurídica é explícito, não contornado com dado fictício em produção.
- **Aceite final:** o Product Owner executa os roteiros 7.4 e 7.5, confere as evidências e assina o aceite. Preço, prazo comercial e garantia permanecem fora deste documento.

**Próximo passo:** revisar os relatórios de QA e Segurança, publicar um Preview Deployment com Supabase de staging, executar o roteiro 7.5 com duas empresas e concluir P-09 (revisão jurídica) antes de qualquer publicação em produção. O passo a passo operacional está em `docs/DEPLOY.md`.
