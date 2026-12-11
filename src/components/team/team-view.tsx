"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  Link2,
  LockKeyhole,
  Mail,
  MailCheck,
  MoreVertical,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { RoleBadge } from "@/components/app/status-badges";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { Membership, Role } from "@/lib/types";

export function TeamView() {
  const data = useAppData();
  const { client, refresh, mode } = useApp();
  const isAdmin = data.user.role === "admin";

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("operador");
  const [inviting, setInviting] = useState(false);
  const [inviteNotice, setInviteNotice] = useState<{ email: string; emailSent: boolean; token: string } | null>(null);
  const [removing, setRemoving] = useState<Membership | null>(null);
  const [removingBusy, setRemovingBusy] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [roleBusyId, setRoleBusyId] = useState<string | null>(null);

  const pending = data.invites.filter((invite) => invite.status === "pending");

  const invite = async () => {
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
      toast.error("Informe um e-mail válido.");
      return;
    }
    setInviting(true);
    try {
      const response = await client.inviteMember(normalized, role);
      await refresh();
      setEmail("");
      setInviteNotice({ email: normalized, emailSent: response.emailSent, token: response.invite.token });
      toast.success(
        response.emailSent
          ? "Convite enviado por e-mail."
          : "Convite criado. Copie o link e envie para a pessoa.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar o convite.");
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (membership: Membership, nextRole: Role) => {
    if (nextRole === membership.role) return;
    setRoleBusyId(membership.id);
    try {
      await client.updateMemberRole(membership.id, nextRole);
      await refresh();
      toast.success(`${membership.profile?.fullName ?? "Membro"} agora é ${nextRole === "admin" ? "administrador" : "operador"}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível alterar o papel.");
    } finally {
      setRoleBusyId(null);
    }
  };

  const removeMember = async () => {
    if (!removing) return;
    setRemovingBusy(true);
    try {
      await client.removeMember(removing.id);
      await refresh();
      toast.success("Membro removido da equipe.");
      setRemoving(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover o membro.");
    } finally {
      setRemovingBusy(false);
    }
  };

  const revoke = async (id: string) => {
    setRevokingId(id);
    try {
      await client.revokeInvite(id);
      await refresh();
      toast.success("Convite revogado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível revogar o convite.");
    } finally {
      setRevokingId(null);
    }
  };

  const copyInvite = async (token: string) => {
    const link = `${window.location.origin}/convite/${token}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link do convite copiado.");
    } catch {
      toast.error("Não foi possível copiar. Copie manualmente: " + link);
    }
  };

  if (!isAdmin) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Gestão" title="Equipe" />
        <Card className="p-4">
          <EmptyState
            icon={<LockKeyhole className="size-5" />}
            title="Área restrita ao administrador"
            description="Só administradores podem convidar, alterar papéis e remover membros da equipe."
            action={
              <Button asChild variant="outline">
                <Link href="/dashboard">Voltar ao dashboard</Link>
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Gestão"
        title="Equipe"
        description="Convide operadores ou administradores. Cada pessoa entra com o próprio login e vê apenas os dados desta empresa."
        actions={
          <Button asChild variant="outline">
            <Link href="/configuracoes">
              <ShieldCheck className="size-4" /> Configurações
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Membros</CardTitle>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {data.members.length} {data.members.length === 1 ? "pessoa" : "pessoas"} com acesso ativo
                </p>
              </div>
              <Badge variant="brand">{data.members.filter((member) => member.role === "admin").length} admin</Badge>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-line">
                {data.members.map((member) => {
                  const isSelf = member.userId === data.user.id;
                  const isLastAdmin =
                    member.role === "admin" && data.members.filter((item) => item.role === "admin").length <= 1;
                  return (
                    <div key={member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <Avatar name={member.profile?.fullName ?? "Membro"} src={member.profile?.avatarUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[12.5px] font-bold text-ink">
                            {member.profile?.fullName ?? "Membro"}
                          </p>
                          {isSelf ? <Badge variant="outline">você</Badge> : null}
                          {member.role === "admin" ? (
                            <Crown className="size-3 text-[#9a620f]" aria-label="Administrador" />
                          ) : null}
                        </div>
                        <p className="truncate text-[10.5px] text-muted-foreground">
                          {member.profile?.email ?? "e-mail não disponível"} · desde {formatDate(member.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Select
                          value={member.role}
                          onChange={(event) => void changeRole(member, event.target.value as Role)}
                          disabled={isSelf || isLastAdmin || roleBusyId === member.id}
                          aria-label={`Papel de ${member.profile?.fullName ?? "membro"}`}
                          className="h-8 w-[136px] text-[11px]"
                        >
                          <option value="admin">Administrador</option>
                          <option value="operador">Operador</option>
                        </Select>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-ink"
                              aria-label={`Ações de ${member.profile?.fullName ?? "membro"}`}
                            >
                              <MoreVertical className="size-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem disabled={isSelf} onClick={() => setRemoving(member)}>
                              <Trash2 /> {isSelf ? "Você não pode se remover" : "Remover da equipe"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Convites pendentes</CardTitle>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Links válidos por 7 dias. A pessoa cria a conta e entra direto na empresa.
                </p>
              </div>
              <Badge variant={pending.length ? "warning" : "outline"}>{pending.length}</Badge>
            </CardHeader>
            <CardContent className="p-0">
              {pending.length === 0 ? (
                <div className="px-4 py-8">
                  <EmptyState
                    compact
                    icon={<MailCheck className="size-5" />}
                    title="Nenhum convite pendente"
                    description="Todos os convites enviados já foram aceitos ou revogados."
                  />
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {pending.map((inviteRow) => (
                    <div key={inviteRow.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fdf7e8] text-[#9a620f]">
                        <Mail className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{inviteRow.email}</p>
                        <p className="text-[10.5px] text-muted-foreground">
                          {inviteRow.role === "admin" ? "Administrador" : "Operador"} · expira em{" "}
                          {formatDate(inviteRow.expiresAt)}
                        </p>
                      </div>
                      {mode === "supabase" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 gap-1 px-2 text-[10.5px]"
                          onClick={() => void copyInvite(inviteRow.token)}
                        >
                          <Copy className="size-3" /> Link
                        </Button>
                      ) : (
                        <Badge variant="outline">simulado</Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-[10.5px] text-destructive hover:bg-[#fdf0ec] hover:text-destructive"
                        loading={revokingId === inviteRow.id}
                        onClick={() => void revoke(inviteRow.id)}
                      >
                        Revogar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Convidar pessoa</CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Ela recebe um link para criar a conta já vinculada à empresa.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="invite-email">E-mail</Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="pessoa@empresa.com.br"
                  inputMode="email"
                  autoComplete="off"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void invite();
                    }
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-role">Papel</Label>
                <Select
                  id="invite-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value as Role)}
                >
                  <option value="operador">Operador — movimenta e consulta</option>
                  <option value="admin">Administrador — gerencia tudo</option>
                </Select>
              </div>
              <Button className="w-full" onClick={() => void invite()} loading={inviting} disabled={!email.trim()}>
                <Send className="size-4" /> Enviar convite
              </Button>

              {inviteNotice ? (
                <div className="rounded-xl border border-[#d9e5cf] bg-[#f5faec] p-3">
                  <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-ink">
                    <Check className="size-3.5 text-brand-700" />
                    {inviteNotice.emailSent ? "Convite enviado" : "Convite criado"}
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#5b6a54]">
                    {inviteNotice.emailSent
                      ? `Enviamos o link para ${inviteNotice.email}.`
                      : mode === "demo"
                        ? "No modo demonstração não há envio de e-mail. O convite fica registrado apenas neste navegador."
                        : "O envio de e-mail não está configurado. Copie o link e envie manualmente."}
                  </p>
                  {mode === "supabase" && !inviteNotice.emailSent ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 h-7 gap-1 bg-white text-[10px]"
                      onClick={() => void copyInvite(inviteNotice.token)}
                    >
                      <Link2 className="size-3" /> Copiar link do convite
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <div className="rounded-xl bg-[#f7f8f4] p-3 text-[10px] leading-relaxed text-muted-foreground">
                <p className="flex items-center gap-1.5 font-bold text-ink">
                  <ShieldCheck className="size-3.5 text-brand-700" /> Isolamento por empresa
                </p>
                <p className="mt-1">
                  Todo acesso é validado pelo vínculo ativo. O convite expira em 7 dias e pode ser revogado
                  a qualquer momento.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">O que cada papel pode fazer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {[
                {
                  title: "Administrador",
                  text: "Produtos, movimentações, notas, equipe, configurações, depósitos e exclusão de produtos.",
                },
                {
                  title: "Operador",
                  text: "Consulta produtos, registra movimentações e importa/confirma notas. Não gerencia equipe nem configurações.",
                },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-line bg-[#fcfdfa] p-3">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                    {item.title === "Administrador" ? <Crown className="size-3.5 text-[#9a620f]" /> : <Users className="size-3.5 text-brand-700" />}
                    {item.title}
                  </p>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-[#f0dfb9] bg-[#fdfbf3]">
            <CardContent className="flex items-start gap-2.5 p-4">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#9a620f]" />
              <div>
                <p className="text-[11.5px] font-bold text-ink">Sempre mantenha um administrador</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#8a5a12]">
                  A empresa precisa de pelo menos uma pessoa com papel de administrador. Você não pode
                  alterar o próprio papel nem se remover.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remover {removing?.profile?.fullName ?? "esta pessoa"} da equipe?
            </AlertDialogTitle>
            <AlertDialogDescription>
              O acesso à empresa é revogado imediatamente. O histórico de movimentações registrado por
              ela permanece no sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removingBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              tone="danger"
              disabled={removingBusy}
              onClick={(event) => {
                event.preventDefault();
                void removeMember();
              }}
            >
              {removingBusy ? "Removendo…" : "Remover acesso"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
