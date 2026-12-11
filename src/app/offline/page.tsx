import type { Metadata } from "next";
import { CloudOff, Home, RefreshCw } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sem conexão",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main id="conteudo" tabIndex={-1} className="grid min-h-dvh place-items-center bg-sand px-4 focus:outline-none">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex items-center justify-center gap-2.5">
          <LogoMark className="size-9" />
          <span className="text-xl font-extrabold tracking-[-0.04em] text-ink">
            estoqueia<span className="text-brand-500">.</span>
          </span>
        </div>

        <span className="mx-auto mt-8 grid size-16 place-items-center rounded-2xl bg-white text-brand-700 shadow-soft">
          <CloudOff className="size-7" />
        </span>

        <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Sem conexão
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          O Estoqueia precisa de conexão para carregar saldos e registrar movimentações. Os dados
          da empresa continuam salvos. Verifique sua internet e tente de novo.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <a href="/dashboard" className={cn(buttonVariants(), "w-full sm:w-auto")}>
            <RefreshCw className="size-4" /> Tentar novamente
          </a>
          <a
            href="/"
            className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}
          >
            <Home className="size-4" /> Ir para o início
          </a>
        </div>

        <p className="mt-6 text-[10.5px] leading-relaxed text-muted-foreground">
          Se você instalou o app, esta página abre mesmo sem internet. Nenhum dado da empresa fica
          guardado no cache do navegador.
        </p>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var t=setInterval(function(){if(document.visibilityState!=='visible')return;fetch('/?offline-check='+Date.now(),{cache:'no-store'}).then(function(r){if(r.ok){clearInterval(t);location.reload();}}).catch(function(){});},8000);})();",
          }}
        />
      </div>
    </main>
  );
}
