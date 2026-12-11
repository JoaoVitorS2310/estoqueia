"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordSchema } from "@/lib/validations";
import { sendPasswordReset } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";

type Values = { email: string };

export function ForgotPasswordForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const demo = isDemoMode();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: Values) => {
    setError(null);
    const result = await sendPasswordReset(values.email.trim());
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage(result.message ?? "Verifique seu e-mail.");
  };

  return (
    <div className="animate-fade-up">
      <Link
        href="/login"
        className="mb-6 inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> Voltar para o login
      </Link>

      {message ? (
        <div>
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <MailCheck className="size-5" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.04em] text-ink">
            Confira sua caixa de entrada
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
          <Button asChild variant="outline" className="mt-6 w-full">
            <Link href="/login">Voltar para o login</Link>
          </Button>
          {demo ? (
            <p className="mt-3 rounded-xl bg-[#f4faeb] px-3.5 py-3 text-[11px] leading-relaxed text-[#5b6a54]">
              No modo demonstração não há envio de e-mail. Use o botão de demonstração na tela de
              login para explorar o sistema.
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <h1 className="text-[1.85rem] font-extrabold tracking-[-0.04em] text-ink">
            Recuperar senha
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.
          </p>

          {error ? (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#8f3823]"
            >
              {error}
            </p>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="voce@empresa.com.br"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-[11px] font-medium text-destructive">{errors.email.message}</p>
              ) : null}
            </div>
            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Enviar link de recuperação
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
