"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FileUp, Pencil, Plus, Search, Trash2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, normalizeText } from "@/lib/utils";
import type { Customer, CustomerInput } from "@/lib/types";

const EMPTY: CustomerInput = { name: "", document: "", phone: "", email: "", notes: "" };

export function CustomersView() {
  const { client, refresh } = useApp();
  const data = useAppData();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Customer | null>(null);

  const history = useMemo(() => data.movements.filter((movement) => movement.type === "saida" && movement.customerId), [data.movements]);
  const debts = data.debts ?? [];

  const stats = useMemo(() => {
    const byCustomer = new Map<string, { count: number; total: number }>();
    for (const movement of history) {
      const current = byCustomer.get(movement.customerId ?? "") ?? { count: 0, total: 0 };
      current.count += 1;
      current.total += Math.abs(Number(movement.quantity)) * Number(movement.unitCost ?? 0);
      byCustomer.set(movement.customerId ?? "", current);
    }
    const openDebtTotal = debts.filter((d) => d.status === "open").reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const owingCount = new Set(debts.filter((d) => d.status === "open").map((d) => d.customerId ?? d.customerName.toLowerCase())).size;
    return {
      totalClients: data.customers.length,
      buyers: byCustomer.size,
      revenue: Array.from(byCustomer.values()).reduce((sum, value) => sum + value.total, 0),
      openDebtTotal,
      owingCount,
      byCustomer,
    };
  }, [data.customers, history, debts]);

  const debtByCustomer = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of debts) {
      if (d.status !== "open") continue;
      const key = d.customerId ?? `name:${normalizeText(d.customerName)}`;
      map.set(key, (map.get(key) ?? 0) + Number(d.amount || 0));
    }
    return map;
  }, [debts]);

  const filtered = useMemo(() => {
    const term = normalizeText(search.trim());
    const list = term
      ? data.customers.filter((customer) =>
          normalizeText(`${customer.name} ${customer.document ?? ""} ${customer.phone ?? ""}`).includes(term),
        )
      : data.customers;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [data.customers, search]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setDialogOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setForm({
      name: customer.name,
      document: customer.document ?? "",
      phone: customer.phone ?? "",
      email: customer.email ?? "",
      notes: customer.notes ?? "",
    });
    setDialogOpen(true);
  };

  const save = async () => {
    if (form.name.trim().length < 2) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    setSaving(true);
    try {
      if (editing) await client.updateCustomer(editing.id, form);
      else await client.createCustomer(form);
      await refresh();
      toast.success(editing ? "Cliente atualizado." : "Cliente cadastrado.");
      setDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o cliente.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await client.deleteCustomer(deleting.id);
      await refresh();
      toast.success("Cliente removido. O histórico de vendas foi preservado sem o vínculo.");
      setDeleting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover o cliente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Relação com clientes"
        title="Clientes"
        description="Cadastre quem compra na loja e veja, em cada cliente, todo o histórico de compras registrado nas saídas."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/clientes/devedores"><Wallet className="size-3.5" /> Devedores / Fiado</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/clientes/importar"><FileUp className="size-3.5" /> Importar clientes</Link>
            </Button>
            <Button size="sm" onClick={openNew}><Plus className="size-3.5" /> Novo cliente</Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Clientes cadastrados</p><p className="num mt-1 text-2xl font-extrabold text-ink">{stats.totalClients}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Que já compraram</p><p className="num mt-1 text-2xl font-extrabold text-ink">{stats.buyers}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Vendas vinculadas</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatCurrency(stats.revenue)}</p></CardContent></Card>
        <Card className="border-[#ecd9a8] bg-[#fffaf0]"><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Fiado em aberto</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatCurrency(stats.openDebtTotal)}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{stats.owingCount} {stats.owingCount === 1 ? "cliente devendo" : "clientes devendo"}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2"><Users className="size-4 text-brand-600" /> Base de clientes</CardTitle>
          <div className="relative mt-2 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome, CPF ou telefone" className="pl-9" aria-label="Buscar clientes" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {filtered.length ? (
            <div className="divide-y divide-line">
              {filtered.map((customer) => {
                const summary = stats.byCustomer.get(customer.id);
                const debt = (debtByCustomer.get(customer.id) ?? debtByCustomer.get(`name:${normalizeText(customer.name)}`) ?? 0);
                return (
                  <div key={customer.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href={`/clientes/${customer.id}`} className="block truncate text-[13px] font-bold text-ink hover:text-brand-700">{customer.name}</Link>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {[customer.document, customer.phone, customer.email].filter(Boolean).join(" · ") || "Sem contato cadastrado"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">Cliente desde {formatDate(customer.createdAt)}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <div className="text-right">
                        <p className="num text-[12px] font-bold text-ink">{formatCurrency(summary?.total ?? 0)}</p>
                        <p className="text-[10px] text-muted-foreground">{summary?.count ?? 0} {summary?.count === 1 ? "compra" : "compras"}</p>
                      </div>
                      {debt > 0 ? <Badge variant="warning">Devendo {formatCurrency(debt)}</Badge> : null}
                      <Badge variant={summary ? "success" : "outline"}>{summary ? "Com histórico" : "Sem compras"}</Badge>
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(customer)} aria-label={`Editar ${customer.name}`}><Pencil className="size-3.5" /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(customer)} aria-label={`Excluir ${customer.name}`}><Trash2 className="size-3.5" /></Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line p-8 text-center">
              <p className="text-[13px] font-bold text-ink">Nenhum cliente cadastrado</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">Cadastre um cliente ou importe sua base para começar.</p>
              <Button size="sm" className="mt-3" onClick={openNew}><Plus className="size-3.5" /> Novo cliente</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar cliente" : "Novo cliente"}</DialogTitle>
            <DialogDescription>Os dados ficam separados por empresa, como o restante do Estoqueia.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="customer-name">Nome *</Label><Input id="customer-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Nome do cliente" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="customer-document" optional>CPF/CNPJ</Label><Input id="customer-document" value={form.document ?? ""} onChange={(event) => setForm({ ...form, document: event.target.value })} placeholder="000.000.000-00" /></div>
              <div className="space-y-1.5"><Label htmlFor="customer-phone" optional>Telefone</Label><Input id="customer-phone" value={form.phone ?? ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="(62) 99999-0000" /></div>
            </div>
            <div className="space-y-1.5"><Label htmlFor="customer-email" optional>E-mail</Label><Input id="customer-email" type="email" value={form.email ?? ""} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="cliente@email.com" /></div>
            <div className="space-y-1.5"><Label htmlFor="customer-notes" optional>Observações</Label><Textarea id="customer-notes" value={form.notes ?? ""} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="min-h-20" /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>Salvar cliente</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>O cliente sai da base. As movimentações de venda permanecem no histórico, sem o vínculo.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>Excluir cliente</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
