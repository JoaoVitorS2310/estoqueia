import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home, LayoutDashboard } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="conteudo" tabIndex={-1} className="grid min-h-dvh place-items-center bg-sand px-4 focus:outline-none">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex items-center justify-center gap-2.5">
          <LogoMark className="size-9" />
          <span className="text-xl font-extrabold tracking-[-0.04em] text-ink">
            estoqueia<span className="text-brand-500">.</span>
          </span>
        </div>

        <p className="num mt-8 text-[3.5rem] font-extrabold leading-none tracking-[-0.06em] text-ink/60">
          404
        </p>
        <span className="mx-auto mt-2 grid size-14 place-items-center rounded-2xl bg-white text-brand-700 shadow-soft">
          <Compass className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Esta prateleira está vazia
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          A página que você procurou não existe, mudou de lugar ou o produto saiu do catálogo.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild>
            <Link href="/dashboard">
              <LayoutDashboard className="size-4" /> Ir para o dashboard
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">
              <Home className="size-4" /> Página inicial
            </Link>
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3 text-[11px] font-semibold text-brand-700">
          <Link href="/produtos" className="inline-flex min-h-6 items-center px-1 hover:underline">Produtos</Link>
          <Link href="/movimentacoes" className="inline-flex min-h-6 items-center px-1 hover:underline">Movimentações</Link>
          <Link href="/notas" className="inline-flex min-h-6 items-center px-1 hover:underline">Notas fiscais</Link>
          <Link href="/ajuda" className="inline-flex min-h-6 items-center px-1 hover:underline">Ajuda</Link>
        </div>
      </div>
    </main>
  );
}
