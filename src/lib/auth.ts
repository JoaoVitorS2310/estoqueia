import { endDemoSession, startDemoSession } from "@/lib/demo/session";
import { isDemoMode } from "@/lib/env";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

export type AuthResult = {
  error?: string;
  needsConfirmation?: boolean;
  message?: string;
};

const AUTH_ERRORS: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos. Confira os dados e tente novamente.",
  "Email not confirmed": "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.",
  "User already registered": "Este e-mail já tem conta no Estoqueia. Tente entrar ou recuperar a senha.",
  "Password should be at least 6 characters": "A senha precisa ter pelo menos 8 caracteres.",
  "Email rate limit exceeded": "Muitas tentativas em pouco tempo. Aguarde alguns minutos.",
  "For security purposes, you can only request this once every 60 seconds":
    "Aguarde 60 segundos antes de solicitar novamente.",
  "New password should be different from the old password":
    "A nova senha precisa ser diferente da atual.",
};

function friendly(message?: string) {
  if (!message) return "Não foi possível concluir. Tente novamente.";
  return AUTH_ERRORS[message] ?? message;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (isDemoMode()) {
    startDemoSession(email);
    return {};
  }
  const supabase = getSupabaseBrowser();
  if (!supabase) return { error: "Supabase não configurado. Consulte o README." };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendly(error.message) };
  return {};
}

export async function signUpAccount(input: {
  fullName: string;
  companyName: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  if (isDemoMode()) {
    startDemoSession(input.email);
    return {};
  }
  const supabase = getSupabaseBrowser();
  if (!supabase) return { error: "Supabase não configurado. Consulte o README." };

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      data: {
        full_name: input.fullName,
        company_name: input.companyName,
        consent_version: "2026-12-11",
        consent_accepted_at: new Date().toISOString(),
      },
    },
  });

  if (error) return { error: friendly(error.message) };

  if (!data.session) {
    return {
      needsConfirmation: true,
      message:
        "Conta criada. Enviamos um link de confirmação para o seu e-mail — confirme para entrar.",
    };
  }

  return {};
}

export async function sendPasswordReset(email: string): Promise<AuthResult> {
  if (isDemoMode()) {
    return {
      message:
        "No modo demonstração não enviamos e-mails. Use o botão de demonstração para explorar o sistema.",
    };
  }
  const supabase = getSupabaseBrowser();
  if (!supabase) return { error: "Supabase não configurado." };

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
  });
  if (error) return { error: friendly(error.message) };
  return {
    message:
      "Se este e-mail estiver cadastrado, você receberá um link para criar uma nova senha.",
  };
}

export async function updatePassword(password: string): Promise<AuthResult> {
  if (isDemoMode()) return { error: "Ação indisponível no modo demonstração." };
  const supabase = getSupabaseBrowser();
  if (!supabase) return { error: "Supabase não configurado." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: friendly(error.message) };
  return { message: "Senha atualizada com sucesso." };
}

export async function signOut() {
  endDemoSession();
  if (isDemoMode()) return;
  const supabase = getSupabaseBrowser();
  await supabase?.auth.signOut();
}
