"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Check, MailCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { signupSchema } from "@/lib/validations";
import { signUpAccount } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";

type Values = {
  fullName: string;
  companyName: string;
  email: string;
  password: string;
  confirmPassword: string;
  consent: true;
};

export function SignupForm() {
  const router = useRouter();
  const demo = isDemoMode();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      companyName: "",
      email: "",
      password: "",
      confirmPassword: "",
      consent: false as unknown as true,
    },
  });

  const password = watch("password");

  const onSubmit = async (values: Values) => {
    setError(null);
    const result = await signUpAccount({
      fullName: values.fullName.trim(),
      companyName: values.companyName.trim(),
      email: values.email.trim(),
      password: values.password,
    });

    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.needsConfirmation) {
      setSentTo(values.email.trim());
      return;
    }
    toast.success("Conta criada. Bem-vindo ao Estoqueia!");
    router.replace("/dashboard");
    router.refresh();
  };

  if (sentTo) {
    return (
      <div className="animate-fade-up text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <MailCheck className="size-6" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.04em] text-ink">
          Confirme seu e-mail
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Enviamos um link de confirmação para{" "}
          <span className="font-semibold text-ink">{sentTo}</span>. Abra o e-mail para ativar a conta
          e entrar no Estoqueia.
        </p>
        <div className="mt-6 space-y-2">
          <Button asChild className="w-full">
            <Link href="/login">Ir para o login</Link>
          </Button>
          <p className="text-[11px] text-muted-foreground">
            Não recebeu? Confira o spam ou tente criar a conta novamente em alguns minutos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <h1 className="text-[1.85rem] font-extrabold leading-tight tracking-[-0.04em] text-ink">
          Criar conta da empresa
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Você entra como administrador. Pode convidar operadores depois.
        </p>
      </div>

      {demo ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#d5e6c5] bg-[#f4faeb] px-3.5 py-3">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-700" />
          <p className="text-[11.5px] leading-relaxed text-[#5b6a54]">
            <strong className="text-ink">Modo demonstração:</strong> a conta abrirá a empresa de
            exemplo “Casa Verde Suprimentos”, com dados fictícios salvos neste navegador.
          </p>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Seu nome</Label>
            <Input
              id="fullName"
              autoComplete="name"
              placeholder="João Vitor"
              aria-invalid={!!errors.fullName}
              {...register("fullName")}
            />
            {errors.fullName ? (
              <p className="text-[11px] font-medium text-destructive">{errors.fullName.message}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="companyName">Empresa</Label>
            <Input
              id="companyName"
              autoComplete="organization"
              placeholder="Casa Verde Suprimentos"
              aria-invalid={!!errors.companyName}
              {...register("companyName")}
            />
            {errors.companyName ? (
              <p className="text-[11px] font-medium text-destructive">{errors.companyName.message}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail de acesso</Label>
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

        <div className="space-y-1.5">
          <Label htmlFor="password">Senha</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium">
            {[
              { label: "8+ caracteres", ok: password.length >= 8 },
              { label: "uma letra", ok: /[A-Za-z]/.test(password) },
              { label: "um número", ok: /\d/.test(password) },
            ].map((rule) => (
              <span
                key={rule.label}
                className={rule.ok ? "inline-flex items-center gap-1 text-brand-700" : "inline-flex items-center gap-1 text-muted-foreground"}
              >
                <Check className={`size-3 ${rule.ok ? "opacity-100" : "opacity-40"}`} strokeWidth={3} />
                {rule.label}
              </span>
            ))}
          </div>
          {errors.password ? (
            <p className="text-[11px] font-medium text-destructive">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirme a senha</Label>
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

        <Controller
          control={control}
          name="consent"
          render={({ field }) => (
            <div>
              <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] leading-relaxed text-[#536159]">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  aria-invalid={!!errors.consent}
                  className="mt-0.5"
                />
                <span>
                  Li e aceito a{" "}
                  <Link href="/privacidade" target="_blank" className="font-semibold text-brand-700 hover:underline">
                    Política de Privacidade
                  </Link>{" "}
                  e os{" "}
                  <Link href="/termos" target="_blank" className="font-semibold text-brand-700 hover:underline">
                    Termos de Uso
                  </Link>
                  , incluindo o tratamento dos dados para operar o estoque.
                </span>
              </label>
              {errors.consent ? (
                <p className="mt-1 text-[11px] font-medium text-destructive">{errors.consent.message}</p>
              ) : null}
            </div>
          )}
        />

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Criar conta <ArrowRight className="size-4" />
        </Button>
      </form>

      <p className="mt-5 text-center text-[12.5px] text-muted-foreground">
        Já tem conta?{" "}
        <Link href="/login" className="font-bold text-brand-700 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
