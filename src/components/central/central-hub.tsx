"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  Brain,
  Calculator,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  FileText,
  Gavel,
  Info,
  LayoutGrid,
  ReceiptText,
  Search,
  Settings,
  Tag,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { AiAssistant } from "@/components/central/ai-assistant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet } from "@/components/ui/sheet";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { HUB_MODULES, type HubModule } from "@/lib/hub";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { SystemRecord } from "@/lib/types";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  users: Users, receipt: ReceiptText, gavel: Gavel, chart: ChartNoAxesCombined,
  wallet: Wallet, settings: Settings, bars: ChartNoAxesCombined, file: FileText,
  brain: Brain, info: Info, tag: Tag, search: Search, calculator: Calculator,
  bell: Bell, calendar: CalendarDays, arrow: ArrowLeftRight,
};

const TONES: Record<HubModule["tone"], string> = {
  blue: "bg-[#1376a8] hover:bg-[#0f6390]",
  red: "bg-[#cf3a2c] hover:bg-[#b52f23]",
  purple: "bg-[#5d3fa8] hover:bg-[#4d338c]",
  green: "bg-[#0e7c66] hover:bg-[#0b6a57]",
};

type Tool = "discounts" | "prices" | "calculator" | "reminders" | "calendar" | "assistant" | null;

/** Avaliador restrito: apenas números, operadores + - * / e parênteses. */
function evaluateExpression(input: string): number {
  let pos = 0;

  function skipSpaces() {
    while (input[pos] === " ") pos += 1;
  }

  function primary(): number {
    skipSpaces();
    const char = input[pos];
    if (char === "+" || char === "-") {
      pos += 1;
      const value = primary();
      return char === "-" ? -value : value;
    }
    if (char === "(") {
      pos += 1;
      const value = sum();
      skipSpaces();
      if (input[pos] !== ")") throw new Error("parêntese não fechado");
      pos += 1;
      return value;
    }
    const start = pos;
    while (/[0-9.]/.test(input[pos] ?? "")) pos += 1;
    if (start === pos) throw new Error("número esperado");
    const value = Number(input.slice(start, pos));
    if (!Number.isFinite(value)) throw new Error("número inválido");
    return value;
  }

  function product(): number {
    let value = primary();
    for (;;) {
      skipSpaces();
      const operator = input[pos];
      if (operator !== "*" && operator !== "/") return value;
      pos += 1;
      const right = primary();
      value = operator === "*" ? value * right : value / right;
    }
  }

  function sum(): number {
    let value = product();
    for (;;) {
      skipSpaces();
      const operator = input[pos];
      if (operator !== "+" && operator !== "-") return value;
      pos += 1;
      const right = product();
      value = operator === "+" ? value + right : value - right;
    }
  }

  const result = sum();
  skipSpaces();
  if (pos !== input.length) throw new Error("expressão inválida");
  if (!Number.isFinite(result)) throw new Error("resultado inválido");
  return result;
}

