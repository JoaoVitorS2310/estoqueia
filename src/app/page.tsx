import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { ScrollMotion } from "@/components/marketing/scroll-motion";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { StartDemoButton } from "@/components/app/start-demo-button";
import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Boxes,
  Camera,
  Check,
  FileSpreadsheet,
  Fingerprint,
  LockKeyhole,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
  Users,
  Warehouse,
} from "lucide-react";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const HIGHLIGHTS = [
  { icon: Camera, title: "Nota por foto", text: "JSON estruturado e revisão humana" },
  { icon: ScanBarcode, title: "Scanner no celular", text: "BarcodeDetector + fallback" },
  { icon: Warehouse, title: "Multiempresa", text: "RLS por empresa em tudo" },
  { icon: Users, title: "Admin e Operador", text: "Convite por e-mail" },
];

const FEATURES = [
  {
    icon: FileSpreadsheet,
    title: "Traga o estoque do sistema antigo",
    text: "Importe CSV, XLSX ou JSON, mapeie as colunas e veja erros e duplicados antes de confirmar. Planilha compartilhada também entra.",
    tag: "Migração em minutos",
  },
  {
    icon: Camera,
    title: "Nota fiscal por foto",
    text: "Fotografe a nota com o celular. A IA lê fornecedor, CNPJ, itens e valores; você revisa e o estoque é atualizado.",
    tag: "IA no servidor",
  },
  {
    icon: ScanBarcode,
    title: "Saída rápida no scanner",
    text: "Aponte a câmera para o código de barras, escolha o motivo e pronto. Funciona no celular, com fallback para iOS.",
    tag: "Câmera nativa",
  },
  {
    icon: Boxes,
    title: "Cadastro completo de produtos",
    text: "SKU, código de barras, categoria, unidade, custo, preço, validade, foto principal e galeria. Histórico de saldo por produto.",
    tag: "Com foto sugerida por IA",
  },
  {
    icon: BarChart3,
    title: "Dashboard que responde",
    text: "Valor em estoque, itens baixos, entradas e saídas por período e os produtos que mais giram — atualizado a cada movimentação.",
    tag: "Sem planilha paralela",
  },
  {
    icon: ShieldCheck,
    title: "Cada empresa vê só o seu",
    text: "Multiempresa de verdade: RLS no PostgreSQL em todas as tabelas, papéis de Admin e Operador e convite por e-mail.",
    tag: "Segurança por linha",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Crie sua empresa",
    text: "Cadastre-se em menos de um minuto. Você entra como administrador e convida o time.",
  },
  {
    number: "02",
    title: "Importe o sistema antigo",
    text: "Suba a planilha, confira o mapeamento e escolha o que fazer com duplicados. O relatório mostra tudo.",
  },
  {
    number: "03",
    title: "Fotografe a próxima nota",
    text: "A IA extrai os itens, você revisa e confirma. Produto novo já nasce no estoque, com foto para escolher.",
  },
];

const FAQ = [
  {
    q: "Preciso instalar aplicativo?",
    a: "Não. O Estoqueia é um PWA: abre no navegador do celular ou do computador e pode ser instalado na tela inicial, com câmera funcionando.",
  },
  {
    q: "Como funciona a leitura da nota fiscal?",
    a: "A foto ou o PDF são enviados para uma API de IA multimodal apenas no servidor. O resultado volta em JSON estruturado para uma tela de revisão antes de qualquer alteração no estoque.",
  },
  {
    q: "Meus dados ficam separados de outras empresas?",
    a: "Sim. Todas as tabelas usam Row Level Security por empresa e as funções de escrita são atômicas e validam o vínculo do usuário.",
  },
  {
    q: "Consigo migrar do meu sistema atual?",
    a: "Sim. Você pode importar CSV, Excel ou JSON, ou apontar para uma planilha compartilhada do sistema antigo. O mapeamento é guiado e mostra erros linha a linha.",
  },
];

function AppPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="assemble assemble-7 absolute -right-3 -top-3 z-10 hidden rotate-3 rounded-xl border border-[#cfe6a8] bg-lime px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-ink shadow-lg sm:block">
        Nota lida pela IA
      </div>
      <div className="assemble assemble-1 overflow-hidden rounded-[22px] border border-[#d5dcd0] bg-white shadow-[0_40px_80px_-40px_rgba(4,33,29,0.45)]">
        <div className="flex h-9 items-center gap-1.5 border-b border-line bg-[#f9faf6] px-3">
          <span className="size-2 rounded-full bg-[#e6b3a8]" />
          <span className="size-2 rounded-full bg-[#ecd9a5]" />
          <span className="size-2 rounded-full bg-[#b7d8b3]" />
          <span className="ml-3 rounded-md bg-white px-2 py-0.5 font-mono text-[8px] text-muted-foreground ring-1 ring-line">
            app.estoqueia.com.br/dashboard
          </span>
        </div>
        <div className="flex">
          <div className="assemble assemble-2 hidden w-28 shrink-0 border-r border-line bg-[#fbfcf8] p-2.5 sm:block">
            <div className="mb-4 flex items-center gap-1.5">
              <span className="grid size-5 place-items-center rounded-md bg-brand-600 text-[8px] font-extrabold text-white">
                e
              </span>
              <span className="text-[8px] font-extrabold text-ink">estoqueia.</span>
            </div>
            {["Dashboard", "Produtos", "Movimentações", "Notas", "Importar"].map((item, index) => (
              <div
                key={item}
                className={`mb-0.5 rounded-md px-1.5 py-1 text-[7.5px] font-semibold ${
                  index === 0 ? "bg-brand-50 text-brand-800" : "text-muted-ink"
                }`}
              >
                {item}
              </div>
            ))}
            <div className="mt-6 rounded-lg bg-[#f0f7e6] p-2">
              <p className="text-[7px] font-bold text-ink">Saída rápida</p>
              <div className="mt-1.5 h-4 rounded bg-ink" />
            </div>
          </div>
          <div className="min-w-0 flex-1 bg-[#f6f7f3] p-3 sm:p-4">
            <div className="assemble assemble-3 flex items-start justify-between">
              <div>
                <p className="text-[7px] font-bold uppercase tracking-[0.14em] text-brand-600">Visão geral</p>
                <p className="text-[13px] font-extrabold tracking-tight text-ink">Bom dia, João.</p>
              </div>
              <div className="flex size-5 items-center justify-center rounded-full bg-brand-100 text-[7px] font-bold text-brand-800">
                JV
              </div>
            </div>
            <div className="assemble assemble-4 mt-2.5 grid grid-cols-3 gap-1.5">
              {[
                { label: "Itens", value: "842", note: "+6,2%" },
                { label: "Valor", value: "R$ 128,4 mil", note: "custo" },
                { label: "Estoque baixo", value: "5", note: "atenção" },
              ].map((card) => (
                <div key={card.label} className="rounded-lg border border-line bg-white p-2">
                  <p className="text-[6px] font-bold uppercase tracking-wide text-muted-ink">{card.label}</p>
                  <p className="num mt-1 text-[10px] font-extrabold text-ink">{card.value}</p>
                  <p className="text-[5.5px] font-medium text-brand-600">{card.note}</p>
                </div>
              ))}
            </div>
            <div className="assemble assemble-5 mt-1.5 rounded-lg border border-line bg-white p-2">
              <div className="flex items-center justify-between">
                <p className="text-[7px] font-bold text-ink">Entradas e saídas</p>
                <div className="flex items-center gap-1 text-[5.5px] text-muted-foreground">
                  <span className="size-1 rounded-full bg-brand-600" /> entradas
                  <span className="ml-1 size-1 rounded-full bg-[#c26a2e]" /> saídas
                </div>
              </div>
              <svg viewBox="0 0 260 70" className="mt-1 h-[62px] w-full" aria-hidden>
                <defs>
                  <linearGradient id="preview-in" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0e7c66" stopOpacity=".25" />
                    <stop offset="100%" stopColor="#0e7c66" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[12, 30, 48].map((y) => (
                  <line key={y} x1="0" y1={y} x2="260" y2={y} stroke="#eef1ea" strokeDasharray="2 4" />
                ))}
                <path
                  d="M0 44 C14 38 22 48 35 40 S58 30 72 36 S95 44 108 34 S132 22 146 30 S170 40 184 26 S210 16 224 24 S248 30 260 18 L260 66 L0 66 Z"
                  fill="url(#preview-in)"
                />
                <path
                  d="M0 44 C14 38 22 48 35 40 S58 30 72 36 S95 44 108 34 S132 22 146 30 S170 40 184 26 S210 16 224 24 S248 30 260 18"
                  fill="none"
                  stroke="#0e7c66"
                  strokeWidth="1.6"
                />
                <path
                  d="M0 54 C18 50 26 56 40 52 S64 44 78 50 S102 56 116 48 S142 40 156 46 S178 52 192 44 S218 38 232 44 S250 46 260 40"
                  fill="none"
                  stroke="#c26a2e"
                  strokeWidth="1.3"
                  strokeDasharray="3 2"
                />
              </svg>
            </div>
            <div className="assemble assemble-6 mt-1.5 rounded-lg border border-line bg-white p-2">
              <div className="flex items-center justify-between">
                <p className="text-[7px] font-bold text-ink">Estoque baixo</p>
                <span className="rounded-full bg-[#fdf7e8] px-1 py-0.5 text-[5.5px] font-bold text-[#9a620f]">
                  5 itens
                </span>
              </div>
              {[
                ["Café em Grãos 1kg", "0 un"],
                ["Luvas de Látex M", "3 cx"],
                ["Cabo HDMI 2m", "4 un"],
              ].map(([name, qty]) => (
                <div key={name} className="mt-1 flex items-center justify-between border-t border-line/60 pt-1">
                  <div className="flex items-center gap-1">
                    <span className="size-3 rounded bg-[#e5eee0]" />
                    <span className="text-[6px] font-semibold text-ink/80">{name}</span>
                  </div>
                  <span className="num text-[6px] font-bold text-[#a63f27]">{qty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="assemble assemble-8 absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 shadow-lg sm:flex">
        <span className="grid size-7 place-items-center rounded-lg bg-brand-600 text-white">
          <Camera className="size-3.5" />
        </span>
        <div>
          <p className="text-[8px] font-extrabold text-ink">NF 4821 lida</p>
          <p className="text-[7px] text-muted-foreground">3 itens · R$ 631,20</p>
        </div>
        <BadgeCheck className="size-4 text-brand-600" />
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="bg-sand">
      <ScrollMotion />
      <header className="sticky top-0 z-40 border-b border-line/80 bg-sand/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Estoqueia, página inicial">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 text-[13px] font-semibold text-[#4c5a53] md:flex" aria-label="Institucional">
            <a href="#recursos" className="transition hover:text-ink">Recursos</a>
            <a href="#como-funciona" className="transition hover:text-ink">Como funciona</a>
            <a href="#seguranca" className="transition hover:text-ink">Segurança</a>
            <a href="#faq" className="transition hover:text-ink">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild size="sm" className="h-9">
              <Link href="/cadastro">Começar agora</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="focus:outline-none">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.35]" />
          <div className="pointer-events-none absolute -right-40 top-0 size-[520px] rounded-full bg-lime/20 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:pb-24">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#d5e3c7] bg-white/80 px-3 py-1 text-[11px] font-bold text-brand-800 shadow-xs">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-50" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand-600" />
                </span>
                Gestão de estoque para PMEs brasileiras
              </div>
              <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[0.98] tracking-[-0.05em] text-ink sm:text-[3.6rem] lg:text-[4rem]">
                Seu estoque
                <br />
                inteiro,{" "}
                <span className="relative inline-block">
                  <span className="relative z-10">na palma</span>
                  <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 bg-lime sm:bottom-2 sm:h-4" />
                </span>
                <br />
                da mão.
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#536159] sm:text-base">
                Importe o estoque do sistema antigo, dê entrada por foto de nota fiscal e acompanhe
                cada movimentação pelo celular. Sem planilha paralela, sem retrabalho.
              </p>
              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <StartDemoButton label="Explorar demonstração" className="w-full sm:w-auto" />
                <Button asChild variant="outline" size="lg" className="w-full bg-white/70 sm:w-auto">
                  <Link href="/cadastro">
                    Criar minha conta <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-[#5e6c64]">
                {["PWA para celular e desktop", "Importação guiada", "LGPD desde o primeiro clique"].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check className="size-3.5 text-brand-600" strokeWidth={3} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="animate-fade-in lg:pl-4">
              <div className="float-soft">
                <AppPreview />
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden border-y border-line bg-white" aria-label="Recursos em destaque">
          <div className="marquee-track flex w-max items-stretch">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0" aria-hidden={copy === 1 ? true : undefined}>
                {HIGHLIGHTS.map((item) => (
                  <div
                    key={`${copy}-${item.title}`}
                    className="flex w-[258px] shrink-0 items-start gap-3 border-r border-line bg-white px-4 py-6 sm:w-[320px] sm:px-5"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                      <item.icon className="size-4" />
                    </span>
                    <div>
                      <p className="text-[12px] font-bold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section id="recursos" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl" data-reveal>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-600">O que você resolve</p>
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[2.7rem]">
              Do arquivo antigo ao scanner, <span className="text-brand-700">sem gambiarra</span>.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Cada módulo existe para tirar uma etapa manual do caminho. Tudo em português, pensado
              para quem opera no balcão e no depósito.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                data-reveal
                style={{ "--reveal-delay": `${(index % 3) * 90}ms` } as CSSProperties}
                className={`group rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop ${
                  index === 0 ? "lg:col-span-2 lg:bg-[#fbfcf7]" : ""
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                    <feature.icon className="size-5" />
                  </span>
                  <span className="rounded-full border border-line bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    {feature.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-[15px] font-extrabold tracking-tight text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="como-funciona" className="relative overflow-hidden bg-ink text-white">
          <div className="pointer-events-none absolute inset-0 hero-grid opacity-60" />
          <div className="pointer-events-none absolute -left-32 bottom-0 size-96 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end" data-reveal>
              <div className="max-w-xl">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-lime">Como funciona</p>
                <h2 className="mt-3 text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[2.8rem]">
                  Três passos até o estoque <span className="text-lime">sob controle</span>.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-white/60">
                Você não precisa parar a operação para implantar. Comece pela importação e siga
                operando no celular no mesmo dia.
              </p>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number} data-reveal style={{ "--reveal-delay": `${Number(step.number.replace(/\D/g, "")) * 110}ms` } as CSSProperties} className="relative border-t border-white/15 pt-5">
                  <span className="font-mono text-xs font-semibold text-lime">{step.number}</span>
                  <h3 className="mt-3 text-lg font-bold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-white/60">{step.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6" data-reveal>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-lime text-ink">
                  <FileSpreadsheet className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-bold">Tem uma planilha do sistema antigo?</p>
                  <p className="text-xs text-white/55">CSV, XLSX, JSON ou planilha compartilhada. A validação roda antes de importar.</p>
                </div>
              </div>
              <Button asChild variant="lime" size="default">
                <Link href="/cadastro">Testar com meu arquivo <ArrowRight className="size-4" /></Link>
              </Button>
            </div>
          </div>
        </section>

        <section id="seguranca" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div data-reveal>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-600">Segurança e LGPD</p>
              <h2 className="mt-2 text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[2.6rem]">
                Seu estoque é seu. <br />
                <span className="text-brand-700">E os dados também.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                O Estoqueia foi desenhado para separar empresas no banco, não só na tela. Chaves de
                IA ficam no servidor e cada acesso é validado pela sessão do usuário.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Row Level Security em todas as tabelas, com funções de checagem por empresa.",
                  "Papéis de Admin e Operador com permissões diferentes.",
                  "Notas fiscais em bucket privado, com URLs assinadas e expiração.",
                  "Consentimento no cadastro, política de privacidade e exclusão de conta pelo painel.",
                  "Validação de dados com Zod e mensagens de erro em português.",
                ].map((item, index) => (
                  <li key={item} data-reveal style={{ "--reveal-delay": `${index * 55}ms` } as CSSProperties} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#47554d]">
                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                      <Check className="size-2.5" strokeWidth={4} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: LockKeyhole,
                  title: "IA só no servidor",
                  text: "As chaves de Gemini nunca são enviadas ao navegador. A rota valida a sessão antes de chamar o modelo.",
                },
                {
                  icon: Fingerprint,
                  title: "RLS por empresa",
                  text: "Políticas usam o vínculo ativo do usuário. Nenhuma consulta atravessa o tenant.",
                },
                {
                  icon: ShieldCheck,
                  title: "Notas privadas",
                  text: "Arquivos originais guardados em bucket privado e acessados por URL assinada.",
                },
                {
                  icon: Sparkles,
                  title: "Revisão humana",
                  text: "A IA sugere; você confirma. Nenhum item entra no estoque sem passar pela tela de revisão.",
                },
              ].map((item, index) => (
                <div key={item.title} data-reveal style={{ "--reveal-delay": `${index * 80}ms` } as CSSProperties} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <span className="grid size-9 place-items-center rounded-lg bg-[#f1f4ed] text-brand-700">
                    <item.icon className="size-4" />
                  </span>
                  <p className="mt-3 text-[13px] font-bold text-ink">{item.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="border-t border-line bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div data-reveal>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-600">Dúvidas frequentes</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl">
                Antes de colocar a mão no estoque.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Se faltar alguma resposta, a demonstração é a melhor forma de ver o fluxo completo
                funcionando.
              </p>
              <div className="mt-5">
                <StartDemoButton variant="default" size="default" label="Abrir demonstração" />
              </div>
            </div>
            <div className="divide-y divide-line">
              {FAQ.map((item, index) => (
                <details key={item.q} data-reveal style={{ "--reveal-delay": `${index * 60}ms` } as CSSProperties} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold text-ink">
                    {item.q}
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted-foreground transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 pt-4 sm:px-6">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-brand-700 px-6 py-14 text-center text-white sm:px-10">
            <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
            <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-lime/20 blur-3xl" />
            <div className="relative" data-reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-lime">
                <Sparkles className="size-3" /> Comece pela demonstração
              </span>
              <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[2.8rem]">
                Menos conferência. Mais estoque girando.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/70">
                Crie sua conta, importe a planilha e faça a primeira entrada por foto de nota. O
                sistema está pronto para o seu fluxo.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
                <StartDemoButton label="Explorar demonstração" />
                <Button asChild variant="outline" size="lg" className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
                  <Link href="/cadastro">Criar conta <ArrowRight className="size-4" /></Link>
                </Button>
              </div>
              {!isSupabaseConfigured() ? (
                <p className="mt-4 text-[10px] text-white/50">
                  Demonstração local: os dados ficam só neste navegador e podem ser zerados a qualquer momento.
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-sand">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Gestão de estoque multiempresa para empresas brasileiras. Importe, fotografe a nota e
              acompanhe tudo pelo celular.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-[12px] sm:grid-cols-3">
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Produto</p>
              <a href="#recursos" className="block text-[#4c5a53] hover:text-brand-700">Recursos</a>
              <a href="#como-funciona" className="block text-[#4c5a53] hover:text-brand-700">Como funciona</a>
              <Link href="/login" className="block text-[#4c5a53] hover:text-brand-700">Entrar</Link>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Legal</p>
              <Link href="/privacidade" className="block text-[#4c5a53] hover:text-brand-700">Privacidade</Link>
              <Link href="/termos" className="block text-[#4c5a53] hover:text-brand-700">Termos de uso</Link>
              <Link href="/privacidade#lgpd" className="block text-[#4c5a53] hover:text-brand-700">LGPD</Link>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Ajuda</p>
              <Link href="/ajuda" className="block text-[#4c5a53] hover:text-brand-700">Central de ajuda</Link>
              <Link href="/cadastro" className="block text-[#4c5a53] hover:text-brand-700">Criar conta</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>© {new Date().getFullYear()} Estoqueia. Feito para empresas brasileiras.</p>
            <p className="font-mono uppercase tracking-wide">
              {isDemoMode() ? "modo demonstração disponível" : "conectado ao seu Supabase"}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
