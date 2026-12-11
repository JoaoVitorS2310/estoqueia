import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-sand">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-sand/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Estoqueia, página inicial">
            <Logo />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild size="sm" className="h-9">
              <Link href="/cadastro">Começar agora</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-4xl px-4 pb-16 pt-10 focus:outline-none sm:px-6 sm:pt-14">{children}</main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-brand-600" />
            © {new Date().getFullYear()} Estoqueia · feito para empresas brasileiras
          </div>
          <nav className="flex flex-wrap gap-4 text-[11.5px] font-semibold text-[#4c5a53]" aria-label="Institucional">
            <Link href="/privacidade" className="hover:text-brand-700">Privacidade</Link>
            <Link href="/termos" className="hover:text-brand-700">Termos</Link>
            <Link href="/ajuda" className="hover:text-brand-700">Ajuda</Link>
            <Link href="/" className="inline-flex items-center gap-1 hover:text-brand-700">
              <ArrowLeft className="size-3" /> Site
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
