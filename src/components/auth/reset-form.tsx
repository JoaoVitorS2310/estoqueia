"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, KeyRound, Link2Off } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { resetPasswordSchema } from "@/lib/validations";
import { updatePassword } from "@/lib/auth";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { isDemoMode } from "@/lib/env";

type Values = { password: string; confirmPassword: string };

export function ResetPasswordForm() {
  const router = useRouter();
  const demo = isDemoMode();
  const [state, setState] = useState<"checking" | "ready" | "invalid">(
    demo ? "invalid" : "checking",
  );
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(resetPasswordSchema) });

  useEffect(() => {
    if (demo) return;
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setState("invalid");
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setState(data.session ? "ready" : "invalid");
    });
  }, [demo]);

  const onSubmit = async (values: Values) => {
    setError(null);
    const result = await updatePassword(values.password);
    if (result.error) {
      setError(result.error);
      return;
    }
    toast.success(result.message ?? "Senha atualizada.");
    router.replace("/dashboard");
    router.refresh();
  };

  if (state === "checking") {
    return (
      <div className="flex items-center justify-center py-10">
        <span className="size-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        <span className="ml-2 text-sm text-muted-foreground">Validando seu link…</span>
      </div>
    );
  }

  if (state === "invalid") {
    return (
      <div className="animate-fade-up text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fdf7e8] text-[#9a620f]">
          <Link2Off className="size-5" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.04em] text-ink">
          Link inválido ou expirado
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {demo
            ? "No modo demonstração não há redefinição de senha. Entre pela tela de login."
            : "Solicite um novo link de recuperação para criar sua senha."}
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/recuperar-senha">Solicitar novo link</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <KeyRound className="size-5" />
      </span>
      <h1 className="mt-4 text-[1.85rem] font-extrabold tracking-[-0.04em] text-ink">
        Criar nova senha
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Escolha uma senha forte com pelo menos 8 caracteres, uma letra e um número.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3.5 py-3 text-[12.5px] text-[#8f3823]"
        >
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="password">Nova senha</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-[11px] font-medium text-destructive">{errors.password.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirme a nova senha</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Repita a senha"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword ? (
            <p className="text-[11px] font-medium text-destructive">{errors.confirmPassword.message}</p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Salvar nova senha <ArrowRight className="size-4" />
        </Button>
      </form>
    </div>
  );
}
