# Estoqueia — Design System e Telas

> **Versão** 1.0 · **Data** 11/12/2026 · **Responsável** UX/UI
> **Stack** Next.js (App Router) + Tailwind CSS v4 + shadcn/ui · **Idioma** pt-BR · **Tema** light only · **Mobile-first**

Este documento é normativo. Os valores de token e as medidas valem como especificação; onde houver conflito com um mockup, vale este arquivo. Desvios precisam de revisão de UX.

**A marca abaixo é uma proposta criada para este briefing**, não um ativo existente. Validar disponibilidade/registro antes de publicar.

## Sumário

1. [Marca e logotipo](#1-marca-e-logotipo)
2. [Tokens](#2-tokens)
3. [Componentes](#3-componentes)
4. [Wireframes](#4-wireframes)
5. [Microcopy](#5-microcopy)
6. [Acessibilidade](#6-acessibilidade)
7. [Responsividade](#7-responsividade)
8. [O que evitar](#8-o-que-evitar)
- [Apêndice A — Tokens em CSS](#apêndice-a--tokens-em-css)
- [Apêndice B — Mapa shadcn/ui](#apêndice-b--mapa-shadcnui)

## 0. Decisões fechadas

| # | Decisão |
|---|---|
| 1 | Uma única ação primária por tela. Lima nunca é cor de texto. |
| 2 | Todo número (saldo, dinheiro, SKU, data, código) usa IBM Plex Mono com `tabular-nums`. |
| 3 | Status é sempre **ponto + texto**; cor jamais é o único sinal. |
| 4 | Tabela de dados só a partir de 1024 px. Abaixo disso, lista de cards. |
| 5 | Sidebar a partir de 1024 px; rail de ícones entre 768–1023 px; bottom bar abaixo de 768 px. |
| 6 | O scanner é a ação central da bottom bar e abre em tela cheia. |
| 7 | Diálogo a partir de 768 px; abaixo, bottom sheet. Login e formulários longos são página inteira. |
| 8 | Sem dark mode na v1. Tokens semânticos já preparados para isso. |
| 9 | Alvo de toque mínimo 44×44 px; foco visível de 2 px com offset de 2 px. |
| 10 | "Empresa" é o termo de UI para workspace. "Unidade" é filial/local. Nunca exibir "workspace". |

**Princípios de design**

- **Confiável sem ser burocrático.** Hierarquia clara, nada escondido atrás de ícones ambíguos, confirmação em ações destrutivas.
- **Organizado sem ser rígido.** Grade visível, alinhamento consistente, cantos suaves (12–16 px), sombras discretas.
- **Ágil sem ser apressado.** Ações principais sempre à mão; scanner e importação em poucos toques; feedback imediato.
- **Densidade respirável.** Muita informação por tela, com espaço em branco suficiente para escanear.

---

# 1. Marca e logotipo

## 1.1 Conceito

**"Estoque é prateleira, não planilha."** O símbolo é uma **prateleira viva**: três níveis empilhados e um item destacado à direita, separado por um vão. O vão é o espaço de rastreabilidade — mostra que o item foi identificado e está sob controle. A leitura é de organização e movimento, não de tecnologia abstrata.

Personalidade: **confiável, organizada, ágil**. Referências visuais: etiqueta de prateleira, conferência de estoque, papel kraft, verde de horta. Longe de fintech roxa, gradientes e glassmorphism.

## 1.2 Símbolo — geometria

Artboard **40×40**, área útil **32×26**, cantos `rx=2` (um terço da altura da barra).

| Elemento | x | y | w | h | Cor (fundo claro) |
|---|---|---|---|---|---|
| Barra superior | 4 | 7 | 32 | 6 | `primary-600` `#0E7C66` |
| Barra do meio | 4 | 17 | 19 | 6 | `primary-600` |
| Item destacado | 27 | 17 | 9 | 6 | `primary-600` |
| Barra inferior | 4 | 27 | 32 | 6 | `primary-600` |

- Ritmo vertical: 10 u entre barras (6 de barra + 4 de vão).
- Vão horizontal entre a barra do meio e o item: **4 u** (10% da largura).
- Bordas esquerda e direita alinhadas em x=4 e x=36; o item alinha com a borda direita.
- O símbolo funciona em uma cor; a versão de acento (item lima) só existe sobre fundo tinta.

## 1.3 SVG

```svg
<svg width="40" height="40" viewBox="0 0 40 40" fill="none"
     role="img" aria-label="Estoqueia">
  <rect x="4"  y="7"  width="32" height="6" rx="2" fill="currentColor"/>
  <rect x="4"  y="17" width="19" height="6" rx="2" fill="currentColor"/>
  <rect x="27" y="17" width="9"  height="6" rx="2" fill="currentColor"/>
  <rect x="4"  y="27" width="32" height="6" rx="2" fill="currentColor"/>
</svg>
```

- Sobre fundo claro ou branco: `color: #0E7C66`.
- Sobre tinta `#0B1F1C`: barras `#F6F7F3` e item `#D7F56B` (versão de acento).
- Monocromático: tudo em `currentColor`.
- **Nunca** recriar o wordmark digitando "Estoqueia" em fonte. Usar o SVG vetorial.

## 1.4 Wordmark e lockups

- Wordmark "Estoqueia" (E maiúsculo), Manrope **800**, tracking **-0.02 em**, tinta `#0B1F1C`. Vetorizado, não texto vivo.
- Lockup horizontal: símbolo + vão de **8 u** (20% da altura do símbolo) + wordmark com altura de caixa alta ≈ **58%** da altura do símbolo, centralizado oticamente na barra do meio.
- Lockup vertical: símbolo acima, wordmark centralizado, vão de 4 u. Usar só em capas e e-mails.
- No lockup sobre tinta, o pingo do "i" pode ser lima (detalhe opcional, só em tamanhos ≥32 px).
- **App icon:** tile 512×512, fundo `#0B1F1C`, raio 22%, símbolo a 56% da largura, barras `#F6F7F3`, item `#D7F56B`. Sem wordmark.
- **Favicon 16 px:** usar o símbolo completo em `#0E7C66` sobre transparente; o vão de 1,6 px ainda lê.

## 1.5 Área de respiro e tamanhos mínimos

- Respiro mínimo: **20% da altura do símbolo** em todos os lados, nunca menos de **8 px** (digital) ou **3 mm** (impresso).
- Símbolo: mínimo **16 px** digital / **8 mm** impresso.
- Lockup horizontal: mínimo **88×24 px** digital / **30 mm** de largura impresso.
- Não encostar em bordas, botões, fotos ou outros logos dentro do respiro.

## 1.6 Usos proibidos

- Rotacionar, inclinar, esticar, comprimir ou alterar a ordem/proporção das barras.
- Aplicar gradiente, sombra, contorno, brilho ou textura.
- Trocar as cores fora das versões previstas; usar lima no símbolo sobre fundo claro.
- Colocar sobre foto sem scrim `rgba(11,31,28,0.64)`.
- Usar o item destacado como botão, bullet ou ícone de interface.
- Reconstruir o wordmark com fonte, caixa alta total ou outro peso.
- Usar o logo como padrão repetido, spinner ou marca d'água em telas de produto.

---

# 2. Tokens

## 2.1 Cores

### Primária (verde-esmeralda)

| Token | Hex | Uso |
|---|---|---|
| `--color-primary-50` | `#E9F5F0` | Item ativo, fundo de destaque, sucesso suave |
| `--color-primary-100` | `#D2EBE2` | Hover de superfície verde, trilhas |
| `--color-primary-200` | `#A6D7C5` | Borda de badge de sucesso |
| `--color-primary-300` | `#6FBBA3` | Séries secundárias, ilustrações |
| `--color-primary-400` | `#3A9C81` | Ícones decorativos |
| `--color-primary-500` | `#16866D` | Hover de link |
| `--color-primary-600` | `#0E7C66` | **Primária**: botão, link, foco |
| `--color-primary-700` | `#0B6453` | Hover de botão, texto sobre claro |
| `--color-primary-800` | `#0A4F42` | Texto ativo, texto sobre `primary-50` |
| `--color-primary-900` | `#093E35` | Painéis escuros |
| `--color-primary-950` | `#05251F` | Fundo de marca |

### Neutros quentes

| Token | Hex | Uso |
|---|---|---|
| `--color-paper` | `#F6F7F3` | Fundo da aplicação |
| `--color-surface` | `#FFFFFF` | Cards, tabelas, inputs |
| `--color-surface-muted` | `#EEF1E9` | Fundo de skeleton, hover, campos desabilitados |
| `--color-ink` | `#0B1F1C` | Texto principal |
| `--color-ink-muted` | `#4A5C55` | Texto secundário |
| `--color-ink-subtle` | `#65736B` | Placeholder, metadados, texto terciário |
| `--color-ink-disabled` | `#8A968F` | Texto desabilitado (isento de AA) |
| `--color-border` | `#E3E7DF` | Divisores decorativos |
| `--color-border-strong` | `#C9D2C4` | Divisor forte, borda de card em hover |
| `--color-border-control` | `#7F9086` | Borda de input/botão secundário (3:1) |
| `--color-overlay` | `rgb(11 31 28 / .48)` | Backdrop de modal/sheet |

### Acento lima

| Token | Hex | Uso |
|---|---|---|
| `--color-lime` | `#D7F56B` | Ícone do scanner, destaque sobre tinta |
| `--color-lime-hover` | `#C9EC4F` | Hover de botão accent |
| `--color-lime-active` | `#BFE046` | Pressão do botão accent |
| `--color-lime-soft` | `#F0FAD2` | Fundo de destaque pontual |
| `--color-on-lime` | `#0B1F1C` | Texto/ícone sobre lima |
| `--color-chart-neutral` | `#64756C` | Série "Saídas" no gráfico |

### Alerta âmbar

| Token | Hex | Uso |
|---|---|---|
| `--color-warning-50` | `#FFF7E8` | Fundo de alerta |
| `--color-warning-100` | `#FCEBC7` | Fundo de badge |
| `--color-warning-300` | `#F2C46B` | Borda de badge |
| `--color-warning-500` | `#D98A0B` | Ponto/ícone (nunca texto) |
| `--color-warning-700` | `#8A5300` | Texto de alerta |

### Perigo terracota

| Token | Hex | Uso |
|---|---|---|
| `--color-danger-50` | `#FCEEEA` | Fundo de erro |
| `--color-danger-100` | `#F8DAD2` | Hover de erro suave |
| `--color-danger-300` | `#E8A392` | Borda de badge |
| `--color-danger-500` | `#C2543C` | Ícone e ponto (nunca texto pequeno sobre paper) |
| `--color-danger-600` | `#A8452F` | Botão destrutivo, texto de erro |
| `--color-danger-700` | `#8A3724` | Texto de erro, hover destrutivo |

### Semânticos

| Token | Valor | Onde |
|---|---|---|
| `--bg` | `--color-paper` | Fundo de página |
| `--surface` | `--color-surface` | Cards, tabelas, modais |
| `--surface-muted` | `--color-surface-muted` | Skeleton, hover, disabled |
| `--text` | `--color-ink` | Texto |
| `--text-muted` | `--color-ink-muted` | Texto secundário |
| `--text-subtle` | `--color-ink-subtle` | Placeholder, meta |
| `--border` | `--color-border` | Divisores |
| `--border-strong` | `--color-border-strong` | Divisor forte |
| `--control-border` | `--color-border-control` | Borda de controle |
| `--primary` | `--color-primary-600` | Ação primária |
| `--primary-hover` | `--color-primary-700` | Hover |
| `--primary-active` | `--color-primary-800` | Pressionado |
| `--primary-soft` | `--color-primary-50` | Fundo de destaque |
| `--on-primary` | `#FFFFFF` | Texto sobre primária |
| `--accent` | `--color-lime` | Destaque |
| `--accent-soft` | `--color-lime-soft` | Destaque suave |
| `--on-accent` | `--color-on-lime` | Texto sobre lima |
| `--warning` | `--color-warning-500` | Ponto de alerta |
| `--warning-soft` | `--color-warning-50` | Fundo de alerta |
| `--warning-text` | `--color-warning-700` | Texto de alerta |
| `--danger` | `--color-danger-500` | Ponto de perigo |
| `--danger-fill` | `--color-danger-600` | Botão destrutivo |
| `--danger-soft` | `--color-danger-50` | Fundo de erro |
| `--danger-text` | `--color-danger-700` | Texto de erro |
| `--focus` | `--color-primary-600` | Anel de foco |
| `--focus-on-dark` | `--color-lime` | Foco sobre tinta/verde |
| `--overlay` | `rgb(11 31 28 / .48)` | Backdrop |

**Contraste verificado (WCAG 2.1)**

| Par | Razão | Uso | AA |
|---|---:|---|---|
| ink / paper | 15,91:1 | Texto principal | ✓ |
| ink / white | 17,12:1 | Texto principal | ✓ |
| ink-muted / paper | 6,61:1 | Texto secundário | ✓ |
| ink-muted / white | 7,11:1 | Texto secundário | ✓ |
| ink-subtle / paper | 4,63:1 | Placeholder/meta | ✓ |
| ink-subtle / white | 4,98:1 | Placeholder/meta | ✓ |
| white / primary-600 | 5,13:1 | Botão primário | ✓ |
| white / primary-700 | 7,09:1 | Hover primário | ✓ |
| primary-700 / primary-50 | 6,34:1 | Link/item ativo | ✓ |
| primary-800 / primary-50 | 8,50:1 | Texto sobre verde suave | ✓ |
| ink / lime | 13,99:1 | Texto sobre lima | ✓ |
| lime / primary-600 | 4,19:1 | Ícone do scanner | ✓ (não-texto) |
| warning-700 / warning-50 | 5,94:1 | Texto de alerta | ✓ |
| danger-700 / danger-50 | 7,00:1 | Texto de erro | ✓ |
| danger-600 / white | 5,90:1 | Botão destrutivo | ✓ |
| white / danger-600 | 5,90:1 | Texto do botão destrutivo | ✓ |
| control-border / paper | 3,13:1 | Borda de input | ✓ (não-texto) |
| control-border / white | 3,37:1 | Borda de input | ✓ (não-texto) |
| primary-600 / paper | 4,77:1 | Anel de foco | ✓ (não-texto) |
| border / white | 1,25:1 | Só divisor decorativo | — |
| danger-500 / paper | 4,22:1 | Nunca texto pequeno; só ícone/ponto | — |
| warning-500 / white | 2,77:1 | Nunca texto nem ícone isolado | — |

## 2.2 Tipografia

**Famílias**

- `--font-sans`: **Manrope** (400, 500, 600, 700, 800), fallback `ui-sans-serif, system-ui, sans-serif`.
- `--font-mono`: **IBM Plex Mono** (400, 500, 600), fallback `ui-monospace, SFMono-Regular, monospace`.
- Carregar via `next/font/google`, subsets `latin` e `latin-ext`, `display: swap`.
- Números sempre com `font-variant-numeric: tabular-nums slashed-zero`. Nunca usar fonte proporcional para saldo, dinheiro, quantidade, SKU, data ou código.

| Token | Família | Peso | Mobile | Desktop | LH mob/desk | Tracking | Uso |
|---|---|---|---|---|---|---|---|
| `display` | Manrope | 800 | 30 px / 1,875 rem | 40 px / 2,5 rem | 34/44 | -0.03em | Capa de auth, 404 |
| `h1` | Manrope | 800 | 24 px / 1,5 rem | 32 px / 2 rem | 30/38 | -0.025em | Título de página |
| `h2` | Manrope | 700 | 20 px / 1,25 rem | 24 px / 1,5 rem | 26/30 | -0.02em | Seção |
| `h3` | Manrope | 700 | 18 px / 1,125 rem | 20 px / 1,25 rem | 24/26 | -0.015em | Card, subseção |
| `h4` | Manrope | 700 | 16 px / 1 rem | 18 px / 1,125 rem | 22/24 | -0.01em | Título de card denso |
| `body-lg` | Manrope | 400 | 18 px | 18 px | 28/28 | 0 | Texto de apoio em auth/empty |
| `body` | Manrope | 400 | 16 px | 16 px | 24/24 | 0 | Corpo |
| `body-sm` | Manrope | 400 | 14 px | 14 px | 20/20 | 0 | Tabela, helper, meta |
| `caption` | Manrope | 500 | 12 px | 12 px | 16/16 | +0.01em | Rótulo de KPI, rodapé |
| `label` | Manrope | 600 | 14 px | 14 px | 20/20 | 0 | Label de campo, botão |
| `mono-md` | IBM Plex Mono | 500 | 14 px | 14 px | 20/20 | -0.01em | Números de tabela |
| `mono-sm` | IBM Plex Mono | 500 | 12 px | 12 px | 16/16 | 0 | SKU, código, data em card |
| `kpi-sm` | IBM Plex Mono | 500 | 28 px | 32 px | 32/36 | -0.02em | KPI em card |
| `kpi-lg` | IBM Plex Mono | 500 | 32 px | 36 px | 36/40 | -0.02em | KPI de destaque |

**Regras**

- Máximo de **3 pesos** por tela (ex.: 400, 600, 800). Não usar 500 em Manrope para texto corrido.
- Texto mínimo **12 px**; nunca 10 ou 11 px.
- Largura de leitura: 60–75 caracteres; parágrafos de empty state com máx. **360 px**.
- Títulos em sentence case ("Produtos", "Importar planilha"), nunca Title Case ou caixa alta.
- Unidades e moeda sempre com espaço: `28 un.`, `R$ 1.234,56`, `4,2%`, `11/12/2026`, `14h30`.

## 2.3 Espaçamento

Base **4 px**.

| Token | px | rem | Uso típico |
|---|---:|---|---|
| `space-0` | 0 | 0 | — |
| `space-1` | 4 | .25 | Gap de ícone/texto, dot |
| `space-2` | 8 | .5 | Gap de label, inline |
| `space-3` | 12 | .75 | Gap entre botões, padding de badge |
| `space-4` | 16 | 1 | Padding mobile, gap de card |
| `space-5` | 20 | 1.25 | Padding de card desktop, gap de form |
| `space-6` | 24 | 1.5 | Seção mobile, padding de modal |
| `space-8` | 32 | 2 | Seção desktop, padding de página |
| `space-10` | 40 | 2.5 | Separação de blocos grandes |
| `space-12` | 48 | 3 | Empty state, hero |
| `space-16` | 64 | 4 | Topo de auth, seções de marketing |
| `space-20` | 80 | 5 | Respiro amplo |
| `space-24` | 96 | 6 | Capa |

**Semânticos**: página 16/24/32 (mobile/tablet/desktop); seção 24/40; card 16/20/24; formulário 20; coluna 24; célula de tabela 12×16; nav item 12; botão gap 8.

**Grid**: 4 colunas (mobile), 8 (tablet), 12 (desktop). Gutter 16/24/32. Container máximo **1280 px**; conteúdo de página **1200 px**; formulário **480 px**; leitura **680 px**.

## 2.4 Raios

| Token | Valor | Uso |
|---|---|---|
| `radius-xs` | 6 px / .375 rem | Badge, tag, checkbox |
| `radius-sm` | 8 px / .5 rem | Chip, skeleton, item de menu |
| `radius-md` | 12 px / .75 rem | **Botão, input, select** |
| `radius-lg` | 16 px / 1 rem | **Card, tabela, dropzone** |
| `radius-xl` | 20 px / 1.25 rem | Modal, bottom sheet (topo) |
| `radius-2xl` | 24 px / 1.5 rem | Painel de auth, hero |
| `radius-full` | 9999 px | Avatar, dot, pill de contador |

Nunca misturar 12 e 16 no mesmo grupo de controles. Botão sempre 12; card sempre 16.

## 2.5 Sombras

Sombras com tinta verde, nunca preto puro.

| Token | Valor | Uso |
|---|---|---|
| `shadow-xs` | `0 1px 2px rgb(11 31 28 / .05)` | Card em repouso, tabela |
| `shadow-sm` | `0 1px 3px rgb(11 31 28 / .07), 0 1px 2px rgb(11 31 28 / .04)` | Dropdown, popover |
| `shadow-md` | `0 4px 12px -2px rgb(11 31 28 / .10), 0 2px 4px -2px rgb(11 31 28 / .06)` | Card elevado, toast |
| `shadow-lg` | `0 16px 40px -12px rgb(11 31 28 / .20), 0 4px 12px -4px rgb(11 31 28 / .08)` | Modal, sheet, scanner FAB |

Elevação máxima por tela: **2 níveis** (card + overlay). Não usar sombra dentro de card.

## 2.6 Foco visível

| Contexto | Regra |
|---|---|
| Padrão | `outline: 2px solid var(--focus); outline-offset: 2px;` |
| Sobre tinta/verde | `outline-color: var(--focus-on-dark)` (lima) |
| Sobre lima | `outline-color: var(--color-ink)` |
| Linha de tabela | `box-shadow: inset 0 0 0 2px var(--focus)` + `outline: none` |
| Input com erro | `outline-color: var(--danger-text)` e borda `danger-600` |

- Nunca `outline: none` sem substituto visível.
- Foco de teclado e de clique compartilham o mesmo estilo (`:focus-visible`).
- O anel precisa ser visível nos quatro lados, inclusive em elementos colados a bordas.

## 2.7 Movimento

| Token | Duração | Uso |
|---|---|---|
| `motion-fast` | 120 ms | Hover, press, check |
| `motion-base` | 180 ms | Entrada de toast, dropdown, fade |
| `motion-slow` | 240 ms | Modal, bottom sheet, troca de etapa |

- Easing padrão: `cubic-bezier(.2, 0, 0, 1)`; saída: `ease-in` 120 ms.
- Sem bounce, sem spring, sem parallax.
- `prefers-reduced-motion: reduce` → duração `0.01ms`, só opacity; skeleton estático; gráficos sem animação.

## 2.8 Z-index

| Camada | Valor |
|---|---:|
| Base | 0 |
| Sticky (header de tabela, toolbar) | 10 |
| Dropdown/popover | 20 |
| Backdrop | 30 |
| Modal | 40 |
| Bottom sheet | 50 |
| Toast | 60 |
| Tooltip | 70 |
| Skip link | 100 |

## 2.9 Breakpoints e container

| Nome | Mínimo | Shell |
|---|---:|---|
| `base` | 320 px | Bottom bar; 1 coluna; padding 16 |
| `sm` | 640 px | Bottom bar; 1–2 colunas; padding 20 |
| `md` | 768 px | Rail 72 px; 8 colunas; diálogos; padding 24 |
| `lg` | 1024 px | Sidebar 248 px; 12 colunas; tabelas; padding 32 |
| `xl` | 1280 px | Conteúdo 1200 px; aside 320 px |
| `2xl` | 1536 px | Conteúdo 1200–1440 px, centralizado |

---

# 3. Componentes

Base comum: raio conforme token, transição `motion-fast`, cursor `pointer` apenas no que é clicável, `disabled` com `cursor: not-allowed`. Ícones **Lucide**, traço **1,5 px**, tamanhos 16/20/24. Ícone decorativo: `aria-hidden="true"`; botão só de ícone: `aria-label` obrigatório.

## 3.1 Botões

**Anatomia:** `[ícone 16/20] [label 14/600]`, gap 8 px, altura fixa, padding horizontal, raio 12 px, `white-space: nowrap`, ícone nunca maior que o texto.

**Variantes**

| Variante | Fundo | Texto | Borda | Hover | Ativo | Uso |
|---|---|---|---|---|---|---|
| `primary` | `#0E7C66` | `#FFFFFF` | — | `#0B6453` | `#0A4F42` | Ação principal da tela |
| `secondary` | `#FFFFFF` | `#0B1F1C` | `1px #7F9086` | fundo `#F6F7F3` | fundo `#EEF1E9` | Ação alternativa |
| `ghost` | transparente | `#0B1F1C` | — | `#EEF1E9` | `#E3E7DF` | Toolbar, menu |
| `destructive` | `#A8452F` | `#FFFFFF` | — | `#8A3724` | `#8A3724` | Confirmar exclusão/arquivamento |
| `link` | transparente | `#0B6453` | — | sublinhado | sublinhado | Navegação inline |
| `accent` | `#D7F56B` | `#0B1F1C` | — | `#C9EC4F` | `#BFE046` | **Só sobre tinta**; 1 por tela |

**Tamanhos**

| Tamanho | Altura | Padding-x | Fonte | Ícone | Onde |
|---|---:|---:|---|---:|---|
| `xs` | 28 px | 8 px | 12/600 | 14 | Só desktop denso |
| `sm` | 32 px | 12 px | 14/600 | 16 | Toolbar desktop |
| `md` | 40 px | 16 px | 14/600 | 18 | Padrão desktop |
| `lg` | 44 px | 20 px | 14/600 | 20 | **Padrão mobile e formulários** |
| `xl` | 48 px | 24 px | 16/600 | 20 | CTA de fluxo (scanner) |

Ícone-só: quadrado com o mesmo lado da altura. Em desktop, ícone visual de 32 px pode ter área clicável de 44 px via `::after` absoluto (não altera o layout).

**Estados**

- **Hover:** um passo mais escuro; sem deslocamento.
- **Ativo:** dois passos; sem `transform`.
- **Foco:** anel de 2 px + offset 2 px.
- **Desabilitado:** fundo `#EEF1E9`, texto `#65736B`, borda transparente, `opacity: 1` (não usar opacidade, que derruba o contraste). Exceção: `link` desabilitado fica `#65736B` sem sublinhado.
- **Carregando:** spinner 16 px + label no gerúndio ("Salvando…"), largura preservada, clique bloqueado, `aria-busy="true"`. Não usar só o spinner.

**Regras**

- Uma única `primary` por view. Em formulário, a ação primária fica à direita no desktop e full-width no mobile.
- `destructive` só dentro de confirmação; nunca solto em toolbar.
- Rótulos específicos: "Criar produto", "Registrar entrada", "Salvar alterações"; nunca "OK", "Enviar", "Sim".
- Full-width no mobile para ações de formulário; ações de linha permanecem compactas.
- Não desabilitar o submit para esconder validação: permitir o clique e mostrar os erros com foco no primeiro campo.

## 3.2 Campos e formulários

**Anatomia do campo**

```
Label 14/600  [ (opcional) 12/500 muted ]
[ controle 44 px ]
Helper 14/400 muted  |  Erro 14/500 danger-700 + ícone 16
```

| Item | Mobile | Desktop |
|---|---|---|
| Altura | **44 px** | 40 px |
| Fonte do valor | **16 px** (evita zoom no iOS) | 14 px |
| Padding-x | 12 px | 14 px |
| Raio | 12 px | 12 px |
| Borda | `1px #7F9086` | idem |
| Fundo | `#FFFFFF` | idem |
| Placeholder | `#65736B` | idem |
| Gap label→campo | 8 px | 8 px |
| Gap campo→helper/erro | 6 px | 6 px |
| Largura máxima | 100% | 480 px (form) |

**Estados**

| Estado | Borda | Fundo | Texto | Extra |
|---|---|---|---|---|
| Repouso | `#7F9086` | `#FFFFFF` | `#0B1F1C` | — |
| Hover | `#65736B` | `#FFFFFF` | `#0B1F1C` | — |
| Foco | `#0E7C66` | `#FFFFFF` | `#0B1F1C` | anel 2 px offset 2 |
| Erro | `#A8452F` | `#FFFFFF` | `#0B1F1C` | texto + ícone `danger-700`; `aria-invalid="true"` |
| Desabilitado | `#E3E7DF` | `#EEF1E9` | `#65736B` | `cursor: not-allowed` |
| Somente leitura | `#E3E7DF` | `#F6F7F3` | `#0B1F1C` | sem cursor de edição |

**Regras de formulário**

- Label **acima**, sempre visível, `for`/`id` corretos. Placeholder não substitui label.
- Campos obrigatórios não levam asterisco; campos opcionais levam o sufixo "(opcional)" em 12 px muted.
- Helper sempre antes do erro; quando há erro, o helper dá lugar à mensagem.
- Validar no `blur` e no submit; limpar o erro ao digitar. Preservar todos os valores após falha.
- Com 3+ erros, exibir **resumo no topo** com links para os campos e mover o foco para ele.
- `aria-describedby` aponta para helper + erro; `aria-invalid` só quando inválido.
- Autocomplete: `email`, `current-password`, `new-password`, `name`, `organization`, `postal-code`.
- Teclado: `inputmode="decimal"` em quantidade/custo, `inputmode="numeric"` em código; `enterkeyhint="next"`/`done`.
- Nunca bloquear colar em senha ou código.

**Variações**

| Campo | Especificação |
|---|---|
| **Busca** | Ícone 16 à esquerda; botão limpar 32 visual/44 de alvo; `type="search"`; debounce 300 ms; atalho `Ctrl/⌘ K` no desktop; label sr-only "Buscar produtos". |
| **Textarea** | Altura mín. 96 px; padding 12; `resize: vertical`; contador 12 px quando houver limite. |
| **Moeda** | Prefixo "R$" 12 mono muted à esquerda; valor mono 14/500; aceita vírgula e ponto; normaliza no blur para `1.234,56`. |
| **Quantidade** | Stepper: botão 44×44 (`−`/`+`), input central 44×56 mono 16/600, texto alinhado ao centro; mínimo 0 ou 1 conforme regra; não permitir letras. |
| **Data** | Display `dd/mm/aaaa`; ícone calendário 16; desktop: popover; mobile: picker nativo; botão "Hoje" 44. |
| **Checkbox** | Caixa 20×20, raio 6, borda `#7F9086`; marcado `#0E7C66` com check branco; linha inteira clicável com 44 px; label 14/400. |
| **Radio** | Círculo 20; mesmo alvo de 44; agrupar com `fieldset`/`legend`. |
| **Switch** | Trilha 44×24, thumb 20, raio full; ligado `#0E7C66`; label à esquerda, 44 de alvo. |
| **Upload** | Dropzone 200 px de altura, borda tracejada 1,5 px `#7F9086`, raio 16; hover `#E9F5F0`; aceita `.xlsx/.csv`; lista o arquivo com nome, tamanho e "Remover" (44). |

## 3.3 Select e combobox

- **Trigger** idêntico ao input (44/40), com chevron 16 à direita e placeholder "Selecione…" em `#65736B`.
- **Menu desktop:** raio 12, borda `#E3E7DF`, `shadow-sm`, padding 4, largura mínima = trigger, máxima 360 px, altura máxima 320 px com scroll.
- **Item:** 40 px (desktop) / 44 px (mobile), padding 8×12, raio 8; hover `#F6F7F3`; selecionado `#E9F5F0` com check 16 `#0B6453`.
- **Busca** no topo quando houver mais de 8 opções; sticky; autofocus ao abrir no desktop (no mobile, só após toque).
- **Grupos:** label 12/600 muted, padding 8×12.
- **Vazio:** "Nenhum resultado para “{termo}”." + "Limpar busca".
- **Multi-select:** chips dentro do trigger (máx. 2 visíveis + "+N"), altura mínima 44, botão "Limpar seleção" no rodapé do menu.
- **Mobile <640:** vira **bottom sheet** com título "Selecionar {campo}", busca, opções de 48 px e rodapé "Aplicar" no multi; single seleciona e fecha.
- **Teclado:** Enter/Espaço abre; setas navegam; Home/End; Esc fecha e devolve o foco ao trigger; digitação faz typeahead.

## 3.4 Card de métrica

**Anatomia:** label (14/500 muted) → valor (mono 28/32, `kpi-sm`, 500, ink) + unidade (14 mono muted) → delta (12/600, seta 12) → helper (12 muted) → sparkline opcional (32 px, `aria-hidden`).

- Padding 16 mobile / 20 desktop; raio 16; borda 1 px `#E3E7DF`; fundo branco; `shadow-xs`.
- Valor nunca quebra linha; usa `font-variant-numeric: tabular-nums`.
- Delta: positivo `#0B6453` com seta para cima; negativo `#8A3724` com seta para baixo; neutro muted. Sempre com sinal e texto acessível ("4,2% acima do período anterior").
- Grade: 2×2 a partir de 360 px; 4 colunas a partir de 1024. Gap 12/16.
- Card clicável: hover borda `#A6D7C5`, chevron 16 à direita; foco de 2 px; área inteira clicável.
- **Carregando:** skeleton de label (40%) e valor (60%), sem animação de layout.
- **Erro:** valor "—", texto "Não foi possível carregar" e botão de retry 44.
- **Vazio:** valor "—" + helper explicando o que falta ("Sem movimentações no período").

## 3.5 Badges de status

- Altura 24 (sm) / 28 (md); padding 0 8; raio **6**; fonte 12/600; gap 6; ponto 6 px ou ícone 12; borda 1 px.
- Texto sempre presente; o ponto é decorativo (`aria-hidden`).
- Nunca usar badge como botão; para filtro, usar chip (raio 8, removível, 32/44 de altura).

| Variante | Fundo | Texto | Borda | Ponto |
|---|---|---|---|---|
| Sucesso | `#E9F5F0` | `#0B6453` | `#A6D7C5` | `#0E7C66` |
| Alerta | `#FFF7E8` | `#8A5300` | `#F2C46B` | `#D98A0B` |
| Perigo | `#FCEEEA` | `#8A3724` | `#E8A392` | `#C2543C` |
| Neutro | `#EEF1E9` | `#4A5C55` | `#C9D2C4` | `#65736B` |
| Acento | `#F0FAD2` | `#0B1F1C` | `#D7F56B` | `#0E7C66` |

**Mapa de status**

| Status | Variante |
|---|---|
| Em estoque / Ativo | Sucesso |
| Estoque baixo / A vencer / Convite pendente | Alerta |
| Sem estoque / Vencido | Perigo |
| Rascunho / Inativo / Transferência | Neutro |
| Importando | Neutro + spinner 12 |
| Você (na equipe) | Acento |

## 3.6 Tabela desktop × cards mobile

**Tabela (≥1024 px)**

- Container branco, raio 16, borda 1 px, `shadow-xs`; toolbar fora do container.
- Cabeçalho 44 px, sticky, fundo `#F6F7F3`, texto 12/600 `#4A5C55`, sentence case (sem caixa alta).
- Linha 56 px (densa: 48); borda inferior `#E3E7DF`; hover `#F6F7F3`; selecionada `#E9F5F0`.
- Célula: padding 12×16; texto 14; secundário 12 muted; números mono 14 à direita.
- Coluna de checkbox 44; coluna de ações 44; alvo de cada ação 44.
- Ordenação: botão de 44 no `th` com seta 12; `aria-sort="ascending|descending|none"`.
- Barra de seleção: aparece acima da tabela, 56 px, fundo `#0B1F1C`, texto branco, raio 12; "3 selecionados", ações, "Limpar".
- Rodapé 56: "1–25 de 248" (12 mono), seletor 25/50/100, anterior/próxima com 44.
- Scroll horizontal só se inevitável, dentro de `role="region"` com `aria-label` e `tabindex="0"`.

**Card mobile (<1024 px)**

```
┌──────────────────────────────────────────┐
│ Café Torrado 500 g          [Baixo]   ⋯  │
│ CAF-500-UN                               │
│ Centro · Mín. 12               28 un.    │
└──────────────────────────────────────────┘
```

- Card branco, raio 16, borda, padding 16, gap 8; lista com gap 8; sem sombra.
- Nome 16/700 (2 linhas máx.); SKU 12 mono muted; status no topo à direita; saldo 20 mono 600 à direita; linha inferior 12 muted.
- Card inteiro é link; o menu "⋯" é um botão separado de 44 (não aninhar interativos).
- **Prioridade:** P0 nome, saldo, status; P1 SKU, mínimo, local; P2 categoria, atualizado em. P2 não aparece no mobile.

**Estados**

- **Vazio:** substitui a tabela/lista pelo empty state (não renderizar tabela vazia).
- **Carregando:** skeleton com 6 linhas de 56 px ou 6 cards.
- **Erro:** bloco inline com ícone, "Não foi possível carregar os produtos." e "Tentar de novo"; preservar filtros.
- **Sem permissão:** lista em modo leitura, sem checkbox/ações; banner "Você tem acesso somente para leitura."

## 3.7 Dialogs

- Overlay `rgba(11,31,28,.48)`, sem blur.
- Larguras: `sm` 400, `md` 480, `lg` 640, `xl` 800; `max-height: 85vh`; raio 20; `shadow-lg`.
- Header padding 24, título 18/700, descrição 14 muted, fechar 44 no canto (16,16).
- Corpo com scroll próprio; rodapé 24, gap 12, ações à direita no desktop; no mobile, empilhadas full-width (secundária em cima, primária embaixo).
- Foco inicial: primeiro campo; em confirmação destrutiva, no botão "Cancelar".
- Esc fecha (exceto durante processamento); clique fora fecha se não houver dados sujos; se houver, confirmar descarte.
- Trap de foco, `aria-modal="true"`, `aria-labelledby`, scroll do body bloqueado, foco devolvido ao gatilho.
- Nunca abrir diálogo sobre diálogo. Para mais conteúdo, navegar ou substituir o conteúdo.

## 3.8 Bottom sheet

- Só <768 px. Topo raio 20; overlay igual ao dialog; `shadow-lg`.
- Alças: 36×4, `#C9D2C4`, centralizada, margem 8.
- Alturas: automática, 50vh, 90vh; conteúdo com scroll; header e footer sticky.
- Padding 20; footer com `padding-bottom: max(20px, env(safe-area-inset-bottom))`.
- Fechar: botão X 44, arrastar para baixo e Esc. O gesto é extra; nunca o único meio.
- Trap de foco e retorno ao gatilho. Usado em: filtros, select mobile, movimentação, ações rápidas, troca de empresa, chave manual da nota.
- Não empilhar sheets. Um por vez.

## 3.9 Navegação

**Sidebar (≥1024 px)** — 248 px, branca, borda direita 1 px, fixa.

- Topo (64): símbolo 28 + wordmark; seletor de empresa 44 (nome da empresa em 14/600, unidade em 12 muted, chevron 16).
- Seções: "Operação" e "Conta" com label 12/600 muted, padding 8×12.
- Item: 44 px, raio 12, padding 10×12, ícone 20, label 14/500; gap 12. Ativo: fundo `#E9F5F0`, texto `#0A4F42`, ícone `#0B6453`, barra de 3×20 à esquerda. Hover: `#F6F7F3`.
- Itens: Início, Produtos, Movimentos, Importar | Configurações.
- Rodapé: usuário 44 (avatar 32, nome 14/600, e-mail 12 muted), menu com "Perfil", "Ajuda", "Sair".
- Colapsada (768–1023): 72 px, só ícones 20, tooltip no hover/foco, logo só símbolo.

**Top bar**

- Desktop 64, mobile 56, fundo `#F6F7F3` (sem borda) ou branco com borda inferior; sticky.
- Esquerda: breadcrumb 14 muted (máx. 2 níveis) ou logo no mobile.
- Centro (≥1280): busca global 320×40, placeholder "Buscar produto, SKU ou ação…", atalho `Ctrl K` em kbd 12.
- Direita: ajuda 44, notificações 44 (dot 6 lima/âmbar quando houver), avatar 32 com alvo 44.
- Mobile: título da página 16/700 truncado + avatar; sem busca global.

**Bottom bar (<768)** — 64 px + safe area, branca, borda superior.

| Slot | Ícone | Label | Ação |
|---|---|---|---|
| 1 | casa | Início | Dashboard |
| 2 | caixa | Produtos | Lista |
| 3 | **scan** | Escanear | Abre scanner em tela cheia; botão 56, `#0E7C66`, ícone lima 24, elevado 16 px, anel de 4 px na cor do fundo |
| 4 | setas | Movimentos | Lista |
| 5 | grid | Mais | Bottom sheet: Importar, Configurações, Empresas, Ajuda, Sair |

- Item 56×64; ícone 24; label 12/500; ativo `#0B6453`, inativo `#65736B`; indicador de 2×16 acima do label.
- O botão central mantém 44 de alvo e não esconde o label "Escanear".
- "Mais" nunca contém ação primária exclusiva.

**Workspace (multiempresa)**

- Trocar empresa recarrega os dados e mantém a rota atual quando ela existe na outra empresa; senão, vai para Início.
- A empresa ativa aparece na sidebar e no topo do mobile; nunca misturar dados de empresas.
- Unidade: filtro global "Todas as unidades" ou uma unidade; aparece no dashboard, produtos e movimentos.

## 3.10 Toasts

- Desktop: topo à direita, abaixo da top bar (top 80, right 24), largura 360.
- Mobile: acima da bottom bar (`bottom: calc(64px + env(safe-area-inset-bottom) + 12px)`), largura `calc(100% - 32px)`.
- Card branco, raio 12, borda, `shadow-md`, padding 12×16; ícone 20; título 14/600; descrição 14 muted; ação em link 14/600; fechar 44.
- Máximo 3; empilhamento com gap 8; entrar com fade + 8 px de deslocamento.
- Duração: sucesso 4 s; alerta 8 s; erro **persistente** até fechar. Pausar no hover/foco.
- `role="status"` (polite) para sucesso; `role="alert"` (assertive) para erro.
- Não usar toast para erro de campo, validação de formulário ou decisão que exige contexto.

## 3.11 Empty states

**Anatomia:** ícone 24 em círculo 48 `#EEF1E9` → título 16/700 → descrição 14 muted (máx. 360 px) → ações (1 primária + 1 secundária) → dica opcional 12.

- Padding 32/48; centralizado; nunca ocupar a tela inteira quando há navegação.
- Ícone Lucide relacionado ao objeto (caixa, planilha, scan, pessoas), nunca emoji.
- Ação primária clara; secundária quando fizer sentido ("Baixar modelo").
- Não usar dados falsos de exemplo. Se precisar ilustrar, usar esqueleto estático rotulado "exemplo".

| Contexto | Título | Descrição | Ações |
|---|---|---|---|
| Produtos (zero) | Nenhum produto ainda | Cadastre o primeiro item ou importe sua planilha para começar. | Criar produto · Importar planilha |
| Busca/filtro | Nenhum produto encontrado | Tente outro nome ou SKU, ou limpe os filtros. | Limpar filtros |
| Movimentos | Nenhuma movimentação no período | Entradas, saídas e ajustes aparecem aqui. | Registrar movimentação · Alterar período |
| Equipe | Só você nesta empresa | Convide quem opera o estoque para dividir o trabalho. | Convidar pessoa |
| Importações | Nenhuma importação ainda | Envie uma planilha para cadastrar ou atualizar produtos em lote. | Importar planilha · Baixar modelo |
| Unidades | Nenhuma unidade cadastrada | Cadastre a primeira unidade para separar o estoque por local. | Adicionar unidade |
| Lotes | Nenhum lote registrado | Lotes e validades aparecem quando você informa esses dados na entrada. | Registrar entrada |
| Notificações | Nada por aqui | Quando um produto atingir o mínimo, o aviso aparece nesta lista. | — |

## 3.12 Skeletons

- Bloco `#EEF1E9`, raio 8, `pulse` de opacidade 1 → .55 → 1 em 1,6 s.
- Sem gradiente/shimmer (custa performance e distrai).
- Reproduzir o layout real: label 40%, valor 60%, linha 100%.
- Exibir após **150 ms** de espera para evitar flash em respostas rápidas.
- Container com `aria-busy="true"`; skeleton `aria-hidden="true"`; texto sr-only "Carregando…".
- `prefers-reduced-motion`: estático em 55% de opacidade.

## 3.13 Stepper de importação

Etapas: **1 Arquivo · 2 Colunas · 3 Validação · 4 Revisão · 5 Conclusão**.

**Desktop:** horizontal, círculo 28 (número 12/600), conector 1 px, label 12/600 abaixo. Concluído: fundo `#0E7C66`, check branco; atual: borda 2 px `#0E7C66`, texto `#0A4F42`; futuro: borda `#C9D2C4`, texto `#65736B`; erro: borda `#A8452F`, ícone de alerta.
**Mobile:** uma linha "Etapa 3 de 5 · Validação" (14/600) + barra de progresso 4 px `#E3E7DF` com preenchimento `#0E7C66`; sem scroll horizontal.

- Só é possível voltar para etapas concluídas; avançar exige validação.
- `aria-current="step"` na etapa atual; lista ordenada com labels.
- Ao mudar de etapa: foco no `h2` da etapa e anúncio "Etapa 3 de 5: Validação".
- Sair no meio: confirmar descarte; manter o rascunho apenas na sessão atual.

## 3.14 Gráficos

- Linha/área para série temporal; barra para categoria. **Sem pizza/rosca.**
- Altura 240 mobile / 280 desktop; margem interna 8; eixo Y com 4–5 marcas, labels 12 mono muted; eixo X com datas a cada 5–7 pontos.
- Grade horizontal 1 px `#E3E7DF`; sem grade vertical; sem 3D.
- Séries: **Entradas** `--color-primary-600` sólida; **Saídas** `--color-chart-neutral` tracejada (4 2). Máx. 2 séries. Legenda com linha + label 12.
- Tooltip branco, raio 8, `shadow-sm`, data 12 muted + valores mono 12.
- Ponto de "hoje" pode usar lima como marcador (não como linha).
- **Acessível:** `<figure>` + `<figcaption>`; resumo textual ("Nas últimas 4 semanas, as saídas superaram as entradas em 320 un."); botão "Ver dados em tabela" que abre uma tabela com as mesmas séries; legenda não depende só de cor (sólida × tracejada).
- Estados: skeleton de 240 px; vazio com eixo e mensagem "Sem dados no período"; erro inline com retry.
- Animação de 300 ms só na entrada; desligada em reduced motion.

## 3.15 Padrões de composição

| Padrão | Especificação |
|---|---|
| **Page header** | Título 24/32 + subtítulo 14 muted; ações à direita (1 primária + 1 secundária); mobile empilha, primária full-width quando for formulário. |
| **Tabs** | Altura 44; label 14/600; ativo `#0B6453` com barra inferior 2 px `#0E7C66`; inativo `#4A5C55`; scroll horizontal com máscara suave <640; `role="tablist"` e setas. |
| **Filtros** | Desktop inline (campos 36–40 de altura, labels 12); mobile: busca + botão "Filtros" 44 com contador; chips ativos removíveis; "Limpar filtros". |
| **Menu de ações** | Botão "⋯" 44; menu 240, itens 40/44, ícone 16; destrutivo em `#8A3724` separado por divisor. |
| **Tooltip** | Só para complementar, nunca para informação essencial; 240 px, 12/400, fundo `#0B1F1C`, texto branco, 80 ms de atraso; fecha com Esc. |
| **Alerta inline** | Ícone 20 + título 14/600 + texto 14 + ação; variantes info (`primary-50`/`primary-800`), alerta (`warning-50`/`warning-700`), erro (`danger-50`/`danger-700`), sucesso (`primary-50`/`primary-700`); `role="alert"` só em erro dinâmico. |
| **Banner de contexto** | Topo da página, full-width dentro do conteúdo: modo leitura, offline, empresa em teste. Ícone + texto + ação; não fecha sozinho. |
| **Botão de pular** | "Pular para o conteúdo", 44, canto superior esquerdo, visível só no foco; `href="#conteudo"`. |

---

# 4. Wireframes

Convenções: cada tela assume o shell da seção 3.9. "Conteúdo" = largura máxima 1200 px com padding 32 no desktop. A ordem dos blocos abaixo é a ordem do DOM.

## 4.1 Login e cadastro

**Objetivo:** entrar em menos de 30 segundos, com confiança e sem ruído. **Fluxo:** login → dashboard; cadastro → confirmação de e-mail → dashboard vazio com onboarding.

**Desktop (≥1024)** — painel de marca 44% / formulário 56%.

```
┌───────────────────────────────┬──────────────────────────────────────────┐
│ MARCA · fundo #0B1F1C         │ FORMULÁRIO · fundo #F6F7F3              │
│                               │                                          │
│  ▮ Estoqueia                  │   Entrar na sua conta                    │
│                               │   Use o e-mail cadastrado na empresa.    │
│  Estoque sob controle,        │                                          │
│  sem planilha.                │   E-mail                                 │
│                               │   [ nome@empresa.com.br              ]   │
│  • Saldo por unidade          │   Senha                                  │
│  • Importação em minutos      │   [ .........................  [ver] ]   │
│  • Nota fiscal por QR Code    │   [x] Manter conectado    Esqueci a senha│
│                               │   [              Entrar              ]   │
│  Feito para pequenos e        │                                          │
│  médios negócios.             │   Ainda não tem conta? Criar conta       │
│                               │                                          │
└───────────────────────────────┴──────────────────────────────────────────┘
```

- Painel de marca: logo invertido 40, headline `display` 40/44 branco, 3 bullets 14 com check lima, rodapé 12 em `#A6D7C5`; padrão de barras do símbolo a 96 px, opacidade 6%, sem animação.
- Formulário: coluna 400, centralizada verticalmente; `h1` 32; campos 40; botão primary full-width 44.

**Mobile (<768):** logo 32 + wordmark; `h1` 24; formulário full-width com padding 16; painel de marca não aparece; links com alvo 44. Teclado: `autocomplete` correto, botão "Entrar" visível sem scroll em 360×640.

**Cadastro:** nome (autocomplete `name`), nome da empresa (`organization`), e-mail, senha (mín. 8, medidor discreto de 3 níveis sem bloquear), checkbox de termos com link. CTA "Criar conta". Texto final "Já tem conta? Entrar".

**Estados**

| Estado | Comportamento |
|---|---|
| Enviando | Botão "Entrando…" com spinner, campos readonly, link de recuperação desabilitado. |
| Credenciais inválidas | Alerta inline acima do formulário (ícone + "E-mail ou senha incorretos. Confira e tente de novo."), borda `danger` nos dois campos, foco na senha, senha limpa, e-mail mantido. **Sem toast.** |
| Muitas tentativas | Alerta inline "Muitas tentativas em pouco tempo. Aguarde alguns instantes e tente de novo." |
| Sessão expirada | Alerta informativo "Sua sessão expirou. Entre de novo para continuar." |
| Erro de rede/500 | Alerta inline com "Não foi possível conectar. Verifique sua internet e tente de novo." + "Tentar de novo"; preservar valores. |
| E-mail já cadastrado | Erro sob o campo + link "Entrar" e "Recuperar senha". |
| Conta não verificada | Tela "Confirme seu e-mail" com endereço, "Reenviar e-mail" (cooldown 60 s) e "Trocar e-mail". |

**Acessibilidade:** `h1` único, labels visíveis, erro com `aria-describedby`, `aria-invalid`, resumo de erro no topo no submit, autofocus no e-mail ao abrir, botão "ver senha" com `aria-pressed`.

## 4.2 Dashboard

**Objetivo:** responder em 5 segundos "como está meu estoque e o que precisa de ação?". **Fluxo:** dashboard → lista filtrada (baixo estoque) / produto / movimentação.

```
Início                                              [30 dias v]  [Exportar]
Olá, Marina. Aqui está a Mercado Bom Preço.        Unidade: Todas v

┌ Alerta ──────────────────────────────────────────────────────────────┐
│ ▲ 3 produtos abaixo do mínimo                       Repor agora →    │
└──────────────────────────────────────────────────────────────────────┘

┌ Valor em estoque ─┐ ┌ Itens em estoque ─┐ ┌ Abaixo do mínimo ─┐ ┌ Movimentos ──┐
│ R$ 128.450,00     │ │ 1.842 un.         │ │ 3                 │ │ 128          │
│ +4,2% vs. 30 dias │ │ +2,0% vs. 30 dias │ │ para repor        │ │ nos 30 dias  │
└───────────────────┘ └───────────────────┘ └───────────────────┘ └──────────────┘

┌ Entradas e saídas · 30 dias ───────────────┐ ┌ Repor estoque ─────────────┐
│                                            │ │ Café 500 g      8/12  →    │
│   [linha verde sólida + linha tracejada]   │ │ Açúcar 1 kg     4/10  →    │
│   ● Entradas   ● Saídas      [Ver tabela]  │ │ Detergente 500  2/6   →    │
└────────────────────────────────────────────┘ └────────────────────────────┘

┌ Últimas movimentações ─────────────────────────────────────────────────┐
│ ↓ Saída    Café Torrado 500 g      −2 un.   hoje, 14h30   Marina      │
│ ↑ Entrada  Açúcar Refinado 1 kg   +24 un.   hoje, 11h05   Diego       │
│                                        Ver todas as movimentações →    │
└────────────────────────────────────────────────────────────────────────┘
```

**Blocos e regras**

1. **Saudação + contexto** (h1 24/32): primeira visita usa "Olá, {nome}."; depois, "Visão geral". Empresa e unidade sempre visíveis. Período 7/30/90 dias (select 40) e "Exportar" (secondary 40).
2. **Alerta de baixo estoque:** só existe quando há itens; fundo `warning-50`, ícone, link "Repor agora" para `/produtos?status=low`. Se zero, não renderizar.
3. **KPIs:** 4 cards; 2×2 no mobile; 4 no desktop. "Abaixo do mínimo" em alerta. Delta só quando há base de comparação; senão "—".
4. **Gráfico:** 2 séries; período do filtro; legenda + "Ver tabela". No mobile, altura 200 e labels de eixo a cada 7 dias.
5. **Repor estoque:** top 5 por criticidade (saldo/mínimo), produto + "8/12" mono + link; cabeçalho "Repor estoque" com "Ver todos".
6. **Últimas movimentações:** 5 itens; tipo (ícone + texto), produto, quantidade assinada mono, horário relativo, usuário; link para a lista.

**Estados**

| Estado | Comportamento |
|---|---|
| Carregando | Skeleton do layout inteiro (KPI, gráfico, listas); sem spinner central. |
| Empresa nova (vazia) | Substituir KPI/gráfico por "Comece por aqui": 3 passos (1. Cadastre um produto; 2. Importe sua planilha; 3. Convide sua equipe), progresso e CTAs "Criar produto"/"Importar planilha"; link "Pular por agora". |
| Sem movimentações no período | Gráfico vazio com eixo e "Sem movimentações nos últimos 30 dias." + "Registrar movimentação". |
| Erro parcial | Cada bloco falha isolado com "Não foi possível carregar" + retry; o restante permanece. |
| Sem permissão de leitura | Banner "Seu perfil não tem acesso ao resumo financeiro." e KPIs de valor ocultos. |
| Offline | Banner "Você está sem conexão. Os dados podem estar desatualizados." com horário da última atualização. |

**Acessibilidade:** `h1` "Visão geral"; cada KPI é um `<section aria-labelledby>`; gráfico com resumo textual e tabela alternativa; ordem de foco natural (filtros → alerta → KPIs → gráfico → listas).

## 4.3 Produtos

### 4.3.1 Lista

**Objetivo:** encontrar um item e agir (ver, movimentar, editar) com o mínimo de cliques. **Fluxo:** lista → detalhe; lista → novo produto; lista → importar.

```
Produtos                                        [Importar]  [+ Novo produto]
248 produtos · 3 abaixo do mínimo

[ Buscar por nome ou SKU…        ] [Status v] [Categoria v] [Unidade v] [Limpar]
┌───┬──────────────────────┬───────────┬────────────┬───────┬────────┬───────────┬─────┐
│ ☐ │ Produto              │ SKU       │ Categoria  │ Saldo │ Mínimo │ Status    │  ⋯  │
├───┼──────────────────────┼───────────┼────────────┼───────┼────────┼───────────┼─────┤
│ ☐ │ Café Torrado 500 g   │ CAF-500   │ Mercearia  │   28  │   12   │ ● Baixo   │  ⋯  │
│ ☐ │ Açúcar Refinado 1 kg │ ACU-001   │ Mercearia  │  140  │   40   │ ● Em estoque│ ⋯ │
│ ☐ │ Detergente 500 ml    │ DET-500   │ Limpeza    │    0  │    6   │ ● Sem estoque│⋯ │
└───┴──────────────────────┴───────────┴────────────┴───────┴────────┴───────────┴─────┘
1–25 de 248                                    [25 por página v]   [ < ]  [ > ]
```

**Toolbar**

- Título 24/700 + contagem 14 muted ("248 produtos"); se houver filtro, "32 de 248".
- Ações: "Importar" secundária (desktop) e "Novo produto" primária. Mobile: "Novo produto" 44 no header; importar fica em "Mais".
- Busca 320–400 px no desktop; full-width no mobile; debounce 300 ms; busca por nome, SKU e código de barras.
- Filtros: status, categoria, unidade; desktop inline; mobile em bottom sheet com "Aplicar" e contador. Chips ativos abaixo, com "Limpar filtros".

**Colunas desktop**

| Coluna | Largura | Conteúdo | Prioridade |
|---|---:|---|---|
| Checkbox | 44 | Seleção | — |
| Produto | min 240 | Nome 14/600 + variante 12 muted | P0 |
| SKU | 120 | Mono 12 | P1 |
| Categoria | 140 | 14 | P2 (≥1280) |
| Local | 120 | 14 | P2 (≥1280) |
| Saldo | 96 | Mono 14/600 à direita | P0 |
| Mínimo | 88 | Mono 14 à direita | P1 |
| Status | 120 | Badge | P0 |
| Atualizado | 120 | 12 muted | P2 (≥1280) |
| Ações | 44 | Menu | — |

Em 1024–1279, esconder Categoria, Local e Atualizado. Nunca esconder Saldo ou Status.

**Card mobile**

```
┌──────────────────────────────────────────────┐
│ Café Torrado 500 g              [Baixo]   ⋯  │
│ CAF-500-UN                                   │
│ Centro · Mín. 12                   28 un.    │
└──────────────────────────────────────────────┘
```

- Ordem: nome (2 linhas), status, SKU, local + mínimo, saldo 20 mono.
- Ações do card: toque abre detalhe; "⋯" abre sheet com "Movimentar", "Editar", "Copiar SKU", "Arquivar".
- Paginação: "Carregar mais" de 25 em 25 (não usar scroll infinito). Mostrar "Mostrando 25 de 248".

**Estados**

| Estado | Comportamento |
|---|---|
| Carregando | 6 skeletons de linha/card. |
| Vazio (zero produtos) | Empty "Nenhum produto ainda" com "Criar produto" e "Importar planilha". |
| Vazio por filtro | "Nenhum produto encontrado" + "Limpar filtros"; manter busca visível. |
| Erro | Inline com retry; filtros preservados; não limpar seleção. |
| Selecionados | Barra escura acima da tabela: "3 selecionados", "Arquivar", "Exportar", "Limpar". Ações em lote pedem confirmação. |
| Sem permissão | Sem checkbox e sem "Novo produto"; banner de leitura. |
| Produto arquivado | Não aparece por padrão; filtro "Arquivados" no menu de status. |

### 4.3.2 Detalhe do produto

**Objetivo:** ver saldo, histórico e dados cadastrais; iniciar movimentação. **Fluxo:** lista → detalhe → editar/movimentar; voltar preserva filtros e scroll.

```
Produtos / Café Torrado 500 g                     [Editar]  [Movimentar]
Café Torrado 500 g          [Estoque baixo]      ⋯
CAF-500-UN  [copiar]  ·  Mercearia  ·  Atualizado hoje, 14h30

┌ Saldo total ──┐ ┌ Mínimo ──┐ ┌ Custo médio ─┐ ┌ Valor em estoque ─┐
│ 28 un.        │ │ 12 un.   │ │ R$ 18,90     │ │ R$ 529,20          │
└───────────────┘ └──────────┘ └──────────────┘ └────────────────────┘

[ Visão geral ] [ Movimentações ] [ Lotes e validade ] [ Dados ]
┌───────────────────────────────────────────────┬───────────────────────┐
│ Saldo por unidade                             │ Ficha                 │
│ Centro            28 un.                      │ Local padrão: Centro  │
│ Depósito          12 un.                      │ Fornecedor: —         │
│                                               │ Cód. de barras: ...   │
│ Últimas movimentações                         │ Criado em: 02/11/2026 │
│ ↓ Saída  −2 un.  hoje, 14h30                  │ Atualizado: hoje      │
│ ↑ Entrada +10 un. ontem, 09h12                │                       │
└───────────────────────────────────────────────┴───────────────────────┘
```

- **Header:** voltar 44; nome `h1` 24/32; status; SKU mono com botão copiar 44 ("SKU copiado."); ações "Editar" (secondary) e "Movimentar" (primary); "⋯" com "Duplicar", "Exportar histórico", "Arquivar".
- **Resumo:** 4 cards (2×2 mobile); saldo total em destaque; se houver mais de uma unidade, "Saldo por unidade" na coluna principal.
- **Tabs:** Visão geral (padrão), Movimentações (lista filtrada pelo produto), Lotes e validade, Dados (formulário de edição). Trocar de tab não recarrega a página; preservar na URL (`?tab=`).
- **Coluna lateral 320:** ficha com local padrão, fornecedor, código de barras, criado/atualizado; em mobile, vira seção abaixo das tabs.
- **Ações contextuais:** "Ajustar saldo" dentro de "Movimentar"; "Arquivar" só no menu.

**Estados**

| Estado | Comportamento |
|---|---|
| Carregando | Skeleton do header + 4 cards + 3 linhas. |
| Não encontrado/arquivado | Página 404 interna: "Não encontramos este produto. Ele pode ter sido arquivado." + "Ver produtos" e "Reativar" se tiver permissão. |
| Arquivado | Banner "Este produto está arquivado e não aparece nas listas." + "Reativar". |
| Saldo negativo | Badge de perigo "Saldo negativo" + alerta explicando e link "Ajustar saldo". |
| Lotes vencidos | Alerta no topo da tab "Lotes e validade" com contagem e link para filtrar. |
| Sem permissão | Ações ocultas; banner de leitura. |

## 4.4 Importação (5 etapas)

**Objetivo:** transformar uma planilha em produtos sem medo de errar. **Formato:** página inteira (não modal), conteúdo 880 px, stepper no topo, rodapé fixo com "Voltar" e ação primária. Sair no meio pede confirmação.

**Etapas**

| # | Etapa | Objetivo | Conteúdo | Ação primária |
|---|---|---|---|---|
| 1 | Arquivo | Escolher a planilha | Dropzone 200, formatos, limite, "Baixar modelo", últimas importações | "Ler planilha" |
| 2 | Colunas | Dizer o que é cada coluna | Lista coluna do arquivo → campo do Estoqueia, prévia de 5 linhas | "Continuar" |
| 3 | Validação | Mostrar o que impede a importação | Resumo (válidas/avisos/erros), tabela de erros, download | "Continuar" |
| 4 | Revisão | Confirmar o impacto | Novos × atualizados, modo de atualização, amostra | "Importar {n} produtos" |
| 5 | Conclusão | Confirmar e sair | Progresso, resultado, relatório | "Ver produtos" |

**Etapa 1 — Arquivo**

```
Importar planilha                                   [Sair]
① Arquivo ─ ② Colunas ─ ③ Validação ─ ④ Revisão ─ ⑤ Conclusão

┌──────────────────────────────────────────────────────────┐
│                       ↑                                  │
│            Arraste sua planilha aqui                     │
│            ou selecione um arquivo                        │
│            .xlsx ou .csv · até 10 MB · 5.000 linhas       │
└──────────────────────────────────────────────────────────┘
Baixar modelo   ·   Como preparar a planilha
```

- Aceitar `.xlsx` e `.csv`; recusar outros com erro inline. Um arquivo por vez.
- Após selecionar: card do arquivo (nome, tamanho, "Trocar"), checkbox "A primeira linha é cabeçalho" (ligado) e "Continuar".
- "Baixar modelo" gera CSV com colunas obrigatórias e uma linha de exemplo.
- Últimas importações (3): data, arquivo, resultado e link "Ver relatório".
- Erros de leitura: "Não foi possível ler o arquivo. Confira se ele não está protegido por senha." / "A planilha está vazia. Inclua pelo menos uma linha de produto."

**Etapa 2 — Colunas**

```
┌ Planilha: estoque_novembro.xlsx · 248 linhas ─────────────────┐
│ Coluna do arquivo        →  Campo no Estoqueia                │
│ Código        (CAF-500)  →  [ SKU              v ] ✓          │
│ Descrição     (Café...)  →  [ Nome             v ] ✓          │
│ Qtd           (28)       →  [ Saldo            v ] ✓          │
│ Preço         (18,90)    →  [ Custo unitário   v ]            │
│ Depósito      (Centro)   →  [ Ignorar          v ]            │
│                                                               │
│ Prévia (5 primeiras linhas)                          [ver]    │
│ Código    Descrição           Qtd    Preço                    │
│ CAF-500   Café Torrado 500 g  28     18,90                    │
└───────────────────────────────────────────────────────────────┘
[Voltar]                                          [Continuar]
```

- Auto-mapear por nome/posição e marcar com ✓ os campos reconhecidos; destacar "Revisar" quando ambíguo.
- Campos obrigatórios: **SKU, Nome, Saldo**. Opcionais: Custo unitário, Mínimo, Unidade, Categoria, Local, Código de barras, Validade.
- Um campo de destino só pode ser usado uma vez (os demais ficam desabilitados com "já mapeado").
- "Continuar" fica habilitado; se faltar obrigatório, mostra erro inline sob a linha e foca no primeiro. Texto de apoio: "Mapeie SKU, Nome e Saldo para continuar."
- Checkbox "Lembrar este mapeamento" (salva por empresa).
- Prévia limitada a 5 linhas; scroll horizontal dentro de `role="region"`.

**Etapa 3 — Validação**

```
① ② ③ Validação ─ ④ ⑤

┌ 231 válidas ┐ ┌ 12 avisos ┐ ┌ 5 erros ┐
[ Todas ] [ Válidas ] [ Avisos ] [ Erros ]

┌ Linha ┬ Coluna ┬ Problema                          ┬ Valor     ┐
│ 14    │ SKU    │ SKU vazio                           │ —         │
│ 22    │ SKU    │ SKU repetido na planilha            │ CAF-500   │
│ 31    │ Saldo  │ Não é um número                     │ "vinte"   │
└───────┴────────┴─────────────────────────────────────┴───────────┘
[Baixar erros (.csv)]                 [Reenviar planilha corrigida]
```

- Linhas com erro **não** podem ser importadas; avisos podem ser ignorados com checkbox ("Importar mesmo assim as 12 linhas com aviso").
- Agrupar por tipo de problema; cada linha mostra número, coluna, mensagem, valor e link "Ir para a linha" (rola a prévia).
- "Reenviar planilha corrigida" volta à etapa 1 mantendo o mapeamento.
- Se zero erros: resumo em verde, texto "Tudo certo para revisar." e CTA "Continuar".
- Se tudo falhar: empty de erro "Nenhuma linha pôde ser lida. Confira o mapeamento e o formato dos dados." + "Voltar ao mapeamento".

**Etapa 4 — Revisão**

```
Resumo da importação
┌ Criar 180 produtos ┐ ┌ Atualizar 68 existentes ┐ ┌ Ignorar 0 ┐

Como tratar produtos que já existem (mesmo SKU)?
(•) Atualizar os dados e o saldo          ( ) Apenas adicionar novos

⚠ O saldo dos 68 produtos existentes será substituído pelo valor da planilha.
[ ] Entendi que o saldo atual será substituído

Amostra: 5 primeiros produtos                    [Ver todos os 248]
```

- Contagens grandes em mono; "Criar" e "Atualizar" com definições curtas.
- A confirmação de sobrescrita é obrigatória quando houver atualização.
- "Voltar" preserva tudo; "Importar 248 produtos" é a única ação primária.
- Se o usuário não tiver permissão para criar produtos, bloquear aqui com explicação e link para solicitar acesso.

**Etapa 5 — Conclusão**

- Durante: barra de progresso determinada ("Importando 132 de 248…"), texto 14, sem botão de cancelar (evita estado parcial); `aria-live="polite"` a cada 25%.
- Sucesso: ícone check 32 em círculo `primary-50`; título "248 produtos importados"; detalhe "180 criados, 68 atualizados"; ações "Ver produtos" (primary), "Baixar relatório" (secondary), "Importar outro arquivo" (ghost).
- Parcial: "Importamos 240 de 248 linhas. 8 falharam." + "Baixar relatório" + "Tentar novamente as 8 linhas".
- Falha total: "Não foi possível concluir a importação. Nenhum produto foi alterado." + "Tentar de novo" e "Falar com suporte".
- O resultado fica em `/importacoes/{id}` e pode ser reaberto.

**Estados transversais:** rascunho só na sessão; aviso ao recarregar/sair; sem permissão (banner); offline (banner + bloqueio da etapa 5); empresas diferentes não compartilham mapeamento.

## 4.5 Captura de nota fiscal (NFC-e) e revisão

**Objetivo:** dar entrada em uma nota em menos de 1 minuto, corrigindo o que a máquina não resolve. **Entrada:** botão central da bottom bar, atalho no dashboard e na lista de movimentos. **Formato:** tela cheia, fundo `#0B1F1C`.

**Tela de câmera**

```
┌──────────────────────────────────────┐
│ ✕          Escanear nota             │
│                                      │
│        ┌──────────────────┐          │
│        │                  │          │
│        │    viewfinder    │          │
│        │      264×264     │          │
│        └──────────────────┘          │
│                                      │
│   Aponte para o QR Code da nota      │
│   Mantenha o código dentro do quadro │
│                                      │
│   [ lanterna ]        [ galeria ]    │
│   Digitar chave de acesso            │
└──────────────────────────────────────┘
```

- Antes da câmera: tela de permissão com título "Para ler a nota, precisamos da câmera.", texto curto e botões "Permitir câmera" (accent sobre tinta) e "Digitar chave" (ghost claro). Se negada: instruções para reativar + chave manual (sempre disponível).
- Viewfinder 264×264 centralizado; cantos em lima (24×3); scrim `rgba(11,31,28,.64)` fora do quadro; sem moldura animada.
- Controles 48: fechar (X), lanterna (toggle com `aria-pressed`), galeria. "Digitar chave de acesso" 44, sublinhado.
- Detecção: vibração curta (50 ms) se suportado + anúncio "QR Code lido. Consultando nota."; sem som.
- Processando: overlay com spinner e "Consultando nota…"; timeout de 10 s com "A nota está demorando para responder." + "Tentar de novo".
- Erros: QR inválido ("Não conseguimos ler este QR Code. Aproxime a câmera e tente de novo."), documento não suportado ("Este código não parece ser uma nota fiscal."), rede ("Sem conexão. Tente de novo quando estiver online."), permissão, nota de outra empresa ("Esta nota pertence a outra empresa.").
- Manual: campo de 44 dígitos, agrupado em 4, aceita colar, valida comprimento antes de consultar; erro "A chave precisa ter 44 dígitos.".

**Tela de revisão**

```
Revisar nota                                    [Cancelar]
Mercado Bom Preço · 02/12/2026 · R$ 184,40
Chave 5226 0612 ... 4412  [copiar]
Unidade de destino: [ Centro v ]

8 de 10 itens encontrados                    [ Criar 2 produtos ]
┌───────────────────────────────────────────────────────────────────┐
│ ☑ Café Torrado 500 g      CAF-500    [− 2 +]   R$ 18,90   R$ 37,80│
│   Encontrado pelo código de barras                                │
│ ☑ Açúcar Refinado 1 kg    ACU-001    [− 1 +]   R$ 4,20    R$ 4,20 │
│   Sugestão por nome · confirmar                                   │
│ ☐ Açúcar Mascavo 1 kg     —          [− 1 +]   R$ 9,90    R$ 9,90 │
│   (•) Criar produto  ( ) Vincular existente  ( ) Ignorar          │
└───────────────────────────────────────────────────────────────────┘

Total dos itens: R$ 182,40     Total da nota: R$ 184,40
⚠ A soma difere do total da nota. Confira quantidades e custos.

[ Cancelar ]                                  [ Confirmar entrada ]
```

- Cabeçalho: emitente, data, total e chave truncada com copiar. Sempre mostrar a unidade de destino (pré-selecionada conforme filtro global) e permitir trocar.
- Itens: checkbox de inclusão (ligado por padrão), nome, SKU ou "não cadastrado", stepper 44, custo unitário editável (mono), subtotal mono. Confiança: "código de barras" (alta) vs "sugestão por nome" (exige confirmação).
- Não cadastrado: 3 opções em radio — criar produto (nome editável inline), vincular a existente (combobox por nome/SKU), ignorar. "Criar todos os não cadastrados" no topo quando houver 2+.
- Totais recalculam ao editar; divergência é alerta, não bloqueio, mas exige confirmação ("Confirmar mesmo assim").
- Rodapé fixo: resumo "10 itens · 14 un. · R$ 184,40" e CTA "Confirmar entrada"; desabilitado só durante envio, com "Registrando…".
- Sucesso: "Nota importada." + "10 itens, R$ 184,40" + "Ver movimentação" (primary) e "Escanear outra" (secondary).
- **Duplicada:** "Esta nota já foi importada em 02/12/2026 por Marina." + link "Ver movimentação"; bloquear nova entrada.
- Nota sem itens reconhecidos: empty "Nenhum item desta nota foi encontrado." + "Cadastrar produtos manualmente" / "Digitar chave".
- Cancelar com alterações: confirmar descarte.

**Acessibilidade:** a câmera é `aria-hidden` (não há informação útil na imagem); instruções e estados em texto; anúncios via `aria-live`; todos os controles com 48; fluxo por teclado no manual; na revisão, foco no `h1` e resumo de itens; steppers com labels "Diminuir quantidade de Café Torrado".

## 4.6 Movimentações

**Objetivo:** auditar o que entrou e saiu, por quem e por quê; registrar um movimento em menos de 30 segundos. **Fluxo:** lista → novo movimento (dialog/sheet) → produto atualizado; lista → detalhe do produto.

```
Movimentações                                       [+ Nova movimentação]
[ Tipo v ] [ Período v ] [ Produto… ] [ Unidade v ] [ Limpar ]  [Exportar]

Hoje
↓ Saída     Café Torrado 500 g      CAF-500       −2 un.    Venda      14h30  Marina
↑ Entrada   Açúcar Refinado 1 kg    ACU-001      +24 un.    Compra     11h05  Diego
↕ Ajuste    Detergente 500 ml       DET-500       +4 un.    Inventário 09h40  Marina

Ontem
↓ Saída     Café Torrado 500 g      CAF-500       −1 un.    Venda      18h12  Diego
                                                      [Carregar mais]
```

- Agrupar por dia ("Hoje", "Ontem", "02/12/2026") com cabeçalho sticky 12/600 muted.
- Linha desktop: tipo (ícone + label), produto, SKU mono, quantidade assinada mono (entrada `#0B6453`, saída ink, ajuste ink), saldo após mono muted, motivo, unidade, usuário, hora. Em <1280, esconder saldo após e unidade.
- Mobile: ícone + produto + quantidade à direita; segunda linha "Venda · 14h30 · Marina"; toque abre o detalhe do produto, "⋯" abre sheet com "Ver produto", "Registrar saída".
- Filtros desktop em linha; mobile em sheet com "Aplicar". Período padrão 30 dias; opções 7/30/90, mês atual, personalizado.
- Exportar CSV respeita filtros; toast com link "Baixar arquivo" quando pronto.
- Vazio: "Nenhuma movimentação no período." + "Registrar movimentação" e "Alterar período".

**Nova movimentação** — dialog 560 no desktop / sheet 90vh no mobile.

```
Registrar movimentação
[ Entrada ] [ Saída ] [ Ajuste ] [ Transferência ]

Produto              [ Buscar nome ou SKU…        ]
Unidade              [ Centro v ]
Quantidade           [ −   2   + ]     un.
Custo unitário       [ R$  18,90 ]     (opcional)
Motivo               [ Compra v ]
Documento            [ NF 12345 ]      (opcional)
Data                 [ 11/12/2026 ]
Observação           [                    ]  (opcional)

Saldo atual 28 un. → Novo saldo 30 un.
[ Cancelar ]                        [ Registrar entrada ]
```

| Tipo | Campos específicos | Regras |
|---|---|---|
| Entrada | Quantidade, custo unitário, motivo (Compra, Devolução, Bonificação, Outro), documento | Custo vazio não altera o custo médio; mostrar "Novo saldo". |
| Saída | Quantidade, motivo (Venda, Perda, Avaria, Uso interno, Outro), documento | Bloquear acima do saldo: "Saldo insuficiente: há 8 un. disponíveis." Link "Ajustar saldo". |
| Ajuste | "Saldo contado" (não quantidade), motivo, observação obrigatória | Preview "28 → 32 (+4)"; registrar o delta, não o valor absoluto. |
| Transferência | Origem, destino, quantidade | Origem ≠ destino; bloqueia acima do saldo de origem; mostra os dois saldos. |

- Produto: combobox com busca por nome/SKU, mostra saldo atual e unidade. Criar produto não é permitido dentro do formulário; o link "Cadastrar produto" abre em nova aba, preservando os dados preenchidos.
- Motivo: select obrigatório; "Outro" exige observação (mín. 3 caracteres).
- Data: padrão agora; permitir retroativa com permissão; nunca futura.
- Validação no submit, com resumo se 3+ erros. Preview do saldo em tempo real (mono).
- Sucesso: toast "Movimentação registrada. Novo saldo: 30 un." + linha destacada na lista por 2 s (sem animação em reduced motion).
- Falha: manter dados, erro inline; erro de concorrência ("O saldo mudou enquanto você editava. Revise o novo saldo: 26 un.") com "Recarregar saldo".

**Estados:** carregando (skeleton de 8 linhas), erro (retry), sem permissão (somente leitura + exportar), offline (bloquear criação, manter consulta em cache com aviso).

## 4.7 Configurações e equipe

**Objetivo:** administrar empresa, unidades, pessoas e preferências sem sair do lugar. **Layout:** subnavegação de 200 px à esquerda (≥1024) ou tabs horizontais scrolláveis (<1024), conteúdo 720 px.

```
Configurações
┌ Empresa ────────┬─────────────────────────────────────────────┐
│ Empresa         │ Dados da empresa                            │
│ Unidades        │ Nome      [ Mercado Bom Preço          ]    │
│ Equipe          │ CNPJ      [ 12.345.678/0001-90         ]    │
│ Plano           │ Segmento  [ Mercearia v ]                   │
│ Notificações    │ Fuso      [ America/Sao_Paulo v ]           │
│                 │                                       [Salvar]│
└─────────────────┴─────────────────────────────────────────────┘
```

**Empresa:** logo (upload 1 MB, preview 64), nome, CNPJ (máscara, validação de dígitos), segmento, fuso, endereço. "Salvar alterações" fixo no rodapé do formulário; toast de sucesso. Só administrador edita; demais veem em leitura.

**Unidades:** lista de cards (nome, código, endereço, responsável, "Padrão"). "Adicionar unidade" abre dialog 480 (nome, código, endereço, responsável). Não permitir excluir a última unidade nem a padrão sem promover outra. Arquivar em vez de excluir quando houver histórico.

**Equipe**

```
Equipe                                      [ Convidar pessoa ]
3 pessoas · 1 convite pendente

┌ Nome / e-mail ──────────────┬ Papel ────────┬ Unidades ┬ Último acesso ┬ ⋯ ┐
│ Marina Alves                │ Administrador │ Todas    │ hoje, 14h30   │ ⋯ │
│ marina@empresa.com.br       │               │          │               │   │
│ Diego Souza                 │ Operador      │ Centro   │ ontem         │ ⋯ │
│ Você                        │ Administrador │ Todas    │ agora         │ ⋯ │
└─────────────────────────────┴───────────────┴──────────┴───────────────┴───┘
Convites pendentes
│ ana@empresa.com.br · Operadora · enviado há 2 dias  [Reenviar] [Cancelar] │
```

- Mobile: cards com nome/e-mail, badge de papel, unidades e "⋯" (sheet com "Alterar papel", "Unidades", "Remover acesso").
- **Convidar:** dialog 480 — e-mail, papel (Administrador, Operador, Leitor), unidades (todas ou seleção), mensagem opcional (200 caracteres). CTA "Enviar convite". Sucesso: "Convite enviado para {email}.".
- **Papéis:** Administrador (tudo, empresa, equipe, plano); Operador (produtos, movimentos, importação, scanner; não gerencia equipe/plano); Leitor (vê e exporta; não edita). Mostrar matriz resumida em "Ver permissões" (tabela 3 colunas).
- **Remover:** confirmação com nome e consequência ("A pessoa perde o acesso imediatamente. O histórico é mantido."). Bloquear remover o último administrador: "A empresa precisa de pelo menos um administrador ativo."
- **Plano:** uso atual (produtos, usuários, importações do mês) com barras; dados de cobrança somente leitura; link para o provedor. Não inventar preços nem prazos nesta tela.
- **Notificações:** toggles (44) para "Avisar quando o saldo atingir o mínimo", "Resumo semanal por e-mail", "Novo convite aceito"; e-mail de destino. Salvar automático com toast.
- **Estados:** sem permissão (banner "Só administradores podem editar esta seção."), convite expirado (badge + reenviar), carregando (skeleton de formulário/lista), erro (retry), última unidade/administrador (bloqueio explicado).

---

# 5. Microcopy

**Tom:** um colega organizado — direto, humano, sem drama e sem gíria. Fala o que aconteceu e o que fazer agora. Trata o usuário por "você" implícito. Assume responsabilidade quando o erro é nosso.

**Regras**

- Sentence case. Sem exclamação. Sem "Oops", "Ops", "Eita", "Uau", "Uhul".
- Sem culpar ("você digitou errado" → "Confira o SKU e tente de novo").
- Erro = fato + próximo passo, em até 2 frases. Sem código técnico na mensagem principal.
- Botão = verbo + objeto ("Criar produto", não "Enviar"). Nunca "OK"/"Sim" isolados.
- Vazio = o que aparecerá + ação para começar.
- Sucesso = confirmação + próximo passo quando útil.
- Números no padrão pt-BR: `1.234,56`, `R$ 1.234,56`, `4,2%`, `11/12/2026`, `14h30`, `28 un.`.
- "Empresa", "unidade", "produto", "SKU", "saldo", "mínimo", "movimentação", "entrada", "saída", "ajuste", "transferência", "nota fiscal". Nunca "workspace", "item" (quando for produto), "inventário" (quando for saldo).

## 5.1 Ações

| Contexto | Texto |
|---|---|
| Criar produto | Criar produto |
| Salvar edição | Salvar alterações |
| Ação primária de estoque | Registrar movimentação |
| Entrada | Registrar entrada |
| Saída | Registrar saída |
| Ajuste | Ajustar saldo |
| Transferência | Transferir entre unidades |
| Importar | Importar planilha / Ler planilha |
| Modelo | Baixar modelo |
| Scanner | Escanear nota |
| Chave manual | Digitar chave de acesso |
| Equipe | Convidar pessoa |
| Filtros | Aplicar filtros / Limpar filtros |
| Exportar | Exportar CSV |
| Arquivar | Arquivar produto |
| Reativar | Reativar produto |
| Paginação | Anterior / Próxima |
| Retry | Tentar de novo |
| Copiar | Copiar SKU |
| Fechar | Fechar |

## 5.2 Títulos e navegação

| Tela | Título | Subtítulo (quando houver) |
|---|---|---|
| Login | Entrar na sua conta | Use o e-mail cadastrado na empresa. |
| Cadastro | Criar sua conta | Comece com o essencial. Você completa depois. |
| Verificação | Confirme seu e-mail | Enviamos um link para {email}. |
| Dashboard | Visão geral | {empresa} · {unidade} |
| Produtos | Produtos | {n} produtos · {n} abaixo do mínimo |
| Novo produto | Novo produto | — |
| Detalhe | {nome do produto} | SKU · categoria · atualizado em |
| Importação | Importar planilha | Passo a passo, sem alterar nada até o final. |
| Scanner | Escanear nota | Aponte para o QR Code da nota fiscal. |
| Revisão | Revisar nota | Confira os itens antes de dar entrada. |
| Movimentos | Movimentações | Entradas, saídas e ajustes do período. |
| Configurações | Configurações | Empresa, unidades e acesso. |
| Equipe | Equipe | Quem pode ver e editar o estoque. |

## 5.3 Estados vazios (copy completa)

| Contexto | Título | Descrição | Ações |
|---|---|---|---|
| Produtos | Nenhum produto ainda | Cadastre o primeiro item ou importe sua planilha para começar. | Criar produto · Importar planilha |
| Busca | Nenhum produto encontrado | Tente outro nome ou SKU, ou limpe os filtros. | Limpar filtros |
| Movimentos | Nenhuma movimentação no período | Entradas, saídas e ajustes aparecem aqui assim que forem registrados. | Registrar movimentação · Alterar período |
| Equipe | Só você nesta empresa | Convide quem opera o estoque para dividir o trabalho. | Convidar pessoa |
| Convites | Nenhum convite pendente | Convites enviados e não aceitos aparecem aqui. | Convidar pessoa |
| Importações | Nenhuma importação ainda | Envie uma planilha para cadastrar ou atualizar produtos em lote. | Importar planilha · Baixar modelo |
| Unidades | Nenhuma unidade cadastrada | Cadastre a primeira unidade para separar o estoque por local. | Adicionar unidade |
| Lotes | Nenhum lote registrado | Lotes e validades aparecem quando você informa esses dados na entrada. | Registrar entrada |
| Notificações | Nada por aqui | Quando um produto atingir o mínimo, o aviso aparece nesta lista. | — |
| Gráfico | Sem movimentações nos últimos {n} dias | Ajuste o período ou registre uma movimentação. | Alterar período |

## 5.4 Erros de formulário

| Situação | Mensagem |
|---|---|
| Nome vazio | Informe o nome do produto. |
| SKU vazio | Informe o SKU. |
| SKU duplicado | Este SKU já está em uso por {produto}. Use outro código ou edite o produto existente. |
| Saldo inválido | O saldo precisa ser um número igual ou maior que zero. |
| Quantidade zero | Informe uma quantidade maior que zero. |
| Quantidade máxima | A quantidade máxima é 999.999. |
| Saldo insuficiente | Saldo insuficiente: há {n} un. disponíveis. Ajuste a quantidade ou registre uma entrada. |
| Custo inválido | Informe um custo válido, como 12,90. |
| Unidade vazia | Selecione uma unidade. |
| Origem = destino | A unidade de origem e a de destino precisam ser diferentes. |
| E-mail inválido | Digite um e-mail válido, como nome@empresa.com.br. |
| E-mail já cadastrado | Esse e-mail já tem uma conta. Entre ou recupere sua senha. |
| Senha curta | A senha precisa ter pelo menos 8 caracteres. |
| Senhas diferentes | As senhas não coincidem. |
| Termos não aceitos | Aceite os termos para continuar. |
| Observação obrigatória | Descreva o motivo do ajuste em pelo menos 3 caracteres. |
| Data futura | A data não pode ser futura. |

## 5.5 Erros de sistema, acesso e rede

| Situação | Mensagem |
|---|---|
| Login inválido | E-mail ou senha incorretos. Confira e tente de novo. |
| Muitas tentativas | Muitas tentativas em pouco tempo. Aguarde alguns instantes e tente de novo. |
| Sessão expirada | Sua sessão expirou. Entre de novo para continuar. |
| Sem permissão | Seu perfil não permite editar produtos. Fale com um administrador da empresa. |
| Sem acesso à empresa | Você não tem acesso a esta empresa. Peça um convite ao administrador. |
| Último administrador | A empresa precisa de pelo menos um administrador ativo. |
| Última unidade | A empresa precisa de pelo menos uma unidade. |
| Rede | Não foi possível conectar. Verifique sua internet e tente de novo. |
| Falha genérica | Algo falhou do nosso lado. Tente de novo em instantes. |
| Produto não encontrado | Não encontramos este produto. Ele pode ter sido arquivado. |
| Erro ao carregar lista | Não foi possível carregar os produtos. Tente de novo. |
| Concorrência de saldo | O saldo mudou enquanto você editava. Revise o novo saldo: {n} un. |
| Offline | Você está sem conexão. Algumas ações ficam indisponíveis. |

## 5.6 Importação

| Situação | Mensagem |
|---|---|
| Formato inválido | Envie um arquivo .xlsx ou .csv de até 10 MB. |
| Arquivo protegido | Não foi possível ler o arquivo. Confira se ele não está protegido por senha. |
| Planilha vazia | A planilha está vazia. Inclua pelo menos uma linha de produto. |
| Mapeamento incompleto | Mapeie SKU, Nome e Saldo para continuar. |
| Linha sem SKU | Linha {n}: o SKU está vazio. |
| SKU repetido | Linha {n}: o SKU "{sku}" aparece mais de uma vez na planilha. |
| Saldo inválido | Linha {n}: "{valor}" não é um número válido para o saldo. |
| Erros pendentes | {n} linhas precisam de correção antes de importar. |
| Tudo válido | Tudo certo para revisar. |
| Sobrescrita | O saldo dos {n} produtos existentes será substituído pelo valor da planilha. |
| Sucesso total | {n} produtos importados: {c} criados e {a} atualizados. |
| Sucesso parcial | Importamos {ok} de {total} linhas. {falhas} falharam. Baixe o relatório para ver o motivo. |
| Falha total | Não foi possível concluir a importação. Nenhum produto foi alterado. |

## 5.7 Nota fiscal e scanner

| Situação | Mensagem |
|---|---|
| Instrução | Aponte para o QR Code da nota fiscal. |
| Permissão | Para ler a nota, precisamos da câmera. |
| Permissão negada | Não conseguimos acessar a câmera. Você pode digitar a chave de acesso. |
| QR inválido | Não conseguimos ler este QR Code. Aproxime a câmera e tente de novo. |
| Documento errado | Este código não parece ser uma nota fiscal. |
| Consultando | Consultando nota… |
| Demora | A nota está demorando para responder. |
| Nota duplicada | Esta nota já foi importada em {data} por {nome}. |
| Nota de outra empresa | Esta nota pertence a outra empresa. |
| Chave inválida | A chave precisa ter 44 dígitos. |
| Divergência | A soma dos itens difere do total da nota. Confira quantidades e custos. |
| Sucesso | Nota importada. {n} itens, {valor}. |
| Nenhum item | Nenhum item desta nota foi encontrado. |

## 5.8 Confirmações e sucessos

| Situação | Título | Corpo | CTA |
|---|---|---|---|
| Arquivar produto | Arquivar {produto}? | Ele sai das listas e relatórios, mas o histórico é mantido. Você pode reativar depois. | Arquivar produto |
| Descartar importação | Descartar esta importação? | Os dados enviados serão apagados. Nada foi gravado no estoque. | Descartar |
| Remover acesso | Remover {nome}? | A pessoa perde o acesso a {empresa} imediatamente. O histórico é mantido. | Remover acesso |
| Cancelar nota | Descartar esta nota? | Os itens revisados não serão registrados. | Descartar |
| Sair da conta | Sair da conta? | Você precisará entrar de novo. | Sair |

| Sucesso | Mensagem |
|---|---|
| Produto criado | Produto criado. |
| Alterações salvas | Alterações salvas. |
| Movimento | Movimentação registrada. Novo saldo: {n} un. |
| Importação | {n} produtos importados: {c} criados e {a} atualizados. |
| Nota | Nota importada. {n} itens movimentados. |
| Convite | Convite enviado para {email}. |
| Cópia | SKU copiado. |
| Exportação | Exportação pronta. O download começou. |
| Convite aceito | Convite aceito. Bem-vindo(a) à {empresa}. |

## 5.9 Carregamento

| Contexto | Texto |
|---|---|
| Lista | Carregando produtos… |
| Planilha | Lendo planilha… |
| Validação | Validando linhas… |
| Importação | Importando {n} de {total}… |
| Nota | Consultando nota… |
| Salvar | Salvando… |
| Login | Entrando… |
| Exportação | Preparando exportação… |

Botões em carregamento mantêm o rótulo no gerúndio e a largura; nunca viram só um spinner. Estados de carregamento longos (>10 s) ganham uma segunda linha: "Isso pode levar alguns segundos."

---

# 6. Acessibilidade

Meta: **WCAG 2.1 AA** em todas as telas, com os itens extras marcados como obrigatórios do produto.

## 6.1 Contraste

- Texto normal: **≥4,5:1**; texto grande (≥24 px ou ≥18,66 px em 700): **≥3:1**.
- Componentes, ícones informativos, bordas de controle e foco: **≥3:1**.
- Não usar `danger-500` nem `warning-500` como texto pequeno; usar `danger-600/700` e `warning-700`.
- Lima só com tinta `#0B1F1C` por cima (13,99:1). Nunca lima como texto ou sobre branco (1,22:1).
- Bordas decorativas (`#E3E7DF`) não contam como limite de componente; inputs usam `#7F9086` (3,13:1 sobre paper).
- Texto desabilitado é isento, mas ainda buscamos ≥3:1; nunca usar opacidade global no botão.

Tabela completa de pares verificados na seção 2.1.

## 6.2 Teclado e foco

| Requisito | Regra |
|---|---|
| Ordem de foco | Segue o DOM: skip link → sidebar/topbar → conteúdo → ações. Sem `tabindex` positivo. |
| Skip link | Primeiro elemento focável: "Pular para o conteúdo" (`#conteudo`), 44 px, visível no foco. |
| Foco visível | 2 px + offset 2 px em **tudo** que recebe foco; nunca remover sem substituto. |
| Componentes | Enter/Espaço ativam; setas navegam em tabs, menus, radios e combobox; Home/End; Esc fecha e devolve foco. |
| Diálogos/sheets | Trap de foco, `aria-modal`, foco inicial definido, retorno ao gatilho ao fechar. |
| Tabela | Cabeçalhos ordenáveis são botões; linha não é focável se o conteúdo interno já for. |
| Atalhos | `Ctrl/⌘ K` foca a busca global; `Esc` fecha camadas. Nenhum atalho de uma tecla isolada. |
| Rota SPA | Ao trocar de página, foco no `h1` (ou `main`) e anúncio do título via `aria-live="polite"`. |

## 6.3 Estrutura e leitor de tela

- `<html lang="pt-BR">`.
- Landmarks: `<header>`, `<nav aria-label="Principal">`, `<main id="conteudo">`, `<aside aria-label="Configurações">` quando houver; um `main` por página.
- Um `h1` por tela; hierarquia sem pular níveis. Não usar heading só para tamanho visual.
- Listas reais (`ul/li`) para navegação, cards mobile e movimentos; não simular com `div`.
- Ícones decorativos com `aria-hidden="true"`; botões só de ícone com nome acessível ("Ações de Café Torrado 500 g", "Fechar", "Aumentar quantidade").
- Imagens com `alt` descritivo; logo com `aria-label="Estoqueia"`; imagens puramente decorativas com `alt=""`.
- Links com texto que faça sentido fora de contexto ("Ver movimentação da nota 123", não "clique aqui").
- Mudanças dinâmicas: toasts (`role="status"`/`alert`), erros de formulário, resultado de importação e leitura de nota anunciados; nunca depender de mudança visual.
- Loading: `aria-busy="true"` no container + texto sr-only "Carregando…".

## 6.4 Formulários

- Label visível e programático (`for`/`id`); placeholder nunca é label.
- Obrigatório via atributo `required`; opcionais marcados "(opcional)". Sem asterisco solto.
- Ajuda e erro ligados por `aria-describedby`; erro com `aria-invalid="true"` e ícone + texto (não só vermelho).
- Resumo de erros no topo quando houver 3+; links levam ao campo; foco no resumo.
- Não desabilitar o submit para esconder validação; desabilitar só durante envio.
- Agrupar checkbox/radio com `fieldset`/`legend`; switches com label e estado (`aria-checked`).
- Autocomplete e `inputmode` corretos; nunca bloquear colar.
- Preservar dados após erro; não resetar o formulário.

## 6.5 Tabelas, cards e gráficos

- Tabela com `<caption>` (pode ser sr-only), `<th scope="col">`, `aria-sort` no cabeçalho ordenável.
- Checkbox de seleção com nome ("Selecionar Café Torrado 500 g"); "selecionar todos" com nome e estado.
- Se houver scroll horizontal, container `role="region"`, `aria-label="Tabela de produtos"` e `tabindex="0"`.
- Cards mobile usam lista, não roles de tabela.
- Gráfico: `<figure>` + `<figcaption>`, resumo textual do insight, legenda com rótulo e estilo de linha (sólida/tracejada), botão "Ver dados em tabela" com os mesmos dados.
- Nunca comunicar série só por cor; usar forma, tracejado e rótulo.
- Números com `tabular-nums` e leitura natural ("28 unidades", não "dois oito").

## 6.6 Toque, zoom e movimento

- Alvo mínimo **44×44 px**, com 8 px entre alvos; botões visuais de 32 px têm área expandida.
- Layout funcional em **320 px** de largura e **200% de zoom**, sem scroll horizontal (exceto região de tabela explícita).
- Não usar altura fixa em blocos de texto; permitir quebra em 2 linhas.
- `prefers-reduced-motion: reduce`: sem shimmer, sem slide, sem animação de gráfico; transições de opacidade ≤120 ms.
- Nada pisca mais de 3 vezes por segundo; sem autoplay de vídeo/áudio.
- Toasts têm fechar e pausam no hover/foco; erros não somem sozinhos.

## 6.7 Scanner e câmera

- A câmera é suporte, não o único caminho: "Digitar chave de acesso" sempre visível.
- Instruções e erros em texto; estado da câmera anunciado ("Câmera ativa", "QR Code lido").
- Botão de lanterna com `aria-pressed`; todos os controles com 48.
- Não mover o foco automaticamente para o vídeo; foco no título e nos controles.
- Em revisão, cada item é um grupo com nome, quantidade e custo acessíveis; steppers com labels específicos.
- Divergência de total é alerta textual, não só cor.

## 6.8 Checklist de acessibilidade

| Item | Status | Como verificar |
|---|---|---|
| Contraste de texto ≥4,5:1 e de componentes ≥3:1 | ✓ especificado | Tabela 2.1; medir no DevTools |
| Alvos de toque ≥44×44 | ✓ | Inspecionar mobile; incluir ícones e linhas |
| Foco visível em todos os controles | ✓ | Navegar só com Tab |
| Skip link funcional | ✓ | Primeiro Tab |
| Um `h1`, headings em ordem | ✓ | Árvore de acessibilidade |
| Landmarks e labels de navegação | ✓ | Leitor de tela |
| Labels programáticos e erros ligados | ✓ | Inspecionar `label`, `aria-describedby`, `aria-invalid` |
| Resumo de erros com foco | ✓ | Submeter formulário com 3+ erros |
| Tabela com caption/scope/aria-sort | ✓ | Leitor de tela na lista de produtos |
| Gráfico com resumo e tabela alternativa | ✓ | Acionar "Ver dados em tabela" |
| Status sem depender de cor | ✓ | Teste em escala de cinza |
| Toasts anunciados e dispensáveis | ✓ | Leitor de tela + botão fechar |
| Diálogos com trap e retorno de foco | ✓ | Abrir/fechar com teclado |
| Scanner com alternativa manual | ✓ | Negar permissão de câmera |
| `prefers-reduced-motion` respeitado | ✓ | Emular no SO/DevTools |
| Reflow em 320 px e zoom 200% | ✓ | Redimensionar viewport |
| Idioma `pt-BR` e números localizados | ✓ | Inspecionar `lang` e `Intl` |
| Texto alternativo em imagens/logo | ✓ | Árvore de acessibilidade |
| Nenhum atalho de uma tecla sem desligar | ✓ | Usar `Ctrl/⌘ K`, não tecla isolada |

**Antes do merge (execução):** `[ ]` rodar axe/Lighthouse sem erros críticos · `[ ]` percorrer cada fluxo só com teclado · `[ ]` testar com NVDA ou VoiceOver · `[ ]` testar 320 px e 200% · `[ ]` testar reduced motion · `[ ]` conferir contraste dos estados hover/focus/error.

---

# 7. Responsividade

Mobile-first: o CSS base é o mobile; os ajustes entram em `min-width`. Testar em **320, 360, 390, 768, 1024, 1280 e 1440 px**.

## 7.1 Shell por faixa

| Faixa | Navegação | Conteúdo | Ações |
|---|---|---|---|
| 320–639 | Bottom bar 64 + safe area | 1 coluna, padding 16 | Botões full-width; filtros em sheet; scanner full-screen |
| 640–767 | Bottom bar | 1 coluna, padding 20; KPIs 2×2 | Idem; diálogos simples ainda podem ser sheet |
| 768–1023 | Rail 72 (ícones + tooltip) | 8 colunas, padding 24; KPIs 2×2 | Diálogos centrados; tabelas ainda NÃO |
| 1024–1279 | Sidebar 248 | 12 colunas, padding 32; tabela; KPIs 4 | Diálogos; filtros inline; sidebar expandida |
| ≥1280 | Sidebar 248 | Conteúdo 1200; aside 320 | Busca global; colunas P2 visíveis |
| ≥1536 | Sidebar 248 | Conteúdo até 1440 centralizado | Sem esticar além de 1440 |

## 7.2 O que muda por tela

| Tela | Mobile (<768) | Tablet (768–1023) | Desktop (≥1024) |
|---|---|---|---|
| Login | Só formulário; logo no topo | Painel de marca oculto; formulário 400 | Split 44/56 |
| Dashboard | KPIs 2×2; gráfico 200; listas empilhadas | KPIs 2×2; gráfico 240; listas empilhadas | KPIs 1×4; gráfico + repor lado a lado; movimentos full |
| Produtos | Cards; filtros em sheet; "Novo produto" no header | Cards em 2 colunas; filtros em sheet | Tabela; filtros inline; ações em lote |
| Detalhe | Resumo 2×2; tabs scroll; ficha abaixo | Resumo 4; ficha abaixo | Conteúdo + aside 320; tabs fixas |
| Importação | Stepper compacto; mapeamento em cards; rodapé fixo full-width | Mapeamento em tabela; conteúdo 720 | Conteúdo 880; stepper horizontal |
| Scanner | Full-screen; câmera 264; revisão em cards | Full-screen; revisão 640 | Full-screen centralizado 640 (não vira modal) |
| Movimentos | Lista agrupada; form em sheet 90vh | Lista; form em dialog 560 | Tabela; dialog 560 |
| Configurações | Tabs scroll; seções empilhadas; equipe em cards | Tabs; conteúdo 640 | Subnav 200 + conteúdo 720; equipe em tabela |

## 7.3 Prioridade de conteúdo

| Nível | Produtos | Movimentos | Equipe |
|---|---|---|---|
| P0 (sempre) | Nome, saldo, status | Produto, tipo, quantidade, data | Nome, papel |
| P1 (≥640) | SKU, mínimo, local | Motivo, usuário | E-mail, unidades |
| P2 (≥1280) | Categoria, atualizado em | Saldo após, unidade | Último acesso |

Regras: P0 nunca é escondido; P1 pode virar segunda linha; P2 só em telas largas. Não usar scroll horizontal para dados primários. Em tabelas com scroll, o cabeçalho permanece e a região é rotulada.

## 7.4 Detalhes móveis

- `padding-bottom` da página = altura da bottom bar + safe area + 16, para nada ficar sob a barra.
- Bottom sheets e rodapés fixos usam `env(safe-area-inset-bottom)`.
- Teclado aberto: o campo focado permanece visível; footer de formulário sobe ou fica sticky acima do teclado.
- Scanner funciona em retrato e paisagem; em paisagem, viewfinder 200 e controles em linha.
- Nunca usar hover como único caminho; ações de card sempre visíveis no toque.
- Sem scroll infinito em listas de gestão; paginação ou "Carregar mais".
- Toasts não cobrem a bottom bar nem o CTA fixo.

---

# 8. O que evitar

| Evitar | Por quê |
|---|---|
| Gradientes roxo/azul, glassmorphism, neon, 3D | Vira "fintech genérica"; foge da marca |
| Lima como texto ou fundo de texto (fora de tinta) | Contraste 1,22:1 sobre branco |
| Mais de um botão primário por tela | Dilui a ação principal |
| Ícones/emoji no lugar de texto em status | Precisa de leitura sem cor e sem adivinhação |
| Status só por cor (verde/vermelho) | Daltonismo; sempre ponto + texto |
| Texto menor que 12 px | Legibilidade em operação |
| Caixa alta com tracking em tudo | Cansa e parece template |
| Placeholder como label | Some ao digitar e quebra leitor de tela |
| Asterisco sozinho em campo obrigatório | Ambíguo; usar "(opcional)" |
| Toast para erro de campo | O erro precisa ficar junto do campo |
| Modal sobre modal / sheet sobre sheet | Perda de contexto e foco |
| Ação primária escondida em "⋯" ou swipe | Descoberta ruim no mobile |
| Tabela de 9 colunas no celular | Ilegível; vira card |
| Scroll horizontal para dados primários | Viola reflow e frustra |
| Scroll infinito em produtos/equipe | Dificulta voltar e paginar |
| Excluir sem confirmar ou "desfazer" escondido | Risco operacional |
| Sombras pesadas, bordas 24 px, botões pill | Foge da personalidade "organizada" |
| Misturar 12 e 16 px no mesmo grupo | Inconsistência visível |
| Dark mode "de brinde" na v1 | Sem QA, quebra contraste |
| Dados falsos em empty states | Confunde e parece bug |
| "Oops", "Eita", exclamação, humor em erro | Soa infantil em contexto operacional |
| "Salvar" genérico | Não diz o que será salvo |
| Bloquear colar em campos | Prejudica quem usa gerenciador de senhas/códigos |
| Desabilitar submit para evitar erro | Esconde o problema em vez de explicar |
| Spinner sem label | Não informa o que está acontecendo |
| Animação/parallax/confete | Distrai e ignora reduced motion |
| Esconder o saldo atrás de clique | É o dado mais importante da tela |
| Misturar "empresa" e "workspace" na UI | Vocabulário inconsistente |
| Recriar o logo com fonte ou alterar cores | Quebra a marca |

---

# Apêndice A — Tokens em CSS

Declaração de referência para Tailwind v4. **Não é componente**; é a camada de token.

```css
@theme {
  --font-sans: "Manrope", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;

  --color-paper: #F6F7F3;
  --color-surface: #FFFFFF;
  --color-surface-muted: #EEF1E9;
  --color-ink: #0B1F1C;
  --color-ink-muted: #4A5C55;
  --color-ink-subtle: #65736B;
  --color-ink-disabled: #8A968F;
  --color-border: #E3E7DF;
  --color-border-strong: #C9D2C4;
  --color-border-control: #7F9086;
  --color-overlay: rgb(11 31 28 / 0.48);

  --color-primary-50: #E9F5F0;
  --color-primary-100: #D2EBE2;
  --color-primary-200: #A6D7C5;
  --color-primary-300: #6FBBA3;
  --color-primary-400: #3A9C81;
  --color-primary-500: #16866D;
  --color-primary-600: #0E7C66;
  --color-primary-700: #0B6453;
  --color-primary-800: #0A4F42;
  --color-primary-900: #093E35;
  --color-primary-950: #05251F;

  --color-lime: #D7F56B;
  --color-lime-hover: #C9EC4F;
  --color-lime-active: #BFE046;
  --color-lime-soft: #F0FAD2;
  --color-on-lime: #0B1F1C;
  --color-chart-neutral: #64756C;

  --color-warning-50: #FFF7E8;
  --color-warning-100: #FCEBC7;
  --color-warning-300: #F2C46B;
  --color-warning-500: #D98A0B;
  --color-warning-700: #8A5300;

  --color-danger-50: #FCEEEA;
  --color-danger-100: #F8DAD2;
  --color-danger-300: #E8A392;
  --color-danger-500: #C2543C;
  --color-danger-600: #A8452F;
  --color-danger-700: #8A3724;

  --radius-xs: 0.375rem;
  --radius-sm: 0.5rem;
  --radius-md: 0.75rem;
  --radius-lg: 1rem;
  --radius-xl: 1.25rem;
  --radius-2xl: 1.5rem;

  --shadow-xs: 0 1px 2px rgb(11 31 28 / 0.05);
  --shadow-sm: 0 1px 3px rgb(11 31 28 / 0.07), 0 1px 2px rgb(11 31 28 / 0.04);
  --shadow-md: 0 4px 12px -2px rgb(11 31 28 / 0.10), 0 2px 4px -2px rgb(11 31 28 / 0.06);
  --shadow-lg: 0 16px 40px -12px rgb(11 31 28 / 0.20), 0 4px 12px -4px rgb(11 31 28 / 0.08);

  --text-display: 2.5rem;
  --text-display--line-height: 2.75rem;
  --text-h1: 2rem;
  --text-h1--line-height: 2.375rem;
  --text-h2: 1.5rem;
  --text-h2--line-height: 1.875rem;
  --text-h3: 1.25rem;
  --text-h3--line-height: 1.625rem;
  --text-h4: 1.125rem;
  --text-h4--line-height: 1.5rem;
  --text-kpi-sm: 2rem;
  --text-kpi-sm--line-height: 2.25rem;
  --text-kpi-lg: 2.25rem;
  --text-kpi-lg--line-height: 2.5rem;
}
```

- Os tamanhos acima são os valores **desktop**. No mobile, usar a escala da tabela 2.2 via utilitários responsivos (h1 24 px, h2 20 px, h3 18 px, h4 16 px, KPI 28 px).
- Pesos e tracking ficam nas classes/utilitários (tabela 2.2), para não duplicar no tema.
- Não sobrescrever a escala default de espaçamento de 4 px.
- Tokens semânticos (`--bg`, `--text`, `--primary`…) devem ser aliases em `@theme inline`/`:root`, nunca hex duplicado.

# Apêndice B — Mapa shadcn/ui

| Necessidade | Base shadcn/ui | Customização obrigatória |
|---|---|---|
| Botões | `Button` | Variantes primary/secondary/ghost/destructive/link/accent; alturas 28/32/40/44/48; raio 12 |
| Campos | `Input`, `Textarea` | Altura 44/40, borda `#7F9086`, foco 2 px, erro com ícone |
| Select | `Select` | Item 40/44, busca, sheet no mobile |
| Combobox | `Popover` + `Command` | Busca por nome/SKU, grupos, multi com chips |
| Diálogo | `Dialog` | Larguras 400/480/640/800; rodapé mobile empilhado |
| Bottom sheet | `Sheet` (side bottom) | Raio 20 no topo, handle, snap 50/90, safe area |
| Toasts | `Sonner` | Posições, durações, erro persistente, `role` |
| Tabela | `Table` | 56 px, header 44 sticky, numérico mono, bulk bar |
| Tabs | `Tabs` | 44 px, barra 2 px, scroll no mobile |
| Badge | `Badge` | Raio 6, dot, variantes de status |
| Skeletons | `Skeleton` | `#EEF1E9`, pulse 1,6 s, estático em reduced motion |
| Menu de ações | `DropdownMenu` | 240 px, item 44, destrutivo separado |
| Checkbox/radio/switch | `Checkbox`, `RadioGroup`, `Switch` | Alvo 44, raio 6, cores da marca |
| Tooltip | `Tooltip` | 240 px, atraso 80 ms, só complementar |
| Gráfico | Recharts (padrão shadcn chart) | Cores/tracejado, tabela alternativa, reduced motion |
| Stepper | **Custom** | 5 etapas, mobile compacto, `aria-current="step"` |
| Scanner | **Custom** | BarcodeDetector/`html5-qrcode`, fallback manual, anúncios |

**Ordem de implementação sugerida:** tokens → botões/inputs → shell de navegação → tabela/card → dashboard → produtos → movimentos → importação → scanner → configurações.

**Definição de pronto visual:** tokens aplicados (sem hex solto), estados hover/focus/disabled/error/loading em todos os controles, 320 px e 1024 px conferidos, teclado completo, contraste medido, copy revisada contra a seção 5.

---

*Fim da especificação. Dúvidas de interpretação: validar com UX antes de codar; não inventar valores fora deste documento.*
