"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronRight,
  Download,
  FileText,
  ReceiptText,
  Search,
  Store,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useAppData } from "@/components/providers/app-provider";
import { downloadCsv, downloadPdfReport, reportFilename } from "@/lib/export";
import { formatCurrency, formatDate, formatDateTime, formatNumber, normalizeText } from "@/lib/utils";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download as DownloadIcon, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  confirmed: "Confirmada",
  processing: "Processando",
  error: "Com erro",
};

const STATUS_VARIANT: Record<InvoiceStatus, "success" | "warning" | "danger"> = {
  confirmed: "success",
  processing: "warning",
  error: "danger",
};

export function InvoicesView() {
  const data = useAppData();
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState<"30" | "90" | "todos">("todos");

  const filtered = useMemo(() => {
    const term = normalizeText(query);
    const since = period === "todos" ? 0 : Date.now() - Number(period) * 86_400_000;
    return data.invoices.filter((invoice) => {
      if (since && new Date(invoice.createdAt).getTime() < since) return false;
      if (!term) return true;
      return (
        normalizeText(invoice.supplierName).includes(term) ||
        invoice.number.includes(term) ||
        (invoice.supplierCnpj ?? "").includes(term)
      );
    });
  }, [data.invoices, query, period]);

  const totals = useMemo(() => {
    const value = filtered.reduce((sum, invoice) => sum + invoice.total, 0);
    const items = filtered.reduce((sum, invoice) => sum + (invoice.itemsCount ?? 0), 0);
    return { value, items };
  }, [filtered]);

  const csvColumns = [
    { header: "Número", value: (invoice: Invoice) => invoice.number },
    { header: "Fornecedor", value: (invoice: Invoice) => invoice.supplierName },
    { header: "CNPJ", value: (invoice: Invoice) => invoice.supplierCnpj ?? "" },
    { header: "Emissão", value: (invoice: Invoice) => formatDate(invoice.issueDate) },
    { header: "Registrada em", value: (invoice: Invoice) => formatDateTime(invoice.createdAt) },
    { header: "Itens", value: (invoice: Invoice) => invoice.itemsCount ?? 0 },
    { header: "Total", value: (invoice: Invoice) => invoice.total.toFixed(2).replace(".", ",") },
    { header: "Situação", value: (invoice: Invoice) => STATUS_LABEL[invoice.status] },
  ];

  const exportCsv = () => {
    if (!filtered.length) {
      toast.error("Nenhuma nota para exportar com os filtros atuais.");
      return;
    }
    downloadCsv(reportFilename("notas-fiscais"), csvColumns, filtered);
    toast.success("Planilha de notas exportada.");
  };

  const exportPdf = async () => {
    if (!filtered.length) {
      toast.error("Nenhuma nota para exportar com os filtros atuais.");
      return;
    }
    await downloadPdfReport({
      title: "Notas fiscais de entrada",
      subtitle: `${filtered.length} notas · ${formatCurrency(totals.value)} em mercadorias`,
      company: data.company.name,
      summary: [
        { label: "Notas", value: formatNumber(filtered.length) },
        { label: "Valor total", value: formatCurrency(totals.value) },
        { label: "Itens", value: formatNumber(totals.items) },
      ],
      columns: [
        { header: "Nota", width: 18 },
        { header: "Fornecedor", width: 52 },
        { header: "Emissão", width: 22 },
        { header: "Itens", width: 14, align: "right" },
        { header: "Total", width: 24, align: "right" },
      ],
      rows: filtered.map((invoice) => [
        invoice.number,
        invoice.supplierName,
        formatDate(invoice.issueDate),
        formatNumber(invoice.itemsCount ?? 0),
        formatCurrency(invoice.total),
      ]),
      filename: `${reportFilename("notas-fiscais")}.pdf`,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Entradas"
        title="Notas fiscais"
        description="Histórico das entradas por nota, com fornecedor, itens e arquivo original guardado."
        actions={
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <DownloadIcon className="size-4" /> Exportar
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[220px]">
                <DropdownMenuLabel>Exportar notas</DropdownMenuLabel>
                <DropdownMenuItem onClick={exportCsv}>
                  <FileSpreadsheet /> Planilha CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void exportPdf()}>
                  <FileText /> Relatório em PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button asChild>
              <Link href="/notas/nova">
                <Camera className="size-4" /> Nova nota por foto
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Notas registradas", value: formatNumber(data.invoices.length), icon: ReceiptText, hint: "Entradas por nota fiscal" },
          { label: "Valor em notas", value: formatCurrency(data.invoices.reduce((sum, invoice) => sum + invoice.total, 0)), icon: Store, hint: "Soma dos itens confirmados" },
          { label: "Itens catalogados", value: formatNumber(data.invoiceItems.length), icon: CalendarDays, hint: "Linhas de nota no histórico" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <div className="flex items-start justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">{item.label}</p>
              <item.icon className="size-4 text-muted-foreground" />
            </div>
            <p className="num mt-1.5 text-xl font-extrabold text-ink">{item.value}</p>
            <p className="text-[10px] text-muted-foreground">{item.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por fornecedor, número ou CNPJ…"
              className="pl-10"
              aria-label="Buscar notas fiscais"
              inputMode="search"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                aria-label="Limpar busca"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <Select
            value={period}
            onChange={(event) => setPeriod(event.target.value as typeof period)}
            aria-label="Período das notas"
            className="h-10 text-[12px] sm:w-[180px]"
          >
            <option value="todos">Todo o período</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
          </Select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={<ReceiptText className="size-5" />}
            title={data.invoices.length === 0 ? "Nenhuma nota registrada" : "Nada encontrado"}
            description={
              data.invoices.length === 0
                ? "Fotografe a nota do fornecedor e deixe a IA ler os itens. Você revisa antes de confirmar a entrada."
                : "Ajuste a busca ou o período para ver outras notas."
            }
            action={
              <Button asChild>
                <Link href="/notas/nova">
                  <Camera className="size-4" /> Nova nota por foto
                </Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="hidden md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-[#fafbf7]">
                    {["Fornecedor", "Nota", "Emissão", "Itens", "Total", "Situação", ""].map((header) => (
                      <th
                        key={header}
                        className="relative px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground"
                      >
                        {header || <span className="sr-only">Ações</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((invoice) => (
                    <tr key={invoice.id} className="border-b border-line/70 transition last:border-0 hover:bg-[#fafbf7]">
                      <td className="px-4 py-3">
                        <Link href={`/notas/${invoice.id}`} className="block max-w-[280px] truncate text-[13px] font-semibold text-ink hover:text-brand-700">
                          {invoice.supplierName}
                        </Link>
                        <p className="font-mono text-[9.5px] text-muted-foreground">{invoice.supplierCnpj ?? "CNPJ não informado"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-[12px] font-semibold text-ink">{invoice.number}</span>
                        <p className="text-[9.5px] text-muted-foreground">registrada em {formatDateTime(invoice.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3 text-[11.5px] text-muted-foreground">{formatDate(invoice.issueDate)}</td>
                      <td className="num px-4 py-3 text-[12px] text-ink">{formatNumber(invoice.itemsCount ?? 0)}</td>
                      <td className="num px-4 py-3 text-[12.5px] font-bold text-ink">{formatCurrency(invoice.total)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANT[invoice.status]}>{STATUS_LABEL[invoice.status]}</Badge>
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          href={`/notas/${invoice.id}`}
                          className="grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-brand-50 hover:text-brand-700"
                          aria-label={`Abrir nota ${invoice.number}`}
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line md:hidden">
              {filtered.map((invoice) => (
                <Link key={invoice.id} href={`/notas/${invoice.id}`} className="flex items-start gap-3 p-3 transition active:bg-[#f7f8f4]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <ReceiptText className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{invoice.supplierName}</p>
                      <p className="num shrink-0 text-[12px] font-bold text-ink">{formatCurrency(invoice.total)}</p>
                    </div>
                    <p className="font-mono text-[9.5px] text-muted-foreground">
                      NF {invoice.number} · {formatDate(invoice.issueDate)}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant={STATUS_VARIANT[invoice.status]}>{STATUS_LABEL[invoice.status]}</Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {invoice.itemsCount ?? 0} {invoice.itemsCount === 1 ? "item" : "itens"}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="mt-3 size-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted-foreground">
              {filtered.length} de {data.invoices.length} notas · {formatCurrency(totals.value)} no filtro
            </p>
            <Button asChild variant="ghost" size="sm">
              <Link href="/movimentacoes">
                Ver movimentações geradas <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
