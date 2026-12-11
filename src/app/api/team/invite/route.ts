import { NextResponse } from "next/server";
import { z } from "zod";
import { guardApi, jsonError } from "@/lib/api/guard";
import { getSupabaseServer, getServerUser } from "@/lib/supabase/server";
import { APP_URL, isSupabaseConfigured } from "@/lib/env";
import type { Invite } from "@/lib/types";

export const runtime = "nodejs";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  role: z.enum(["admin", "operador"]).default("operador"),
});

function inviteFromRow(row: Record<string, unknown>): Invite {
  return {
    id: String(row.id),
    companyId: String(row.company_id),
    email: String(row.email),
    role: row.role === "admin" ? "admin" : "operador",
    token: String(row.token),
    status: (row.status as Invite["status"]) ?? "pending",
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
  };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendInviteEmail(input: {
  to: string;
  companyName: string;
  inviterName: string;
  role: "admin" | "operador";
  link: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return false;

  const roleLabel = input.role === "admin" ? "administrador" : "operador";
  const companyName = escapeHtml(input.companyName);
  const inviterName = escapeHtml(input.inviterName);
  const link = escapeHtml(input.link);
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0b1f1c;line-height:1.6;max-width:520px">
      <h2 style="margin:0 0 8px">Você foi convidado para o Estoqueia</h2>
      <p><strong>${inviterName}</strong> convidou você para entrar em <strong>${companyName}</strong> como <strong>${roleLabel}</strong>.</p>
      <p>O Estoqueia controla produtos, entradas por nota fiscal e movimentações da empresa.</p>
      <p style="margin:24px 0">
        <a href="${link}" style="background:#0e7c66;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Aceitar convite</a>
      </p>
      <p style="font-size:12px;color:#6b7a72">Se o botão não funcionar, copie e cole este link no navegador:<br />${link}</p>
      <p style="font-size:12px;color:#6b7a72">O convite expira em 7 dias. Se você não esperava este e-mail, ignore a mensagem.</p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: `Convite para ${input.companyName.replace(/[\r\n]+/g, " ").slice(0, 120)} no Estoqueia`,
        html,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const guard = await guardApi(request, "team-invite");
  if (guard.response) return guard.response;

  if (!isSupabaseConfigured()) {
    return jsonError(
      "O envio de convites reais exige um projeto Supabase configurado. No modo demonstração o convite é local.",
      503,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Envie o e-mail e o papel do convidado.", 400);
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Dados inválidos.", 400);
  }
  const { email, role } = parsed.data;

  const user = await getServerUser();
  const supabase = await getSupabaseServer();
  if (!user || !supabase) return jsonError("Sua sessão expirou. Entre novamente.", 401);

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("company_id, role, status")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError) return jsonError("Não foi possível validar seu acesso.", 500);
  if (!membership) return jsonError("Sua conta não está vinculada a uma empresa.", 403);
  if (membership.role !== "admin") {
    return jsonError("Apenas administradores podem convidar pessoas.", 403);
  }

  const companyId = String(membership.company_id);

  const { data: company } = await supabase
    .from("companies")
    .select("name")
    .eq("id", companyId)
    .maybeSingle();

  const { data: existingProfile } = await supabase
    .from("users")
    .select("id, full_name, email")
    .eq("email", email)
    .limit(1)
    .maybeSingle();

  if (existingProfile) {
    const { data: existingMembership } = await supabase
      .from("memberships")
      .select("id")
      .eq("company_id", companyId)
      .eq("user_id", existingProfile.id)
      .maybeSingle();
    if (existingMembership) {
      return jsonError("Esta pessoa já faz parte da equipe.", 409);
    }
  }

  const { data: pending } = await supabase
    .from("invites")
    .select("id")
    .eq("company_id", companyId)
    .eq("status", "pending")
    .eq("email", email)
    .maybeSingle();
  if (pending) {
    return jsonError("Já existe um convite pendente para este e-mail.", 409);
  }

  const { data: inviteRow, error: insertError } = await supabase
    .from("invites")
    .insert({
      company_id: companyId,
      email,
      role,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (insertError || !inviteRow) {
    return jsonError("Não foi possível criar o convite. Tente novamente em instantes.", 500);
  }

  const invite = inviteFromRow(inviteRow as Record<string, unknown>);
  const link = `${APP_URL.replace(/\/$/, "")}/convite/${invite.token}`;

  const { data: inviter } = await supabase
    .from("users")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const emailSent = await sendInviteEmail({
    to: email,
    companyName: company?.name ?? "sua empresa",
    inviterName: inviter?.full_name ?? user.email ?? "Um administrador",
    role,
    link,
  });

  return NextResponse.json({
    invite,
    emailSent,
    link: emailSent ? undefined : link,
  });
}