export function CentralHub() {
  const data = useAppData();
  const { client, refresh } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState<HubModule | null>(null);
  const [tool, setTool] = useState<Tool>(null);

  const counters: Record<string, string[]> = useMemo(() => {
    const reminders = data.systemRecords.filter((record) => record.kind === "reminder").length;
    const dated = data.systemRecords.filter((record) => record.dueDate).length;
    return {
      cadastro: [`${formatNumber(data.products.length)} produtos`, `${formatNumber(data.customers.length)} clientes`],
      faturamento: [`${formatNumber(data.invoices.length)} notas`],
      financas: [`${formatNumber(data.debts.length)} fiados`],
      relatorios: [`${formatNumber(data.movements.length)} movimentos`],
      fisco: [`${formatNumber(data.movements.length)} movimentações`],
      lembretes: [`${formatNumber(reminders)} registros`],
      calendario: [`${formatNumber(dated)} datas`],
    };
  }, [data.products.length, data.customers.length, data.invoices.length, data.debts.length, data.movements.length, data.systemRecords]);

  const openModule = (module: HubModule) => {
    const name = module.items[0]?.tool;
    if (name) {
      setOpen(null);
      setTool(name as Tool);
    } else {
      setTool(null);
      setOpen(module);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Central operacional"
        title="Central"
        description="Todos os módulos em um só lugar. Escolha onde quer clicar."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-brand-800 shadow-xs">
            <LayoutGrid className="size-3.5" />
            {HUB_MODULES.length} módulos e ferramentas
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {HUB_MODULES.map((module) => {
          const Icon = ICONS[module.icon] ?? Info;
          const labels = counters[module.key] ?? [];
          return (
            <button
              key={module.key}
              type="button"
              onClick={() => openModule(module)}
              className={`group relative flex min-h-[150px] min-w-0 flex-col justify-between overflow-hidden rounded-3xl p-4 text-left text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 active:scale-[0.98] sm:min-h-[180px] sm:p-5 ${TONES[module.tone]}`}
            >
              <span
                className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-white/10 transition duration-200 group-hover:scale-125"
                aria-hidden="true"
              />
              <span className="relative grid size-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 sm:size-12">
                <Icon className="size-6 sm:size-7" />
              </span>
              <span className="relative block min-w-0">
                <span className="block text-[15px] font-extrabold leading-tight tracking-tight sm:text-[17px]">
                  {module.title}
                </span>
                <span className="mt-1 block text-[11px] font-medium leading-snug text-white/95 sm:text-[12px]">
                  {module.subtitle}
                </span>
                {labels.length ? (
                  <span className="mt-2 flex flex-wrap gap-1">
                    {labels.map((label) => (
                      <span
                        key={label}
                        className="max-w-full truncate rounded-full bg-ink/15 px-2 py-0.5 text-[10px] font-bold text-white/95 ring-1 ring-white/15"
                      >
                        {label}
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <Sheet open={!!open} onOpenChange={(value) => { if (!value) { setOpen(null); setTool(null); } }} side="right" title={open?.title ?? ""} description={open?.subtitle}>
        <div className="space-y-2 p-3 sm:p-4">
          {open?.items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.href) { setOpen(null); router.push(item.href); }
                else if (item.kind) { setOpen(null); router.push(`/central/registros?tipo=${item.kind}`); }
                else if (item.tool) { setOpen(null); setTool(item.tool as Tool); }
              }}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3.5 text-left transition hover:border-brand-200 hover:bg-brand-50/40"
            >
              <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">{item.label}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      </Sheet>

      {tool === "discounts" ? <DiscountTool onClose={() => setTool(null)} /> : null}
      {tool === "prices" ? <PriceTool onClose={() => setTool(null)} /> : null}
      {tool === "calculator" ? <CalculatorTool onClose={() => setTool(null)} /> : null}
      {tool === "reminders" ? <ReminderTool onClose={() => setTool(null)} records={data.systemRecords.filter((r) => r.kind === "reminder")} client={client} refresh={refresh} /> : null}
      {tool === "calendar" ? <CalendarTool onClose={() => setTool(null)} records={data.systemRecords.filter((r) => r.kind === "reminder" || r.kind === "payable" || r.kind === "receivable")} /> : null}
      {tool === "assistant" ? <AiAssistant onClose={() => setTool(null)} /> : null}
    </div>
  );
}

function ToolShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/45 p-3 backdrop-blur-[3px]" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-pop" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-extrabold text-ink">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>Fechar</Button>
        </div>
        <div className="max-h-[75dvh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function DiscountTool({ onClose }: { onClose: () => void }) {
  const [price, setPrice] = useState("34.43");
  const [discounts, setDiscounts] = useState(["0", "0", "0", "0", "0", "0"]);
  const [cascade, setCascade] = useState(true);
  const value = Number(price) || 0;
  let net = value;
  discounts.forEach((entry) => {
    const percent = Number(entry) || 0;
    net = cascade ? net * (1 - percent / 100) : net - value * (percent / 100);
  });
  return (
    <ToolShell title="Calcular / Simular desconto" onClose={onClose}>
      <div className="space-y-3">
        <div className="space-y-1.5"><Label htmlFor="sale-price">Preço de venda</Label><Input id="sale-price" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" /></div>
        <label className="flex items-center gap-2 text-[12px] text-muted-foreground"><input type="checkbox" checked={cascade} onChange={(e) => setCascade(e.target.checked)} /> Desconto em cascata (sobre o valor já reduzido)</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {discounts.map((entry, index) => (
            <div key={index} className="space-y-1">
              <Label>Desconto {index + 1}</Label>
              <Input value={entry} onChange={(e) => setDiscounts(discounts.map((item, i) => i === index ? e.target.value : item))} inputMode="decimal" />
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-brand-50 p-4 text-center">
          <p className="text-[11px] font-bold uppercase text-brand-700">Preço líquido</p>
          <p className="num mt-1 text-3xl font-extrabold text-brand-800">{formatCurrency(net)}</p>
        </div>
      </div>
    </ToolShell>
  );
}

function PriceTool({ onClose }: { onClose: () => void }) {
  const data = useAppData();
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return data.products.filter((p) => !term || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term)).slice(0, 30);
  }, [data.products, query]);
  return (
    <ToolShell title="Consulta de preços" onClose={onClose}>
      <div className="space-y-3">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Código, nome ou SKU" aria-label="Buscar preço" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-[11.5px]">
            <thead><tr className="border-b border-line text-left text-[10px] uppercase text-muted-foreground"><th className="py-2">Código</th><th>Produto</th><th>Estoque</th><th>Preço</th></tr></thead>
            <tbody>{results.map((p) => (
              <tr key={p.id} className="border-b border-line/60">
                <td className="py-2 font-mono">{p.sku}</td><td className="font-semibold text-ink">{p.name}</td>
                <td>{formatNumber(p.stock)} {p.unit}</td><td className="font-bold text-brand-700">{formatCurrency(p.price)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </ToolShell>
  );
}

function CalculatorTool({ onClose }: { onClose: () => void }) {
  const [display, setDisplay] = useState("0");
  const press = (key: string) => setDisplay((current) => {
    if (key === "C") return "0";
    if (key === "=") {
      try {
        return String(Math.round(evaluateExpression(current) * 100) / 100);
      } catch {
        return "Erro";
      }
    }
    if (key === ",") return current.includes(".") ? current : `${current}.`;
    return current === "0" || current === "Erro" ? key : `${current}${key}`;
  });
  return (
    <ToolShell title="Calculadora" onClose={onClose}>
      <div className="mx-auto max-w-xs space-y-2">
        <div className="num truncate rounded-xl bg-sand p-4 text-right text-2xl font-extrabold text-ink">{display}</div>
        <div className="grid grid-cols-4 gap-2">
          {["7","8","9","/","4","5","6","*","1","2","3","-","C","0",",","+","(",")","=","."].map((key) => (
            <Button key={key} variant={key === "=" ? "default" : "outline"} onClick={() => press(key)}>{key}</Button>
          ))}
        </div>
      </div>
    </ToolShell>
  );
}

function ReminderTool({ onClose, records, client, refresh }: { onClose: () => void; records: SystemRecord[]; client: ReturnType<typeof useApp>["client"]; refresh: () => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const add = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await client.saveSystemRecord({ kind: "reminder", title, dueDate: date || null, status: "open" });
      await refresh();
      setTitle(""); setDate("");
    } finally { setSaving(false); }
  };
  return (
    <ToolShell title="Lembretes" onClose={onClose}>
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_150px_auto]">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Novo lembrete" aria-label="Texto do lembrete" />
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Data do lembrete" />
          <Button onClick={() => void add()} loading={saving}>Adicionar</Button>
        </div>
        {records.length ? (
          <div className="divide-y divide-line">
            {records.map((record) => (
              <div key={record.id} className="flex items-center justify-between gap-2 py-2.5">
                <div><p className="text-[12.5px] font-semibold text-ink">{record.title}</p><p className="text-[10px] text-muted-foreground">{record.dueDate ? new Date(`${record.dueDate}T12:00:00`).toLocaleDateString("pt-BR") : "Sem data"}</p></div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={record.status === "done"}
                  onClick={() => void client.saveSystemRecord({
                    id: record.id,
                    kind: record.kind,
                    title: record.title,
                    data: record.data,
                    status: "done",
                    dueDate: record.dueDate,
                    amount: record.amount,
                  }).then(() => refresh())}
                >
                  {record.status === "done" ? "Concluído" : "Concluir"}
                </Button>
              </div>
            ))}
          </div>
        ) : <p className="py-6 text-center text-[12px] text-muted-foreground">Nenhum lembrete. Adicione um acima.</p>}
      </div>
    </ToolShell>
  );
}

function CalendarTool({ onClose, records }: { onClose: () => void; records: SystemRecord[] }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const events = (day: number) => records.filter((r) => r.dueDate && Number(r.dueDate.slice(8, 10)) === day && Number(r.dueDate.slice(5, 7)) === month + 1 && Number(r.dueDate.slice(0, 4)) === year);
  return (
    <ToolShell title="Calendário" onClose={onClose}>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date(year, month - 1, 1))}>Anterior</Button>
          <p className="text-sm font-bold text-ink">{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(cursor)}</p>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date(year, month + 1, 1))}>Próximo</Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-muted-foreground">{["D","S","T","Q","Q","S","S"].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, index) => (
            <div key={index} className={`min-h-14 rounded-lg border p-1 ${day ? "border-line bg-white" : "border-transparent"}`}>
              {day ? <><p className="text-[10px] font-bold text-ink">{day}</p>{events(day).slice(0, 2).map((event) => <p key={event.id} className="mt-0.5 truncate rounded bg-brand-50 px-1 text-[8px] text-brand-700">{event.title}</p>)}</> : null}
            </div>
          ))}
        </div>
        <Link href="/central/registros?tipo=reminder" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700">Gerenciar lembretes <ChevronRight className="size-3" /></Link>
      </div>
    </ToolShell>
  );
}
