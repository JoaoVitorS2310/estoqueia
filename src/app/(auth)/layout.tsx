import Link from "next/link";
import { ArrowLeft, Camera, Check, ShieldCheck, Sparkles } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-sand lg:grid lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-70" />
        <div className="pointer-events-none absolute -left-24 bottom-0 size-[420px] rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-10 size-72 rounded-full bg-lime/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <LogoMark className="size-10" />
          <span className="text-[1.45rem] font-extrabold tracking-[-0.045em]">
            estoqueia<span className="text-lime">.</span>
          </span>
        </div>

        <div className="relative my-auto max-w-lg py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-lime">
            <Sparkles className="size-3" /> Estoque sob controle
          </span>
          <p className="mt-5 text-[2.7rem] font-extrabold leading-[0.98] tracking-[-0.05em]">
            O estoque que você vê é o estoque que existe.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
            Importe do sistema antigo, fotografe a nota fiscal e movimente pelo celular. Um único
            lugar para o time inteiro confiar no saldo.
          </p>

          <ul className="mt-8 space-y-3">
            {[
              "Entrada por foto de nota fiscal com revisão",
              "Scanner de código de barras no celular",
              "Cada empresa isolada com RLS no PostgreSQL",
              "Convites para operadores por e-mail",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-[13px] text-white/75">
                <span className="grid size-5 place-items-center rounded-full bg-lime/15 text-lime">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-10 grid max-w-sm grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
              <Camera className="size-4 text-lime" />
              <p className="mt-2 text-[11px] font-bold">Nota lida pela IA</p>
              <p className="mt-0.5 text-[10px] leading-snug text-white/50">
                JSON estruturado, revisão antes de confirmar.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
              <ShieldCheck className="size-4 text-lime" />
              <p className="mt-2 text-[11px] font-bold">Dados isolados</p>
              <p className="mt-0.5 text-[10px] leading-snug text-white/50">
                Nenhum acesso atravessa empresas.
              </p>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-between text-[10px] text-white/40">
          <span>© {new Date().getFullYear()} Estoqueia</span>
          <div className="flex gap-4">
            <Link href="/privacidade" className="hover:text-white/70">Privacidade</Link>
            <Link href="/termos" className="hover:text-white/70">Termos</Link>
          </div>
        </div>
      </aside>

      <main id="conteudo" tabIndex={-1} className="flex min-h-dvh flex-col bg-sand focus:outline-none">
        <div className="flex h-16 items-center justify-between px-5 lg:justify-end lg:px-8">
          <Link href="/" className="flex items-center gap-2 lg:hidden" aria-label="Estoqueia">
            <LogoMark className="size-8" />
            <span className="text-lg font-extrabold tracking-[-0.04em] text-ink">
              estoqueia<span className="text-brand-500">.</span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-ink"
          >
            <ArrowLeft className="size-3.5" /> Voltar ao site
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-6">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
      </main>
    </div>
  );
}
