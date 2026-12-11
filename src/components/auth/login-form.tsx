"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { StartDemoButton } from "@/components/app/start-demo-button";
import { loginSchema } from "@/lib/validations";
import { signIn } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from "@/lib/demo/seed";

type Values = { email: string; password: string };

function safeNext(next?: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  return next;
}

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const router = useRouter();
  const demo = isDemoMode();
  const [error, setError] = useState<string | null>(initialError ?? null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: demo ? DEMO_ADMIN_EMAIL : "",
      password: demo ? DEMO_ADMIN_PASSWORD : "",
    },
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    const result = await signIn(values.email.trim(), values.password);
    if (result.error) {
      setError(result.error);
      return;
    }
    toast.success("Bem-vindo de volta.");
    router.replace(safeNext(next));
    router.refresh();
  };

  return (
    <div className="animate-fade-up">
      <div className="mb-7">
        <h1 className="text-[1.9rem] font-extrabold leading-tight tracking-[-0.04em] text-ink">
          Entrar no Estoqueia
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Acesse o estoque da sua empresa e continue de onde parou.
        </p>
      </div>

      {demo ? (
        <div className="mb-5 overflow-hidden rounded-2xl border border-[#d5e6c5] bg-[#f4faeb]">
          <div className="flex items-start gap-2.5 p-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-lime">
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink">Modo demonstração disponível</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#5b6a54]">
                Abra uma empresa de exemplo com produtos, movimentações e notas. Os dados ficam
                apenas neste navegador.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StartDemoButton size="sm" label="Entrar na demonstração" />
                <span className="font-mono text-[9.5px] text-muted-ink">
                  {DEMO_ADMIN_EMAIL} · {DEMO_ADMIN_PASSWORD}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#8f3823]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="voce@empresa.com.br"
              className="pl-10"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email")}
            />
          </div>
          {errors.email ? (
            <p id="email-error" className="text-[11px] font-medium text-destructive">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Senha</Label>
            <Link
              href="/recuperar-senha"
              className="text-[11px] font-semibold text-brand-700 transition hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              className="pl-10"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password")}
            />
          </div>
          {errors.password ? (
            <p id="password-error" className="text-[11px] font-medium text-destructive">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" className="mt-1 w-full" size="lg" loading={isSubmitting}>
          Entrar <ArrowRight className="size-4" />
        </Button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-muted-foreground">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-bold text-brand-700 hover:underline">
          Criar conta da empresa
        </Link>
      </p>

      <p className="mt-8 text-center text-[10px] leading-relaxed text-muted-foreground">
        Ao entrar, você concorda com os{" "}
        <Link href="/termos" className="underline decoration-line underline-offset-2 hover:text-ink">
          Termos de Uso
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" className="underline decoration-line underline-offset-2 hover:text-ink">
          Política de Privacidade
        </Link>
        .
      </p>
    </div>
  );
}
