"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

export default function FinalizarAcessoPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirmando seu acesso…");

  useEffect(() => {
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : "";
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");
    const supabase = getSupabaseBrowser();

    if (!supabase || !accessToken || !refreshToken) {
      setMessage("Link inválido ou expirado. Volte ao login e solicite um novo.");
      return;
    }

    supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) {
          setMessage("Não foi possível confirmar o acesso. Tente entrar novamente.");
          return;
        }
        router.replace(type === "recovery" ? "/redefinir-senha" : "/dashboard");
      });
  }, [router]);

  return (
    <main id="conteudo" tabIndex={-1} className="grid min-h-dvh place-items-center bg-sand px-6 focus:outline-none">
      <div className="flex flex-col items-center gap-4 text-center">
        <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
        <p className="text-sm font-medium text-muted-foreground" role="status">
          {message}
        </p>
      </div>
    </main>
  );
}
