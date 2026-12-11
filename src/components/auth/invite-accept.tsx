"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  Clock,
  Loader2,
  LogOut,
  Mail,
  MailCheck,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { StartDemoButton } from "@/components/app/start-demo-button";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { isDemoMode } from "@/lib/env";
import { signOut } from "@/lib/auth";

type InviteInfo = {
  company_name: string;
  email: string;
  role: "admin" | "operador";
  status: "pending" | "accepted" | "revoked" | "expired";
  expired: boolean;
};

type Screen = "loading" | "invalid" | "ready" | "done";

export function InviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const demo = isDemoMode();
  const [screen, setScreen] = useState<Screen>(demo ? "invalid" : "loading");
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [signingUp, setSigningUp] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);

  const load = useCallback(async () => {
    if (demo) return;
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setScreen("invalid");
      return;
    }
    const { data, error: rpcError } = await supabase.rpc("get_invite", { p_token: token });
    if (rpcError) {
      setError("Não foi possível consultar o convite agora. Tente novamente.");
      setScreen("invalid");
      return;
    }
    if (!data) {
      setError("Convite não encontrado. Ele pode ter sido cancelado ou o link está incompleto.");
      setScreen("invalid");
      return;
    }
    setInvite(data as InviteInfo);
    const { data: sessionData } = await supabase.auth.getSession();
    setSessionEmail(sessionData.session?.user.email ?? null);
    setScreen("ready");
  }, [demo, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const accept = async () => {
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setAccepting(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc("accept_invite", { p_token: token });
    setAccepting(false);
    if (rpcError) {
      setError(rpcError.message || "Não foi possível aceitar o convite.");
      return;
    }
    setScreen("done");
    toast.success("Convite aceito. Bem-vindo à equipe!");
    router.replace("/dashboard");
    router.refresh();
  };

  const signup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!invite) return;
    setError(null);
    if (fullName.trim().length < 3) {
      setError("Informe seu nome completo.");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("A senha precisa ter 8 caracteres, uma letra e um número.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }
    if (!consent) {
      setError("Para criar a conta, aceite a Política de Privacidade e os Termos de Uso.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) return;

    setSigningUp(true);
    const { data, error: signError } = await supabase.auth.signUp({
      email: invite.email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/convite/${token}`)}`,
        data: {
          full_name: fullName.trim(),
          consent_version: "2026-12-11",
          consent_accepted_at: new Date().toISOString(),
        },
      },
    });
    setSigningUp(false);

    if (signError) {
      setError(
        /already/i.test(signError.message)
          ? "Este e-mail já tem conta. Entre com sua senha para aceitar o convite."
          : signError.message,
      );
      return;
    }
    if (!data.session) {
      setNeedsConfirmation(true);
      return;
    }
    await accept();
  };

  if (demo) {
    return (
      <div className="animate-fade-up text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <UserPlus className="size-5" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.04em] text-ink">
          Convites por e-mail
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Nesta demonstração não há servidor de e-mail nem banco compartilhado, então o link do convite
          não abre uma equipe real. No ambiente de produção, a pessoa convidada cria a conta e entra
          direto na empresa.
        </p>
        <div className="mt-6 space-y-2">
          <StartDemoButton label="Explorar a demonstração" className="w-full" />
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Ir para o login</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (screen === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Verificando o convite…
      </div>
    );
  }

  if (screen === "invalid" || !invite) {
    return (
      <div className="animate-fade-up text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fdf7e8] text-[#9a620f]">
          <AlertCircle className="size-5" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.04em] text-ink">Convite indisponível</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {error ?? "Este link não é válido ou expirou. Peça um novo convite ao administrador da empresa."}
        </p>
        <div className="mt-6 space-y-2">
          <Button asChild className="w-full">
            <Link href="/login">Entrar na minha conta</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/">Voltar ao site</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (screen === "done") {
    return (
      <div className="animate-fade-up text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-600 text-white">
          <Check className="size-5" strokeWidth={3} />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.04em] text-ink">Convite aceito</h1>
        <p className="mt-2 text-sm text-muted-foreground">Abrindo o estoque de {invite.company_name}…</p>
      </div>
    );
  }

  const statusBlocked = invite.status !== "pending" || invite.expired;
  const wrongAccount =
    Boolean(sessionEmail) && sessionEmail!.toLowerCase() !== invite.email.toLowerCase();

  return (
    <div className="animate-fade-up">
      <div className="rounded-2xl border border-[#d5e6c5] bg-[#f4faeb] p-4">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-800">
          <Mail className="size-3" /> Convite de equipe
        </p>
        <h1 className="mt-1.5 text-[1.7rem] font-extrabold leading-tight tracking-[-0.04em] text-ink">
          Entrar em {invite.company_name}
        </h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4f5f48]">
          Você foi convidado como{" "}
          <strong className="font-bold">{invite.role === "admin" ? "Administrador" : "Operador"}</strong>.
          O acesso é vinculado ao e-mail <strong className="font-bold">{invite.email}</strong>.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#f1cec5] bg-[#fdf0ec] px-3.5 py-3 text-[12px] leading-relaxed text-[#8f3823]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {needsConfirmation ? (
        <div className="mt-5 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <MailCheck className="size-5" />
          </span>
          <h2 className="mt-3 text-lg font-extrabold tracking-tight text-ink">Confirme seu e-mail</h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
            Enviamos um link para <strong className="font-semibold text-ink">{invite.email}</strong>.
            Depois de confirmar, você volta para esta página e o convite é aceito automaticamente.
          </p>
          <Button asChild variant="outline" className="mt-4 w-full">
            <Link href="/login">Já confirmei, quero entrar</Link>
          </Button>
        </div>
      ) : statusBlocked ? (
        <div className="mt-5 rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] p-4 text-center">
          <Clock className="mx-auto size-5 text-[#9a620f]" />
          <p className="mt-2 text-[13px] font-bold text-ink">
            {invite.expired ? "Este convite expirou" : "Este convite já foi usado ou cancelado"}
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#8a5a12]">
            Peça um novo convite ao administrador da empresa.
          </p>
          <Button asChild variant="outline" className="mt-3 w-full bg-white">
            <Link href="/login">Entrar na minha conta</Link>
          </Button>
        </div>
      ) : wrongAccount ? (
        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] p-3.5">
            <p className="text-[12px] font-bold text-ink">Você está conectado com outro e-mail</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#8a5a12]">
              Sessão atual: <strong className="font-semibold">{sessionEmail}</strong>. Este convite é para{" "}
              <strong className="font-semibold">{invite.email}</strong>.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={async () => {
              await signOut();
              window.location.reload();
            }}
          >
            <LogOut className="size-4" /> Sair e usar outro e-mail
          </Button>
        </div>
      ) : sessionEmail ? (
        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-line bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
              <ShieldCheck className="size-3.5 text-brand-700" /> Convite validado
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              Conectado como <strong className="font-semibold text-ink">{sessionEmail}</strong>. Ao aceitar,
              você passa a ver apenas os dados de {invite.company_name}.
            </p>
          </div>
          <Button className="w-full" size="lg" loading={accepting} onClick={() => void accept()}>
            Aceitar convite <ArrowRight className="size-4" />
          </Button>
        </div>
      ) : (
        <form onSubmit={signup} className="mt-5 space-y-3.5" noValidate>
          <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">Crie sua conta</p>
          <div className="space-y-1.5">
            <Label htmlFor="invite-name">Seu nome</Label>
            <Input
              id="invite-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Nome e sobrenome"
              autoComplete="name"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">E-mail do convite</Label>
            <Input id="invite-email" value={invite.email} readOnly disabled className="bg-[#f4f6f1]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-password">Senha</Label>
            <PasswordInput
              id="invite-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo de 8 caracteres"
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-confirm">Confirme a senha</Label>
            <PasswordInput
              id="invite-confirm"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repita a senha"
              autoComplete="new-password"
            />
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-relaxed text-[#536159]">
            <Checkbox checked={consent} onCheckedChange={(checked) => setConsent(checked === true)} className="mt-0.5" />
            <span>
              Li e aceito a{" "}
              <Link href="/privacidade" target="_blank" className="font-semibold text-brand-700 hover:underline">
                Política de Privacidade
              </Link>{" "}
              e os{" "}
              <Link href="/termos" target="_blank" className="font-semibold text-brand-700 hover:underline">
                Termos de Uso
              </Link>
              .
            </span>
          </label>
          <Button type="submit" size="lg" className="w-full" loading={signingUp}>
            Criar conta e entrar <ArrowRight className="size-4" />
          </Button>
          <p className="text-center text-[12px] text-muted-foreground">
            Já tem conta?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(`/convite/${token}`)}`}
              className="font-bold text-brand-700 hover:underline"
            >
              Entrar
            </Link>
          </p>
          <p className="flex items-center justify-center gap-1 text-center text-[10px] text-muted-foreground">
            <Building2 className="size-3" /> Empresa: {invite.company_name}
          </p>
        </form>
      )}
    </div>
  );
}
