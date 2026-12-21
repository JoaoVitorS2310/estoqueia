"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Package, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAppData } from "@/components/providers/app-provider";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import type { Movement } from "@/lib/types";

const REPORTS = [
  { key: "clientes", label: "Clientes" },
  { key: "produtos", label: "Produtos" },
  { key: "fornecedores", label: "Fornecedores" },
  { key: "gerenciais", label: "Gerenciais" },
  { key: "analises", label: "Análises" },
] as const;

const STATS = [
  { key: "vendas", label: "Vendas" },
  { key: "compras", label: "Compras" },
  { key: "comparativo", label: "Comparativo" },
  { key: "crescimento", label: "Crescimento" },
] as const;

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function monthKey(value: string) {
  return value.slice(0, 7);
}

function monthLabel(key: string) {
  const [year, month] = key.split("-");
  return `${MONTHS[Number(month) - 1]}/${year.slice(2)}`;
}

function groupByMonth(movements: Movement[]) {
  const map = new Map<string, { in: number; out: number; inValue: number; outValue: number }>();
  for (const movement of movements) {
    const key = monthKey(movement.createdAt);
    const row = map.get(key) ?? { in: 0, out: 0, inValue: 0, outValue: 0 };
    const value = movement.quantity * (movement.unitCost ?? 0);
    if (movement.type === "entrada" || movement.type === "devolucao") {
      row.in += movement.quantity;
      row.inValue += value;
    } else if (movement.type === "saida" || movement.type === "perda") {
      row.out += movement.quantity;
      row.outValue += value;
    }
    map.set(key, row);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, row]) => ({ key, label: monthLabel(key), ...row }));
}

