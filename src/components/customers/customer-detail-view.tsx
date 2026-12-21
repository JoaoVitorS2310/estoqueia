"use client";

import Link from "next/link";
import { ArrowLeftRight, CalendarDays, Package, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils";

export function CustomerDetailView({ id }: { id: string }) {
  const data = useAppData();
  const customer = data.customers.find((item) => item.id === id);

  if (!customer) {
    return (
      <div className="space-y-4">
        <PageHeader backHref="/clientes" eyebrow="Clientes" title="Cliente não encontrado" description="Este cliente não existe mais nesta empresa." />
        <Card><CardContent className="p-6"><Button asChild><Link href="/clientes">Voltar para clientes</Link></Button></CardContent></Card>
      </div>
    );
  }

  const sales = data.movements
    .filter((movement) => movement.type === "saida" && movement.customerId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const total = sales.reduce((sum, movement) => sum + Math.abs(Number(movement.quantity)) * Number(movement.unitCost ?? 0), 0);
  const units = sales.reduce((sum, movement) => sum + Math.abs(Number(movement.quantity)), 0);
  const last = sales[0];

  const debts = (data.debts ?? []).filter(
    (d) => d.customerId === id || (!d.customerId && d.customerName && customer.name && d.customerName.toLowerCase() === customer.name.toLowerCase()),
  );
  const openDebts = debts.filter((d) => d.status === "open");
  const openDebtTotal = openDebts.reduce((sum, d) => sum + Number(d.amount || 0), 0);

  const byProduct = new Map<string, { name: string; units: number; value: number }>();
  for (const sale of sales) {
    const current = byProduct.get(sale.productId) ?? { name: sale.productName, units: 0, value: 0 };
    current.units += Math.abs(Number(sale.quantity));
    current.value += Math.abs(Number(sale.quantity)) * Number(sale.unitCost ?? 0);
    byProduct.set(sale.productId, current);
  }
  const top = Array.from(byProduct.values()).sort((a, b) => b.value - a.value).slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        backHref="/clientes"
        eyebrow="Histórico do cliente"
        title={customer.name}
        description={[customer.document, customer.phone, customer.email].filter(Boolean).join(" · ") || "Sem contato cadastrado"}
        actions={<Badge variant={sales.length ? "success" : "outline"}>{sales.length ? `${sales.length} ${sales.length === 1 ? "compra" : "compras"}` : "Sem compras"}</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Compras registradas</p><p className="num mt-1 text-2xl font-extrabold text-ink">{sales.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Total gasto</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatCurrency(total)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Itens comprados</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatNumber(units)}</p></CardContent></Card>
        <Card className={openDebtTotal > 0 ? "border-[#ecd9a8] bg-[#fffaf0]" : ""}><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Devendo (em aberto)</p><p className="num mt-1 text-2xl font-extrabold text-ink">{formatCurrency(openDebtTotal)}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{openDebts.length} {openDebts.length === 1 ? "lançamento" : "lançamentos"}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Última compra</p><p className="mt-1 text-[13px] font-bold text-ink">{last ? formatDateTime(last.createdAt) : "—"}</p></CardContent></Card>
      </div>

      {top.length ? (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Produtos mais comprados</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {top.map((product) => (
                <div key={product.name} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2"><ShoppingBag className="size-4 shrink-0 text-brand-600" /><span className="truncate text-[12px] font-semibold text-ink">{product.name}</span></div>
                  <div className="shrink-0 text-right"><p className="num text-[12px] font-bold text-ink">{formatCurrency(product.value)}</p><p className="text-[10px] text-muted-foreground">{formatNumber(product.units)} un</p></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-base">Fiado / Dívidas</CardTitle>
          <Button asChild variant="outline" size="sm"><Link href="/clientes/devedores">Abrir devedores</Link></Button>
        </CardHeader>
        <CardContent className="pt-0">
          {debts.length ? (
            <div className="divide-y divide-line">
              {debts.map((debt) => (
                <div key={debt.id} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-ink">{debt.description || "Sem descrição"}</p>
                    <p className="text-[10.5px] text-muted-foreground">
                      {debt.dueDate ? ("Vence/em: " + formatDate(debt.dueDate)) : ("Lançado em " + formatDate(debt.createdAt))}
                      {debt.paidAt ? (" • Pago em " + formatDate(debt.paidAt)) : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={"num text-[12px] font-bold " + (debt.status === "paid" ? "text-emerald-700" : "text-ink")}>{formatCurrency(debt.amount)}</span>
                    <Badge variant={debt.status === "paid" ? "success" : "warning"}>{debt.status === "paid" ? "Pago" : "Em aberto"}</Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line p-6 text-center">
              <p className="text-[12px] font-semibold text-ink">Nenhuma dívida registrada para este cliente.</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Use a tela de Devedores para lançar ou importar por PDF.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Histórico de compras</CardTitle></CardHeader>
        <CardContent className="pt-0">
          {sales.length ? (
            <div className="divide-y divide-line">
              {sales.map((sale) => (
                <div key={sale.id} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[12.5px] font-bold text-ink"><Package className="size-4 shrink-0 text-brand-600" /><span className="truncate">{sale.productName}</span></p>
                    <p className="flex items-center gap-1.5 pl-6 text-[10.5px] text-muted-foreground"><CalendarDays className="size-3" /> {formatDateTime(sale.createdAt)}{sale.reason ? ` · ${sale.reason}` : ""}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-[12px] font-bold text-ink">{formatNumber(Math.abs(sale.quantity))} un</p>
                    <p className="num text-[11px] text-muted-foreground">{formatCurrency(Math.abs(sale.quantity) * Number(sale.unitCost ?? 0))}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line p-8 text-center">
              <ArrowLeftRight className="mx-auto size-6 text-muted-foreground" />
              <p className="mt-2 text-[13px] font-bold text-ink">Nenhuma compra vinculada ainda</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">Registre uma saída de estoque e selecione este cliente para montar o histórico.</p>
              <Button asChild variant="outline" size="sm" className="mt-3"><Link href="/movimentacoes">Registrar saída</Link></Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
