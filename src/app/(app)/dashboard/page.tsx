"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  Boxes,
  Camera,
  CircleDollarSign,
  FileUp,
  Package,
  PackageOpen,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { ProductThumb } from "@/components/app/product-thumb";
import { MovementBadge, StockBadge } from "@/components/app/status-badges";
import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StockFlowChart, ChartLegend } from "@/components/charts/stock-flow-chart";
import { TopProducts } from "@/components/charts/top-products";
import { CategoryDonut } from "@/components/charts/category-donut";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { cn, formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import { getStockStatus } from "@/lib/constants";

export default function DashboardPage() {
  const data = useAppData();
  const { mode } = useApp();
  const [period, setPeriod] = useState(30);

  const metrics = useMemo(() => {
    const totalItems = data.products.reduce((sum, product) => sum + product.stock, 0);
    const totalValue = data.products.reduce((sum, product) => sum + product.stock * product.cost, 0);
    const lowStock = data.products.filter((product) => product.stock <= product.minStock);
    const since = Date.now() - period * 86_400_000;
    const inPeriod = data.movements.filter((movement) => new Date(movement.createdAt).getTime() >= since);
    const entries = inPeriod
      .filter((movement) => movement.type === "entrada" || movement.type === "devolucao")
      .reduce((sum, movement) => sum + Math.abs(movement.quantity), 0);
    const exits = inPeriod
      .filter((movement) => movement.type === "saida" || movement.type === "perda")
      .reduce((sum, movement) => sum + Math.abs(movement.quantity), 0);
    const net = entries - exits;
    const previousBase = Math.max(totalItems - net, 1);
    const variation = net === 0 ? 0 : (net / previousBase) * 100;
    return {
      totalItems,
      totalValue,
      lowStock,
      entries,
      exits,
      inPeriod,
      variation,
    };
  }, [data.products, data.movements, period]);

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  })();
  const firstName = data.user.fullName.split(" ")[0];
  const lowStockSorted = [...metrics.lowStock]
    .sort((a, b) => a.stock / Math.max(a.minStock, 1) - b.stock / Math.max(b.minStock, 1))
    .slice(0, 5);
  const recent = data.movements.slice(0, 6);
  const expiring = data.products.filter((product) => {
    if (!product.expiryDate) return false;
    const days = Math.ceil(
      (new Date(`${product.expiryDate}T12:00:00`).getTime() - Date.now()) / 86_400_000,
    );
    return days >= 0 && days <= 30;
  });
  const hasData = data.products.length > 0;
  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Visão geral"
        title={`${greeting}, ${firstName}.`}
        description={`${dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)} · ${data.company.name} · ${data.products.length} produtos ativos`}
        actions={
          <>
            <Button asChild variant="outline" size="default">
              <Link href="/importar">
                <FileUp className="size-4" /> Importar
              </Link>
            </Button>
            <Button asChild size="default">
              <Link href="/notas/nova">
                <Camera className="size-4" /> Nova nota por foto
              </Link>
            </Button>
          </>
        }
      />

      {mode === "demo" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#d9e5cf] bg-[#f5faec] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-lime">
              <Boxes className="size-4" />
            </span>
            <p className="text-[12px] leading-relaxed text-[#4f5f48]">
              <strong className="font-bold text-ink">Você está na demonstração.</strong> A empresa
              “Casa Verde Suprimentos” e os dados são fictícios e ficam neste navegador.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 bg-white">
            <Link href="/importar">Testar importação <ArrowRight className="size-3.5" /></Link>
          </Button>
        </div>
      ) : null}

      {!hasData ? (
        <Card className="p-6 sm:p-10">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <PackageOpen className="size-6" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
              Seu estoque começa aqui
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Escolha o caminho mais rápido: importe a planilha do sistema antigo, cadastre um
              produto ou fotografe uma nota fiscal.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <Button asChild>
                <Link href="/importar"><FileUp className="size-4" /> Importar estoque</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/produtos/novo"><Package className="size-4" /> Novo produto</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/notas/nova"><Camera className="size-4" /> Nota por foto</Link>
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              Indicadores do período
            </p>
            <div
              className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#ecefe7] p-1"
              role="group"
              aria-label="Período do dashboard"
            >
              {[7, 30, 90].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setPeriod(days)}
                  aria-pressed={period === days}
                  className={cn(
                    "inline-flex h-6 items-center justify-center rounded-lg px-2.5 text-[11px] font-semibold transition",
                    period === days
                      ? "bg-white text-ink shadow-sm"
                      : "text-[#59665f] hover:text-ink",
                  )}
                >
                  {days} dias
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Itens em estoque"
              value={formatNumber(metrics.totalItems)}
              icon={<Boxes className="size-4" />}
              tone="brand"
              trend={{
                value: `${metrics.variation >= 0 ? "+" : ""}${metrics.variation.toFixed(1)}%`,
                direction: metrics.variation >= 0 ? "up" : "down",
                positive: metrics.variation >= 0,
              }}
              hint={`${metrics.entries > 0 ? `${formatNumber(metrics.entries)} entradas` : "Sem entradas"} · ${formatNumber(metrics.exits)} saídas no período`}
            />
            <StatCard
              label="Valor do estoque"
              value={formatCurrency(metrics.totalValue, { notation: "compact", maximumFractionDigits: 1 })}
              icon={<CircleDollarSign className="size-4" />}
              tone="default"
              hint="Calculado pelo custo de reposição"
            />
            <StatCard
              label="Estoque baixo"
              value={formatNumber(metrics.lowStock.length)}
              icon={<AlertTriangle className="size-4" />}
              tone="warning"
              hint={
                metrics.lowStock.length > 0
                  ? "Produtos no ou abaixo do mínimo"
                  : "Nenhum produto abaixo do mínimo"
              }
            />
            <StatCard
              label="Movimentações"
              value={formatNumber(metrics.inPeriod.length)}
              icon={<TrendingUp className="size-4" />}
              tone="lime"
              hint={`${formatNumber(metrics.entries)} itens entraram · ${formatNumber(metrics.exits)} saíram`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-start justify-between gap-4 pb-2">
                <div>
                  <CardTitle>Entradas e saídas</CardTitle>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Últimos {period} dias · quantidade de itens movimentados
                  </p>
                </div>
                <ChartLegend />
              </CardHeader>
              <CardContent className="pt-2">
                <StockFlowChart movements={data.movements} days={period} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-start justify-between pb-2">
                <div>
                  <CardTitle>Precisa repor</CardTitle>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {metrics.lowStock.length} produtos no limite ou esgotados
                  </p>
                </div>
                <Link
                  href="/produtos?filtro=baixo"
                  className="text-[11px] font-bold text-brand-700 hover:underline"
                >
                  Ver todos
                </Link>
              </CardHeader>
              <CardContent className="space-y-1 pt-1">
                {lowStockSorted.length === 0 ? (
                  <EmptyState
                    compact
                    title="Tudo abastecido"
                    description="Nenhum produto está abaixo do estoque mínimo."
                  />
                ) : (
                  lowStockSorted.map((product) => {
                    const category = data.categories.find((item) => item.id === product.categoryId);
                    return (
                      <Link
                        key={product.id}
                        href={`/produtos/${product.id}`}
                        className="-mx-2 flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#f8faf5]"
                      >
                        <ProductThumb
                          src={product.imageUrl}
                          name={product.name}
                          categoryColor={category?.color}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold text-ink">{product.name}</p>
                          <p className="num text-[10px] text-muted-foreground">
                            {formatNumber(product.stock)} {product.unit} em estoque · mín. {formatNumber(product.minStock)}
                          </p>
                        </div>
                        <StockBadge product={product} />
                      </Link>
                    );
                  })
                )}
                {expiring.length > 0 ? (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#fdf7e8] px-3 py-2 text-[10.5px] leading-relaxed text-[#8a5a12]">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    {expiring.length} produto{expiring.length > 1 ? "s" : ""} vence
                    {expiring.length === 1 ? "" : "m"} nos próximos 30 dias.
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle>Movimentações recentes</CardTitle>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Quem moveu, quando e por quê</p>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-8">
                  <Link href="/movimentacoes">Ver histórico <ArrowRight className="size-3.5" /></Link>
                </Button>
              </CardHeader>
              <CardContent className="pt-0">
                {recent.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<ArrowUpFromLine className="size-5" />}
                    title="Nenhuma movimentação ainda"
                    description="Registre uma entrada, saída ou ajuste para começar o histórico."
                    action={
                      <Button asChild size="sm">
                        <Link href="/movimentacoes">Nova movimentação</Link>
                      </Button>
                    }
                  />
                ) : (
                  <div className="divide-y divide-line/70">
                    {recent.map((movement) => {
                      const product = data.products.find((item) => item.id === movement.productId);
                      const category = data.categories.find((item) => item.id === product?.categoryId);
                      const positive =
                        movement.type === "entrada" ||
                        movement.type === "devolucao" ||
                        (movement.type === "ajuste" && movement.quantity > 0);
                      return (
                        <div key={movement.id} className="flex items-center gap-3 py-2.5">
                          <ProductThumb
                            src={product?.imageUrl}
                            name={movement.productName}
                            categoryColor={category?.color}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/produtos/${movement.productId}`}
                                className="truncate text-[12.5px] font-semibold text-ink hover:text-brand-700"
                              >
                                {movement.productName}
                              </Link>
                              <MovementBadge type={movement.type} className="hidden sm:inline-flex" />
                            </div>
                            <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                              {formatDateTime(movement.createdAt)} · {movement.userName}
                              {movement.reason ? ` · ${movement.reason}` : ""}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p
                              className={`num text-[12.5px] font-bold ${
                                positive ? "text-[#1c7a45]" : "text-[#a63f27]"
                              }`}
                            >
                              {movement.type === "ajuste"
                                ? `${movement.quantity >= 0 ? "+" : ""}${formatNumber(movement.quantity)}`
                                : `${positive ? "+" : "−"}${formatNumber(movement.quantity)}`}
                            </p>
                            <p className="num text-[9.5px] text-muted-foreground">
                              saldo {formatNumber(movement.newStock)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle>Top produtos</CardTitle>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Maior saída nos últimos {period} dias</p>
                </CardHeader>
                <CardContent className="pt-1">
                  <TopProducts
                    products={data.products}
                    categories={data.categories}
                    movements={data.movements}
                    days={period}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-1">
                  <CardTitle>Valor por categoria</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <CategoryDonut products={data.products} categories={data.categories} height={170} />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                href: "/importar",
                icon: FileUp,
                title: "Importar do sistema antigo",
                text: "CSV, Excel, JSON ou planilha compartilhada.",
              },
              {
                href: "/notas/nova",
                icon: Camera,
                title: "Entrada por foto de nota",
                text: "IA extrai os itens e você revisa antes.",
              },
              {
                href: "/movimentacoes?scanner=1",
                icon: ArrowDownToLine,
                title: "Saída rápida com scanner",
                text: "Código de barras direto pela câmera.",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <item.icon className="size-4" />
                </span>
                <div>
                  <p className="text-[12.5px] font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