function Summary({ items }: { items: Array<{ label: string; value: string; hint?: string }> }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">{item.label}</p>
            <p className="num mt-1 text-xl font-extrabold text-ink sm:text-2xl">{item.value}</p>
            {item.hint ? <p className="text-[10.5px] text-muted-foreground">{item.hint}</p> : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Bars({ rows }: { rows: ReturnType<typeof groupByMonth> }) {
  const max = Math.max(1, ...rows.flatMap((row) => [row.in, row.out]));
  if (!rows.length) return <p className="py-8 text-center text-[12px] text-muted-foreground">Sem movimentações no período.</p>;
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
      {rows.map((row) => (
        <div key={row.key}>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-bold text-ink">{row.label}</span>
            <span className="num text-muted-foreground">+{formatNumber(row.in)} / −{formatNumber(row.out)}</span>
          </div>
          <div className="flex gap-1.5">
            <div className="h-2.5 rounded-full bg-brand-500" style={{ width: `${(row.in / max) * 50}%` }} />
            <div className="h-2.5 rounded-full bg-[#c26a2e]" style={{ width: `${(row.out / max) * 50}%` }} />
          </div>
        </div>
      ))}
      <div className="flex gap-4 pt-1 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-brand-500" /> entradas</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-[#c26a2e]" /> saídas</span>
      </div>
    </div>
  );
}

function Ranking({ title, rows }: { title: string; rows: Array<{ label: string; value: string; note?: string }> }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <p className="border-b border-line px-4 py-3 text-[12px] font-extrabold text-ink">{title}</p>
      {rows.length ? (
        <div className="divide-y divide-line/70">
          {rows.slice(0, 8).map((row, index) => (
            <div key={`${row.label}-${index}`} className="flex items-center gap-3 px-4 py-2.5">
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-50 text-[10px] font-bold text-brand-700">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink">{row.label}</span>
              {row.note ? <span className="hidden text-[10.5px] text-muted-foreground sm:block">{row.note}</span> : null}
              <span className="num shrink-0 text-[11.5px] font-bold text-ink">{row.value}</span>
            </div>
          ))}
        </div>
      ) : <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">Sem dados para este relatório.</p>}
    </div>
  );
}

export function InsightsView({ mode, initialType }: { mode: "reports" | "stats"; initialType?: string }) {
  const data = useAppData();
  const tabs = mode === "reports" ? REPORTS : STATS;
  const base = mode === "reports" ? "/relatorios" : "/estatisticas";
  const type = tabs.some((tab) => tab.key === initialType) ? initialType! : tabs[0].key;
  const title = tabs.find((tab) => tab.key === type)?.label ?? tabs[0].label;

  const view = useMemo(() => {
    const sales = data.movements.filter((movement) => movement.type === "saida");
    const entries = data.movements.filter((movement) => movement.type === "entrada");
    const months = groupByMonth(data.movements);
    const stockValue = data.products.reduce((sum, product) => sum + product.price * product.stock, 0);
    const costValue = data.products.reduce((sum, product) => sum + product.cost * product.stock, 0);
    const lowStock = data.products.filter((product) => product.stock <= product.minStock);
    const openDebts = data.debts.filter((debt) => debt.status !== "paid");
    const byProduct = new Map<string, number>();
    sales.forEach((movement) => byProduct.set(movement.productId, (byProduct.get(movement.productId) ?? 0) + movement.quantity));
    const byCustomer = new Map<string, number>();
    sales.filter((movement) => movement.customerName).forEach((movement) => byCustomer.set(movement.customerName!, (byCustomer.get(movement.customerName!) ?? 0) + 1));
    const bySupplier = new Map<string, { count: number; value: number }>();
    data.invoices.forEach((invoice) => {
      const row = bySupplier.get(invoice.supplierName) ?? { count: 0, value: 0 };
      row.count += 1;
      row.value += invoice.total;
      bySupplier.set(invoice.supplierName, row);
    });
    const productRanking = [...byProduct.entries()]
      .map(([id, quantity]) => ({ label: data.products.find((product) => product.id === id)?.name ?? "Produto removido", value: `${formatNumber(quantity)} un`, note: "saídas" }))
      .sort((a, b) => Number(b.value.replace(/\D/g, "")) - Number(a.value.replace(/\D/g, "")));
    const customerRanking = [...byCustomer.entries()].map(([label, count]) => ({ label, value: `${count} compras`, note: "histórico" })).sort((a, b) => Number(b.value.replace(/\D/g, "")) - Number(a.value.replace(/\D/g, "")));
    const supplierRanking = [...bySupplier.entries()].map(([label, row]) => ({ label, value: formatCurrency(row.value), note: `${row.count} notas` })).sort((a, b) => b.value.localeCompare(a.value));
    return { sales, entries, months, stockValue, costValue, lowStock, openDebts, productRanking, customerRanking, supplierRanking };
  }, [data.movements, data.products, data.debts, data.invoices]);

  let content: React.ReactNode;
  if (mode === "reports" && type === "clientes") {
    content = (
      <>
        <Summary items={[
          { label: "Clientes", value: formatNumber(data.customers.length) },
          { label: "Com fiado em aberto", value: formatNumber(new Set(view.openDebts.map((debt) => debt.customerId)).size) },
          { label: "Total em dívida", value: formatCurrency(view.openDebts.reduce((sum, debt) => sum + debt.amount, 0)) },
          { label: "Compras registradas", value: formatNumber(view.customerRanking.reduce((sum, row) => sum + Number(row.value.replace(/\D/g, "")), 0)) },
        ]} />
        <Ranking title="Clientes que mais compraram" rows={view.customerRanking} />
      </>
    );
  } else if (mode === "reports" && type === "produtos") {
    content = (
      <>
        <Summary items={[
          { label: "Produtos ativos", value: formatNumber(data.products.length) },
          { label: "Valor em estoque", value: formatCurrency(view.stockValue), hint: "preço de venda" },
          { label: "Custo em estoque", value: formatCurrency(view.costValue) },
          { label: "Estoque baixo", value: formatNumber(view.lowStock.length), hint: "abaixo do mínimo" },
        ]} />
        <Ranking title="Produtos com mais saídas" rows={view.productRanking} />
      </>
    );
  } else if (mode === "reports" && type === "fornecedores") {
    content = (
      <>
        <Summary items={[
          { label: "Fornecedores", value: formatNumber(view.supplierRanking.length) },
          { label: "Notas de entrada", value: formatNumber(data.invoices.length) },
          { label: "Valor comprado", value: formatCurrency(data.invoices.reduce((sum, invoice) => sum + invoice.total, 0)) },
          { label: "Itens recebidos", value: formatNumber(data.invoiceItems.length) },
        ]} />
        <Ranking title="Fornecedores por valor comprado" rows={view.supplierRanking} />
      </>
    );
  } else if (mode === "reports" && type === "gerenciais") {
    content = (
      <>
        <Summary items={[
          { label: "Entradas", value: formatNumber(view.entries.reduce((sum, movement) => sum + movement.quantity, 0)), hint: "unidades" },
          { label: "Saídas", value: formatNumber(view.sales.reduce((sum, movement) => sum + movement.quantity, 0)), hint: "unidades" },
          { label: "Valor em estoque", value: formatCurrency(view.stockValue) },
          { label: "Movimentações", value: formatNumber(data.movements.length) },
        ]} />
        <Bars rows={view.months} />
      </>
    );
  } else if (mode === "reports" && type === "analises") {
    const margin = data.products.length ? data.products.reduce((sum, product) => sum + ((product.price - product.cost) / (product.price || 1)) * 100, 0) / data.products.length : 0;
    content = (
      <>
        <Summary items={[
          { label: "Margem média", value: `${margin.toFixed(1)}%` },
          { label: "Giro de saídas", value: formatNumber(view.sales.length), hint: "movimentações" },
          { label: "Categorias", value: formatNumber(new Set(data.products.map((product) => product.categoryId)).size) },
          { label: "Itens com validade", value: formatNumber(data.products.filter((product) => product.expiryDate).length) },
        ]} />
        <Ranking title="Produtos com mais saídas" rows={view.productRanking} />
      </>
    );
  } else if (mode === "stats" && type === "vendas") {
    content = (
      <>
        <Summary items={[
          { label: "Saídas no período", value: formatNumber(view.sales.length) },
          { label: "Unidades vendidas", value: formatNumber(view.sales.reduce((sum, movement) => sum + movement.quantity, 0)) },
          { label: "Clientes atendidos", value: formatNumber(new Set(view.sales.filter((movement) => movement.customerId).map((movement) => movement.customerId)).size) },
          { label: "Ticket médio", value: formatCurrency(view.sales.length ? view.sales.reduce((sum, movement) => sum + movement.quantity * (movement.unitCost ?? 0), 0) / view.sales.length : 0) },
        ]} />
        <Bars rows={view.months} />
      </>
    );
  } else if (mode === "stats" && type === "compras") {
    content = (
      <>
        <Summary items={[
          { label: "Entradas no período", value: formatNumber(view.entries.length) },
          { label: "Unidades recebidas", value: formatNumber(view.entries.reduce((sum, movement) => sum + movement.quantity, 0)) },
          { label: "Valor comprado", value: formatCurrency(view.entries.reduce((sum, movement) => sum + movement.quantity * (movement.unitCost ?? 0), 0)) },
          { label: "Notas registradas", value: formatNumber(data.invoices.length) },
        ]} />
        <Bars rows={view.months} />
      </>
    );
  } else if (mode === "stats" && type === "comparativo") {
    const totalIn = view.entries.reduce((sum, movement) => sum + movement.quantity, 0);
    const totalOut = view.sales.reduce((sum, movement) => sum + movement.quantity, 0);
    content = (
      <>
        <Summary items={[
          { label: "Entradas", value: formatNumber(totalIn), hint: "unidades" },
          { label: "Saídas", value: formatNumber(totalOut), hint: "unidades" },
          { label: "Saldo", value: `${totalIn - totalOut >= 0 ? "+" : ""}${formatNumber(totalIn - totalOut)}`, hint: "entradas − saídas" },
          { label: "Conversão", value: `${totalIn ? ((totalOut / totalIn) * 100).toFixed(1) : "0,0"}%`, hint: "saídas / entradas" },
        ]} />
        <Bars rows={view.months} />
      </>
    );
  } else {
    const months = view.months;
    const first = months[0];
    const last = months[months.length - 1];
    const growth = first && last && first.out ? ((last.out - first.out) / first.out) * 100 : 0;
    content = (
      <>
        <Summary items={[
          { label: "Período analisado", value: `${months.length} ${months.length === 1 ? "mês" : "meses"}` },
          { label: "Saídas no início", value: formatNumber(first?.out ?? 0) },
          { label: "Saídas no fim", value: formatNumber(last?.out ?? 0) },
          { label: "Variação", value: `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`, hint: "primeiro vs. último mês" },
        ]} />
        <Bars rows={months} />
      </>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={mode === "reports" ? "Relatórios" : "Estatísticas"}
        title={title}
        description={mode === "reports" ? "Indicadores calculados a partir das movimentações, clientes e notas da empresa." : "Evolução das entradas e saídas calculada a partir das movimentações reais."}
        backHref="/central"
      />
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`${base}?tipo=${tab.key}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition",
              tab.key === type ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-[#4d5b54] hover:border-brand-200",
            )}
            aria-current={tab.key === type ? "page" : undefined}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge variant="lime" className="gap-1"><TrendingUp className="size-3" /> calculado dos dados reais</Badge>
        <Badge variant="outline" className="gap-1"><Package className="size-3" /> isolado por empresa</Badge>
      </div>
      {content}
      <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><ArrowUpRight className="size-3.5 text-brand-600" /> entradas e devoluções</span>
        <span className="inline-flex items-center gap-1"><ArrowDownRight className="size-3.5 text-[#c26a2e]" /> saídas e perdas</span>
      </div>
    </div>
  );
}
