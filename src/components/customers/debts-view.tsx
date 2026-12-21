"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Loader2,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Upload,
  Wallet,
} from "lucide-react";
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
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, normalizeText, toNumber } from "@/lib/utils";
import type { CustomerDebt, CustomerDebtInput, DebtExtraction } from "@/lib/types";

type DebtForm = {
  customerName: string;
  amount: string;
  dueDate: string;
  description: string;
  notes: string;
};

const EMPTY_FORM: DebtForm = {
  customerName: "",
  amount: "",
  dueDate: "",
  description: "",
  notes: "",
};

type ImportRow = {
  customerName: string;
  amount: number;
  dueDate: string;
  description: string;
  phone: string;
  document: string;
  selected: boolean;
};

export function DebtsView() {
  const { client, refresh } = useApp();
  const data = useAppData();
  const fileRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"open" | "paid" | "all">("open");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<DebtForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CustomerDebt | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const debts = data.debts ?? [];

  const summary = useMemo(() => {
    const open = debts.filter((d) => d.status === "open");
    const paid = debts.filter((d) => d.status === "paid");
    const openTotal = open.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const paidTotal = paid.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const owingCustomers = new Set(open.map((d) => d.customerId ?? normalizeText(d.customerName))).size;
    return { openCount: open.length, openTotal, paidTotal, owingCustomers };
  }, [debts]);

  const filtered = useMemo(() => {
    const term = normalizeText(search.trim());
    return debts.filter((debt) => {
      if (statusFilter !== "all" && debt.status !== statusFilter) return false;
      if (!term) return true;
      return normalizeText(`${debt.customerName} ${debt.description ?? ""} ${debt.notes ?? ""}`).includes(term);
    });
  }, [debts, search, statusFilter]);

  const openNew = () => {
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const save = async () => {
    const amount = toNumber(form.amount);
    if (form.customerName.trim().length < 2) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    if (!(amount > 0)) {
      toast.error("Informe um valor maior que zero.");
      return;
    }
    setSaving(true);
    try {
      const payload: CustomerDebtInput = {
        customerName: form.customerName.trim(),
        amount,
        dueDate: form.dueDate || null,
        description: form.description.trim() || null,
        notes: form.notes.trim() || null,
      };
      await client.createDebt(payload);
      await refresh();
      toast.success("Dívida registrada.");
      setDialogOpen(false);
      setForm(EMPTY_FORM);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  const togglePaid = async (debt: CustomerDebt) => {
    try {
      await client.markDebtPaid(debt.id, debt.status !== "paid");
      await refresh();
      toast.success(debt.status === "paid" ? "Marcado como em aberto." : "Marcado como pago.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar.");
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await client.deleteDebt(deleting.id);
      await refresh();
      toast.success("Lançamento removido.");
      setDeleting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover.");
    } finally {
      setSaving(false);
    }
  };

  const pickImportFiles = (incoming: FileList | null) => {
    const list = Array.from(incoming ?? []);
    if (!list.length) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
    const next: File[] = [];
    for (const file of list) {
      if (!allowed.includes(file.type)) {
        setImportNotice("Formato não aceito. Envie PDF, JPG, PNG ou WebP.");
        continue;
      }
      if (file.size > 4 * 1024 * 1024) {
        setImportNotice("Cada arquivo deve ter no máximo 4 MB.");
        continue;
      }
      next.push(file);
    }
    if (!next.length) return;
    setImportNotice(null);
    setImportFiles((current) => [...current, ...next].slice(0, 8));
  };

  const runExtraction = async () => {
    if (!importFiles.length) {
      setImportNotice("Envie um PDF ou foto da lista de devedores.");
      return;
    }
    setExtracting(true);
    setImportNotice(null);
    try {
      const body = new FormData();
      importFiles.forEach((file) => body.append("file", file));
      const response = await fetch("/api/ai/extract-debts", { method: "POST", body });
      const json = (await response.json()) as { extraction?: DebtExtraction & { count?: number; total?: number }; error?: string };
      if (!response.ok || !json.extraction) {
        setImportNotice(json.error ?? "Não foi possível ler o arquivo.");
        return;
      }
      const rows: ImportRow[] = (json.extraction.debts ?? []).map((d) => ({
        customerName: d.customerName ?? "",
        amount: Number(d.amount ?? 0),
        dueDate: d.dueDate ?? "",
        description: d.description ?? "",
        phone: d.phone ?? "",
        document: d.document ?? "",
        selected: true,
      }));
      setImportRows(rows);
      setImportWarnings(json.extraction.warnings ?? []);
      if (!rows.length) setImportNotice("Nenhum devedor foi identificado.");
      else toast.success(`${rows.length} item(ns) lido(s). Revise antes de importar.`);
    } catch {
      setImportNotice("Não foi possível falar com o servidor de IA. Tente novamente.");
    } finally {
      setExtracting(false);
    }
  };

  const confirmImport = async () => {
    const selected = importRows.filter((r) => r.selected && r.customerName.trim().length >= 2 && Number(r.amount) > 0);
    if (!selected.length) {
      toast.error("Selecione pelo menos um item válido para importar.");
      return;
    }
    setImporting(true);
    try {
      let created = 0;
      let skipped = 0;
      for (const row of selected) {
        // garante cliente (com telefone/doc quando existir)
        if (row.phone?.trim() || row.document?.trim()) {
          await client.importCustomers([
            {
              name: row.customerName.trim(),
              document: row.document?.trim() || null,
              phone: row.phone?.trim() || null,
              email: null,
              notes: "Importado pela lista de devedores",
            },
          ]).catch(() => null);
        }
        const res = await client.importDebts([
          {
            customerName: row.customerName.trim(),
            amount: Number(row.amount),
            dueDate: row.dueDate || null,
            description: row.description?.trim() || null,
            notes: row.document?.trim() ? `Doc: ${row.document.trim()}` : null,
          },
        ]);
        created += res.created;
        skipped += res.skipped;
      }
      await refresh();
      toast.success(`Importação concluída: ${created} lançado(s), ${skipped} duplicado(s)/ignorados.`);
      setImportOpen(false);
      setImportFiles([]);
      setImportRows([]);
      setImportWarnings([]);
      setImportNotice(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao importar.");
    } finally {
      setImporting(false);
    }
  };

  const updateImportRow = (index: number, patch: Partial<ImportRow>) => {
    setImportRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backHref="/clientes"
        eyebrow="Controle de fiado"
        title="Clientes devendo"
        description="Registre quem está devendo, importe uma lista em PDF com IA e marque como pago quando receber."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => { setImportOpen(true); setImportNotice(null); }}>
              <Upload className="size-3.5" /> Importar PDF (IA)
            </Button>
            <Button size="sm" onClick={openNew}>
              <Plus className="size-3.5" /> Novo lançamento
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Em aberto</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatCurrency(summary.openTotal)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Lançamentos em aberto</p><p className="num mt-1 text-2xl font-extrabold text-ink">{summary.openCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Clientes devendo</p><p className="num mt-1 text-2xl font-extrabold text-ink">{summary.owingCustomers}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Já recebido</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatCurrency(summary.paidTotal)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><Wallet className="size-4 text-brand-600" /> Lançamentos</CardTitle>
              <p className="mt-1 text-[11px] text-muted-foreground">Marque como pago quando o cliente quitar.</p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <div className="relative sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar cliente ou descrição" className="pl-9" aria-label="Buscar dívidas" />
              </div>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "open" | "paid" | "all")} className="sm:w-44" aria-label="Filtrar status">
                <option value="open">Em aberto</option>
                <option value="paid">Pagos</option>
                <option value="all">Todos</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {filtered.length ? (
            <div className="divide-y divide-line">
              {filtered.map((debt) => (
                <div key={debt.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[13px] font-bold text-ink">{debt.customerName}</p>
                      <Badge variant={debt.status === "paid" ? "success" : "warning"}>
                        {debt.status === "paid" ? "Pago" : "Em aberto"}
                      </Badge>
                    </div>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {[debt.description, debt.notes].filter(Boolean).join(" • ") || "Sem descrição"}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                      <CalendarDays className="size-3" />
                      {debt.dueDate ? `Venceu/em: ${formatDate(debt.dueDate)}` : `Lançado em ${formatDate(debt.createdAt)}`}
                      {debt.paidAt ? ` • Pago em ${formatDate(debt.paidAt)}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <p className="num text-[14px] font-extrabold text-ink">{formatCurrency(debt.amount)}</p>
                    <Button variant="outline" size="sm" className="h-8" onClick={() => void togglePaid(debt)}>
                      {debt.status === "paid" ? "Reabrir" : <><CheckCircle2 className="size-3.5" /> Pagar</>}
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(debt)} aria-label={`Excluir dívida de ${debt.customerName}`}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line p-8 text-center">
              <CircleDollarSign className="mx-auto size-6 text-muted-foreground" />
              <p className="mt-2 text-[13px] font-bold text-ink">Nenhum lançamento encontrado</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Registre um devedor manualmente ou importe um PDF/foto para a IA extrair os dados.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}><Upload className="size-3.5" /> Importar PDF (IA)</Button>
                <Button size="sm" onClick={openNew}><Plus className="size-3.5" /> Novo lançamento</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo lançamento (fiado)</DialogTitle>
            <DialogDescription>Registre o valor que o cliente está devendo.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="debt-name">Nome do cliente *</Label>
              <Input id="debt-name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Ex.: Maria Silva" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="debt-amount">Valor devido (R$) *</Label>
                <Input id="debt-amount" type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0,00" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="debt-date" optional>Data / vencimento</Label>
                <Input id="debt-date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="debt-desc" optional>Descrição</Label>
              <Input id="debt-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ex.: Compras do mês / fiado mercado" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="debt-notes" optional>Observações</Label>
              <Textarea id="debt-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-20" />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ReceiptText className="size-5 text-brand-600" /> Importar devedores por PDF / foto (IA)</DialogTitle>
            <DialogDescription>
              Envie o PDF ou foto da lista. A IA lê nome, valor, data e descrição. Você confere antes de lançar.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-line bg-[#fbfcf8] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload className="size-4" /> Escolher arquivo(s)
                </Button>
                <Button onClick={() => void runExtraction()} loading={extracting} disabled={extracting || !importFiles.length}>
                  {!extracting ? <BadgeCheck className="size-4" /> : null}
                  Ler com IA
                </Button>
                {importFiles.length ? (
                  <span className="text-[11px] text-muted-foreground">{importFiles.length} arquivo(s) selecionado(s)</span>
                ) : null}
              </div>
              <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png,image/webp,image/heic" multiple className="hidden" onChange={(e) => { pickImportFiles(e.target.files); e.currentTarget.value = ""; }} />
              {importFiles.length ? (
                <div className="flex flex-wrap gap-2">
                  {importFiles.map((file, index) => (
                    <span key={`${file.name}-${index}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[11px]">
                      <FileText className="size-3.5 text-brand-600" />
                      <span className="max-w-[220px] truncate">{file.name}</span>
                      <button type="button" className="text-muted-foreground hover:text-ink" onClick={() => setImportFiles((cur) => cur.filter((_, i) => i !== index))} aria-label={`Remover ${file.name}`}>×</button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">Aceita PDF, JPG, PNG ou WebP (até 4 MB por arquivo).</p>
              )}
              {importNotice ? (
                <div className="rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] px-3 py-2 text-[11.5px] text-[#8a5a12]">{importNotice}</div>
              ) : null}
            </div>

            {extracting ? (
              <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
                <Loader2 className="size-4 animate-spin text-brand-600" />
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">Lendo a lista de devedores...</p>
                  <p className="text-[11px] text-muted-foreground">Isso pode levar alguns segundos.</p>
                </div>
              </div>
            ) : null}

            {importWarnings.length ? (
              <div className="rounded-xl border border-[#f0dfb9] bg-[#fdf7e8] px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#8a5a12]"><AlertTriangle className="size-3.5" /> Avisos da leitura</p>
                <ul className="mt-1 space-y-0.5">
                  {importWarnings.map((warning) => (
                    <li key={warning} className="text-[11px] leading-relaxed text-[#8a5a12]">• {warning}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {importRows.length ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold text-ink">
                    {importRows.filter((r) => r.selected).length} de {importRows.length} selecionado(s) — Total: {formatCurrency(importRows.filter((r) => r.selected).reduce((s, r) => s + (Number(r.amount) || 0), 0))}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setImportRows((cur) => cur.map((r) => ({ ...r, selected: true })))}>Selecionar todos</Button>
                    <Button variant="ghost" size="sm" onClick={() => setImportRows((cur) => cur.map((r) => ({ ...r, selected: false })))}>Limpar</Button>
                  </div>
                </div>
                <div className="max-h-[45vh] overflow-auto rounded-xl border border-line">
                  <table className="w-full min-w-[760px] text-left text-[11.5px]">
                    <thead className="sticky top-0 bg-[#fbfcf8] text-[10px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Ok</th>
                        <th className="px-3 py-2">Cliente</th>
                        <th className="px-3 py-2">Valor (R$)</th>
                        <th className="px-3 py-2">Data</th>
                        <th className="px-3 py-2">Descrição</th>
                        <th className="px-3 py-2">Telefone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-white">
                      {importRows.map((row, index) => (
                        <tr key={index} className={!row.selected ? "opacity-50" : ""}>
                          <td className="px-3 py-2">
                            <input type="checkbox" checked={row.selected} onChange={(e) => updateImportRow(index, { selected: e.target.checked })} aria-label={`Selecionar ${row.customerName || `linha ${index + 1}`}`} />
                          </td>
                          <td className="px-3 py-2"><Input value={row.customerName} onChange={(e) => updateImportRow(index, { customerName: e.target.value })} className="h-8 min-w-[180px]" /></td>
                          <td className="px-3 py-2"><Input type="number" min="0" step="0.01" value={row.amount} onChange={(e) => updateImportRow(index, { amount: Number(e.target.value) })} className="h-8 w-28" /></td>
                          <td className="px-3 py-2"><Input type="date" value={row.dueDate} onChange={(e) => updateImportRow(index, { dueDate: e.target.value })} className="h-8 w-36" /></td>
                          <td className="px-3 py-2"><Input value={row.description} onChange={(e) => updateImportRow(index, { description: e.target.value })} className="h-8 min-w-[180px]" placeholder="Ex.: fiado" /></td>
                          <td className="px-3 py-2"><Input value={row.phone} onChange={(e) => updateImportRow(index, { phone: e.target.value })} className="h-8 min-w-[130px]" placeholder="(00) 00000-0000" /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Fechar</Button>
            <Button onClick={() => void confirmImport()} loading={importing} disabled={!importRows.some((r) => r.selected)}>
              <CheckCircle2 className="size-4" /> Importar selecionados
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover lançamento?</DialogTitle>
            <DialogDescription>
              Isso remove o registro de dívida de <strong>{deleting?.customerName}</strong> ({deleting ? formatCurrency(deleting.amount) : ""}).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => void remove()} loading={saving}>Remover</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
