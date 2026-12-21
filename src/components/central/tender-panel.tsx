"use client";

import { useMemo } from "react";
import Link from "next/link";
import { CalendarDays, ClipboardList, FileText, Gavel, Package, Wallet } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import type { SystemRecord } from "@/lib/types";

const LINKS: Array<{ label: string; kind: string; icon: React.ComponentType<{ className?: string }>; hint: string }> = [
  { label: "Cadastro de licitações", kind: "tender-registry", icon: Gavel, hint: "órgãos, modalidades e responsáveis" },
  { label: "Editais", kind: "edital", icon: FileText, hint: "prazos e links de publicação" },
  { label: "Empenhos", kind: "empenho", icon: Wallet, hint: "valores empenhados e saldo" },
  { label: "Pré-pedidos", kind: "prepedido", icon: ClipboardList, hint: "solicitações a converter" },
  { label: "Grupos de produtos", kind: "product-group", icon: Package, hint: "itens usados nas propostas" },
];

function Row({ record, href }: { record: SystemRecord; href: string }) {
  const overdue = !!record.dueDate && record.dueDate < new Date().toISOString().slice(0, 10);
  return (
    <Link href={href} className="flex flex-col gap-1 border-b border-line/70 px-4 py-3 last:border-0 hover:bg-brand-50/40 sm:flex-row sm:items-center sm:justify-between">
      <span className="min-w-0">
        <span className="block truncate text-[12px] font-bold text-ink">{record.title}</span>
        <span className="block truncate text-[10.5px] text-muted-foreground">{String(record.data.campo1 ?? "")}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {record.status ? <Badge variant={overdue ? "outline" : "brand"}>{record.status}</Badge> : null}
        {record.dueDate ? <span className="text-[10.5px] text-muted-foreground">{overdue ? "Venceu" : "Vence"} {formatDate(record.dueDate)}</span> : null}
        {record.amount ? <span className="num text-[11px] font-bold text-ink">{formatCurrency(record.amount)}</span> : null}
      </span>
    </Link>
  );
}

export function TenderPanel() {
  const data = useAppData();
  const records = data.systemRecords;
  const pick = (kind: string) => records.filter((record) => record.kind === kind);

  const view = useMemo(() => {
    const tenders = pick("tender");
    const registry = pick("tender-registry");
    const edital = pick("edital");
    const empenho = pick("empenho");
    const prepedido = pick("prepedido");
    const today = new Date().toISOString().slice(0, 10);
    const all = [...tenders, ...registry, ...edital, ...empenho, ...prepedido];
    const upcoming = all.filter((record) => record.dueDate && record.dueDate >= today).sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "")).slice(0, 5);
    const overdue = all.filter((record) => record.dueDate && record.dueDate < today && !/encerrad|liquidado|concluíd/i.test(record.status ?? ""));
    const total = all.reduce((sum, record) => sum + (record.amount ?? 0), 0);
    const saldo = empenho.reduce((sum, record) => sum + Number(record.data.saldo ?? record.amount ?? 0), 0);
    return { tenders, registry, edital, empenho, prepedido, upcoming, overdue, total, saldo };
  }, [records]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Licitações"
        title="Painel de controle"
        description="Todas as licitações, editais, empenhos e pré-pedidos com prazos e valores em um só lugar."
        backHref="/central"
      />

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Licitações", value: formatNumber(view.tenders.length + view.registry.length), hint: "cadastradas" },
          { label: "Em andamento", value: formatNumber([...view.registry, ...view.edital].filter((record) => !/encerrad|concluíd/i.test(record.status ?? "")).length), hint: "com prazo aberto" },
          { label: "Valor total", value: formatCurrency(view.total), hint: "soma dos registros" },
          { label: "Saldo de empenhos", value: formatCurrency(view.saldo), hint: "disponível" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">{item.label}</p>
              <p className="num mt-1 text-xl font-extrabold text-ink sm:text-2xl">{item.value}</p>
              <p className="text-[10.5px] text-muted-foreground">{item.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {view.overdue.length ? (
        <div className="rounded-xl border border-[#e8b7a8] bg-[#fdf3ef] p-4">
          <p className="text-[12px] font-extrabold text-[#8d3524]">{view.overdue.length} {view.overdue.length === 1 ? "prazo vencido" : "prazos vencidos"}</p>
          <p className="mt-1 text-[11.5px] text-[#8d3524]/80">Revise os registros abaixo antes de seguir com a proposta.</p>
          <div className="mt-2 space-y-1">
            {view.overdue.slice(0, 4).map((record) => (
              <p key={record.id} className="truncate text-[11px] font-semibold text-[#8d3524]">• {record.title}</p>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {LINKS.map((item) => {
          const count = pick(item.kind).length;
          return (
            <Link key={item.kind} href={`/central/registros?tipo=${item.kind}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-brand-200 hover:shadow-soft">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><item.icon className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-extrabold text-ink">{item.label}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{item.hint}</span>
              </span>
              <span className="num shrink-0 text-[12px] font-bold text-brand-700">{count}</span>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <p className="flex items-center gap-2 border-b border-line px-4 py-3 text-[12px] font-extrabold text-ink"><CalendarDays className="size-4 text-brand-600" /> Próximos prazos</p>
          {view.upcoming.length ? view.upcoming.map((record) => (
            <Row key={record.id} record={record} href={`/central/registros?tipo=${record.kind}`} />
          )) : <p className="px-4 py-8 text-center text-[11.5px] text-muted-foreground">Nenhum prazo futuro.</p>}
        </div>
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <p className="flex items-center gap-2 border-b border-line px-4 py-3 text-[12px] font-extrabold text-ink"><Wallet className="size-4 text-brand-600" /> Empenhos e saldo</p>
          {view.empenho.length ? view.empenho.map((record) => (
            <Row key={record.id} record={record} href="/central/registros?tipo=empenho" />
          )) : <p className="px-4 py-8 text-center text-[11.5px] text-muted-foreground">Nenhum empenho cadastrado.</p>}
        </div>
      </div>
    </div>
  );
}
