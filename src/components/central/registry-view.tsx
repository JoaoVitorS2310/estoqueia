"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/input";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { SystemRecordInput } from "@/lib/types";

const TITLES: Record<string, { title: string; subtitle: string; fields: string[] }> = {
  supplier: { title: "Fornecedores", subtitle: "Cadastro de fornecedores", fields: ["Documento", "Contato", "Cidade"] },
  carrier: { title: "Transportadoras", subtitle: "Transportadoras e entregas", fields: ["Documento", "Contato", "Cidade"] },
  representative: { title: "Representantes", subtitle: "Representantes comerciais", fields: ["Documento", "Contato", "Região"] },
  location: { title: "Localidades", subtitle: "Cidades e regiões atendidas", fields: ["UF", "Região"] },
  salesplan: { title: "Plano de Vendas", subtitle: "Metas e planos comerciais", fields: ["Período", "Responsável", "Observações"] },
  order: { title: "Pedidos", subtitle: "Pedidos de clientes", fields: ["Cliente", "Valor", "Observações"] },
  budget: { title: "Orçamentos", subtitle: "Propostas e orçamentos", fields: ["Cliente", "Validade", "Observações"] },
  tender: { title: "Licitações", subtitle: "Editais, empenhos egrupos", fields: ["Órgão", "Número", "Valor"] },
  payable: { title: "Contas a Pagar", subtitle: "Despesas e fornecedores", fields: ["Fornecedor", "Descrição"] },
  receivable: { title: "Contas a Receber", subtitle: "Recebimentos previstos", fields: ["Cliente", "Descrição"] },
  bank: { title: "Controle Bancário", subtitle: "Contas e movimentações", fields: ["Banco", "Agência/Conta"] },
  return: { title: "Devolução de Mercadorias", subtitle: "Devoluções de clientes", fields: ["Cliente", "Motivo"] },
  credit: { title: "Crédito/Débito", subtitle: "Créditos e débitos de clientes", fields: ["Cliente", "Descrição"] },
  setting: { title: "Parâmetros do Sistema", subtitle: "Configurações operacionais", fields: ["Chave", "Valor"] },
  holiday: { title: "Feriados", subtitle: "Datas de fechamento", fields: ["Descrição"] },
  cfop: { title: "CFOP", subtitle: "Códigos fiscais", fields: ["Código", "Descrição"] },
  "fiscal-book": { title: "Livros Fiscais", subtitle: "Registros fiscais", fields: ["Período", "Descrição"] },
  "stat-sales": { title: "Estatísticas de Vendas", subtitle: "Indicadores de vendas", fields: ["Período", "Meta"] },
  "stat-purchases": { title: "Estatísticas de Compras", subtitle: "Indicadores de compras", fields: ["Período", "Meta"] },
  "stat-compare": { title: "Comparativo", subtitle: "Comparativo de períodos", fields: ["Período A", "Período B"] },
  "stat-growth": { title: "Crescimento", subtitle: "Evolução do negócio", fields: ["Período", "Meta"] },
  reminder: { title: "Lembretes", subtitle: "Anotações e tarefas", fields: ["Observações"] },
};

const DEFAULT_KIND = "supplier";

