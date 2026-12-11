"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Building2, LogOut, RefreshCw } from "lucide-react";
import { AppProvider, useApp } from "@/components/providers/app-provider";
import { AppShell } from "@/components/app/app-shell";
import { LoadingScreen } from "@/components/app/loading";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { signOut } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AppGate>{children}</AppGate>
    </AppProvider>
  );
}

function AppGate({ children }: { children: React.ReactNode }) {
  const { status, error, refresh } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
    }
  }, [status, router, pathname]);

  if (status === "loading" || status === "unauthenticated") {
    return <LoadingScreen label={status === "unauthenticated" ? "Redirecionando para o login…" : undefined} />;
  }

  if (status === "error") {
    return (
      <main id="conteudo" tabIndex={-1} className="grid min-h-dvh place-items-center bg-sand px-4 focus:outline-none">
        <Card className="w-full max-w-md p-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fdf0ec] text-destructive">
            <AlertTriangle className="size-5" />
          </span>
          <h1 className="mt-4 text-lg font-bold text-ink">Não foi possível carregar sua empresa</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{error}</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => refresh()}>
              <RefreshCw className="size-4" /> Tentar novamente
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
            >
              <LogOut className="size-4" /> Sair
            </Button>
          </div>
        </Card>
      </main>
    );
  }

  if (status === "no-company") {
    return <OnboardingCompany />;
  }

  return <AppShell>{children}</AppShell>;
}

function OnboardingCompany() {
  const { refresh } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [saving, setSaving] = useState(false);

  if (isDemoMode()) {
    return <LoadingScreen label="Preparando a empresa de demonstração…" />;
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Informe o nome da empresa.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      toast.error("Supabase não configurado.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.rpc("create_company", {
      p_name: name.trim(),
      p_cnpj: cnpj.trim() || null,
    });
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Empresa criada. Vamos começar!");
    await refresh();
    router.replace("/dashboard");
  };

  return (
    <main id="conteudo" tabIndex={-1} className="grid min-h-dvh place-items-center bg-sand px-4 py-10 focus:outline-none">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center gap-3">
          <LogoMark />
          <div>
            <p className="text-lg font-extrabold tracking-tight text-ink">estoqueia.</p>
            <p className="text-xs text-muted-foreground">Só falta criar sua empresa</p>
          </div>
        </div>
        <Card className="p-6 sm:p-8">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Building2 className="size-5" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
            Vamos configurar sua empresa
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Sua conta ainda não está vinculada a nenhuma empresa. Crie a empresa para começar a
            controlar o estoque. Você será o administrador.
          </p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="company-name">Nome da empresa</Label>
              <Input
                id="company-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Casa Verde Suprimentos"
                autoFocus
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-cnpj" optional>
                CNPJ
              </Label>
              <Input
                id="company-cnpj"
                value={cnpj}
                onChange={(event) => setCnpj(event.target.value)}
                placeholder="00.000.000/0000-00"
                inputMode="numeric"
              />
            </div>
            <Button type="submit" className="w-full" loading={saving}>
              Criar empresa e continuar
            </Button>
          </form>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>Dados isolados por empresa com RLS.</span>
            <button
              type="button"
              className="font-semibold text-brand-700 hover:underline"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
            >
              Sair
            </button>
          </div>
        </Card>
      </div>
    </main>
  );
}