export function RegistryView({ initialKind }: { initialKind?: string }) {
  const router = useRouter();
  const data = useAppData();
  const { client, refresh } = useApp();
  const [kind, setKind] = useState(initialKind && TITLES[initialKind] ? initialKind : DEFAULT_KIND);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", status: "", dueDate: "", amount: "", extra: ["", "", ""] as string[] });
  const meta = TITLES[kind] ?? TITLES[DEFAULT_KIND];
  const records = useMemo(() => data.systemRecords.filter((item) => item.kind === kind), [data.systemRecords, kind]);

  const openNew = () => {
    setEditing(null);
    setForm({ title: "", status: "", dueDate: "", amount: "", extra: ["", "", ""] });
    setOpen(true);
  };

  const openEdit = (id: string) => {
    const record = records.find((item) => item.id === id);
    if (!record) return;
    setEditing(id);
    setForm({
      title: record.title,
      status: record.status ?? "",
      dueDate: record.dueDate ?? "",
      amount: record.amount ? String(record.amount) : "",
      extra: meta.fields.map((field, index) => String(record.data[`campo${index + 1}`] ?? "")),
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error("Informe o título."); return; }
    setSaving(true);
    try {
      const payload: SystemRecordInput = {
        kind,
        title: form.title,
        status: form.status || null,
        dueDate: form.dueDate || null,
        amount: form.amount ? Number(form.amount) : null,
        data: Object.fromEntries(meta.fields.map((field, index) => [`campo${index + 1}`, form.extra[index] || null])),
      };
      if (editing) await client.saveSystemRecord({ ...payload, id: editing });
      else await client.saveSystemRecord(payload);
      await refresh();
      toast.success(editing ? "Registro atualizado." : "Registro criado.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Central operacional" title={meta.title} description={meta.subtitle} backHref="/central"
        actions={<Button size="sm" onClick={openNew}><Plus className="size-3.5" /> Novo registro</Button>} />

      <Select value={kind} onChange={(event) => { setKind(event.target.value); router.replace(`/central/registros?tipo=${event.target.value}`); }} aria-label="Tipo de registro" className="max-w-xs">
        {Object.entries(TITLES).map(([key, value]) => <option key={key} value={key}>{value.title}</option>)}
      </Select>

      {records.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {records.map((record) => (
            <Card key={record.id}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink">{record.title}</p>
                  {meta.fields.map((field, fieldIndex) => record.data[`campo${fieldIndex + 1}`] ? (
                    <p key={field} className="text-[11px] text-muted-foreground">{field}: {String(record.data[`campo${fieldIndex + 1}`])}</p>
                  ) : null)}
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {record.status ? <Badge variant="brand">{record.status}</Badge> : null}
                    {record.dueDate ? <span className="text-[10px] text-muted-foreground">Vence {formatDate(record.dueDate)}</span> : null}
                    {record.amount ? <span className="num text-[11px] font-bold text-ink">{formatCurrency(record.amount)}</span> : null}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(record.id)}>Editar</Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${record.title}`} onClick={() => void client.deleteSystemRecord(record.id).then(() => refresh())}><Trash2 className="size-3.5" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line p-8 text-center">
          <p className="text-[13px] font-bold text-ink">Nenhum registro em {meta.title}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Cadastre o primeiro registro desta área.</p>
          <Button size="sm" className="mt-3" onClick={openNew}><Plus className="size-3.5" /> Novo registro</Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar registro" : `Novo em ${meta.title}`}</DialogTitle><DialogDescription>Preencha os dados. Tudo fica isolado por empresa.</DialogDescription></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="reg-title">Título *</Label><Input id="reg-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            {meta.fields.map((field, index) => (
              <div key={field} className="space-y-1.5"><Label htmlFor={`reg-extra-${index}`}>{field}</Label>{index === 2 && field === "Observações" ? <Textarea id={`reg-extra-${index}`} value={form.extra[index]} onChange={(e) => setForm({ ...form, extra: form.extra.map((v, i) => i === index ? e.target.value : v) })} /> : <Input id={`reg-extra-${index}`} value={form.extra[index]} onChange={(e) => setForm({ ...form, extra: form.extra.map((v, i) => i === index ? e.target.value : v) })} />}</div>
            ))}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5"><Label htmlFor="reg-status" optional>Situação</Label><Input id="reg-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="Ativo / Pendente" /></div>
              <div className="space-y-1.5"><Label htmlFor="reg-date" optional>Vencimento</Label><Input id="reg-date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="reg-amount" optional>Valor</Label><Input id="reg-amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" /></div>
            </div>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={() => void save()} loading={saving}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
