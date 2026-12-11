"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { ProductThumb } from "@/components/app/product-thumb";
import { MovementBadge } from "@/components/app/status-badges";
import { EmptyState } from "@/components/app/empty-state";
import { BarcodeScanner } from "@/components/app/barcode-scanner";
import { MovementDialog } from "@/components/movements/movement-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppData } from "@/components/providers/app-provider";
import { MOVEMENT_LABEL, MOVEMENT_TYPES } from "@/lib/constants";
import { downloadCsv, downloadPdfReport, reportFilename } from "@/lib/export";
import { formatDateTime, formatNumber, normalizeText } from "@/lib/utils";
import type { Movement, MovementType } from "@/lib/types";
import { cn } from "@/lib/utils";

const TYPE_ICON = {
  entrada: ArrowDownToLine,
  saida: ArrowUpFromLine,
  ajuste: SlidersHorizontal,
  perda: TriangleAlert,
  devolucao: RotateCcw,
} as const;

function isMovementType(value?: string): value is MovementType {
  return Boolean(value) && MOVEMENT_TYPES.some((type) => type.value === value);
}

export function MovementsView({
  initialProductId,
  initialType,
  initialScanner,
  initialInvoiceId,
}: {
  initialProductId?: string;
  initialType?: string;
  initialScanner?: boolean;
  initialInvoiceId?: string;
}) {
  const data = useAppData();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"todos" | MovementType>("todos");
  const [period, setPeriod] = useState<"7" | "30" | "90" | "todos">("30");
  const [productFilter, setProductFilter] = useState(initialProductId ?? "todos");
  const [invoiceFilter, setInvoiceFilter] = useState(initialInvoiceId ?? "todas");
  const [limit, setLimit] = useState(30);
  const [dialogOpen, setDialogOpen] = useState(Boolean(initialProductId));
  const [dialogProductId, setDialogProductId] = useState<string | null>(initialProductId ?? null);
  const [dialogType, setDialogType] = useState<MovementType>(
    isMovementType(initialType) ? initialType : "entrada",
  );
  const [scannerOpen, setScannerOpen] = useState(Boolean(initialScanner));

  const openNewMovement = (type: MovementType = "entrada", productId: string | null = null) => {
    setDialogType(type);
    setDialogProductId(productId);
    setDialogOpen(true);
  };

  const filtered = useMemo(() => {
    const term = normalizeText(query);
    const since =
      period === "todos" ? 0 : Date.now() - Number(period) * 86_400_000;
    return data.movements.filter((movement) => {
      if (since && new Date(movement.createdAt).getTime() < since) return false;
      if (typeFilter !== "todos" && movement.type !== typeFilter) return false;
      if (productFilter !== "todos" && movement.productId !== productFilter) return false;
      if (invoiceFilter !== "todas" && movement.invoiceId !== invoiceFilter) return false;
      if (!term) return true;
      return (
        normalizeText(movement.productName).includes(term) ||
        normalizeText(movement.reason ?? "").includes(term) ||
        normalizeText(movement.userName).includes(term) ||
        (movement.invoiceNumber ?? "").includes(term)
      );
    });
  }, [data.movements, query, typeFilter, period, productFilter, invoiceFilter]);

  const visible = filtered.slice(0, limit);

  const totals = useMemo(() => {
    const base = { entrada: 0, saida: 0, ajuste: 0, perda: 0, devolucao: 0 };
    filtered.forEach((movement) => {
      base[movement.type] += Math.abs(movement.quantity);
    });
    return base;
  }, [filtered]);

  const productInFilter =
    productFilter !== "todos" ? data.products.find((product) => product.id === productFilter) : null;
  const invoiceInFilter =
    invoiceFilter !== "todas" ? data.invoices.find((invoice) => invoice.id === invoiceFilter) : null;

  const csvColumns = [
    { header: "Data", value: (movement: Movement) => formatDateTime(movement.createdAt) },
    { header: "Produto", value: (movement: Movement) => movement.productName },
    { header: "Tipo", value: (movement: Movement) => MOVEMENT_LABEL[movement.type] },
    { header: "Quantidade", value: (movement: Movement) => movement.quantity },
    { header: "Saldo anterior", value: (movement: Movement) => movement.previousStock },
    { header: "Saldo novo", value: (movement: Movement) => movement.newStock },
    { header: "Motivo", value: (movement: Movement) => movement.reason ?? "" },
    { header: "Responsável", value: (movement: Movement) => movement.userName },
    { header: "Depósito", value: (movement: Movement) => movement.warehouseName ?? "" },
    { header: "Nota fiscal", value: (movement: Movement) => movement.invoiceNumber ?? "" },
  ];

  const exportCsv = () => {
    if (!filtered.length) {
      toast.error("Nada para exportar com os filtros atuais.");
      return;
    }
    downloadCsv(reportFilename("movimentacoes"), csvColumns, filtered);
    toast.success("Planilha de movimentações exportada.");
  };

  const exportPdf = async () => {
    if (!filtered.length) {
      toast.error("Nada para exportar com os filtros atuais.");
      return;
    }
    await downloadPdfReport({
      title: "Relatório de movimentações",
      subtitle: productInFilter
        ? `Produto: ${productInFilter.name} · ${filtered.length} registros`
        : `${filtered.length} registros · ${period === "todos" ? "todo o período" : `últimos ${period} dias`}`,
      company: data.company.name,
      summary: [
        { label: "Entradas", value: formatNumber(totals.entrada) },
        { label: "Saídas", value: formatNumber(totals.saida) },
        { label: "Perdas", value: formatNumber(totals.perda) },
        { label: "Ajustes", value: formatNumber(totals.ajuste) },
      ],
      columns: [
        { header: "Data", width: 30 },
        { header: "Produto", width: 46 },
        { header: "Tipo", width: 20 },
        { header: "Qtd.", width: 16, align: "right" },
        { header: "Saldo", width: 18, align: "right" },
        { header: "Motivo", width: 48 },
      ],
      rows: filtered.map((movement) => [
        formatDateTime(movement.createdAt),
        movement.productName,
        MOVEMENT_LABEL[movement.type],
        `${movement.type === "ajuste" && movement.quantity > 0 ? "+" : ""}${formatNumber(movement.quantity)}`,
        formatNumber(movement.newStock),
        movement.reason ?? "—",
      ]),
      filename: `${reportFilename("movimentacoes")}.pdf`,
      note: "Relatório gerado a partir do histórico de movimentações da empresa.",
    });
  };

  const resetFilters = () => {
    setQuery("");
    setTypeFilter("todos");
    setPeriod("30");
    setProductFilter("todos");
    setInvoiceFilter("todas");
    setLimit(30);
  };

  const hasFilters =
    Boolean(query) ||
    typeFilter !== "todos" ||
    period !== "30" ||
    productFilter !== "todos" ||
    invoiceFilter !== "todas";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Histórico"
        title="Movimentações"
        description="Toda entrada, saída, ajuste, perda e devolução fica registrada com responsável, data, motivo e saldo."
        actions={
          <>
            <Button variant="outline" onClick={() => setScannerOpen(true)}>
              <ScanBarcode className="size-4" /> Escanear
            </Button>
            <Button onClick={() => openNewMovement("entrada")}>
              <Plus className="size-4" /> Nova movimentação
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Exportar movimentações">
                  <Download className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[230px]">
                <DropdownMenuLabel>Exportar seleção</DropdownMenuLabel>
                <DropdownMenuItem onClick={exportCsv}>
                  <FileSpreadsheet /> Planilha CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void exportPdf()}>
                  <FileText /> Relatório em PDF
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <div className="px-3 py-1.5 text-[10px] leading-relaxed text-muted-foreground">
                  Exporta os {filtered.length} registros filtrados.
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { type: "entrada" as const, label: "Entradas", value: totals.entrada },
          { type: "saida" as const, label: "Saídas", value: totals.saida },
          { type: "perda" as const, label: "Perdas", value: totals.perda },
          { type: "ajuste" as const, label: "Ajustes", value: totals.ajuste },
        ].map((item) => {
          const Icon = TYPE_ICON[item.type];
          return (
            <Card key={item.type} className="flex items-center gap-3 p-3.5">
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl",
                  item.type === "entrada" && "bg-[#effaf3] text-[#1c7a45]",
                  item.type === "saida" && "bg-brand-50 text-brand-700",
                  item.type === "perda" && "bg-[#fdf0ec] text-[#a63f27]",
                  item.type === "ajuste" && "bg-[#fdf7e8] text-[#9a620f]",
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                  {item.label}
                </p>
                <p className="num text-lg font-extrabold leading-tight text-ink">
                  {formatNumber(item.value)}
                  <span className="ml-1 text-[10px] font-medium text-muted-foreground">itens</span>
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(30);
              }}
              placeholder="Buscar por produto, motivo, responsável ou nota…"
              className="pl-10"
              aria-label="Buscar movimentações"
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
            <Select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as "todos" | MovementType)}
              aria-label="Filtrar por tipo"
              className="h-10 text-[12px] lg:w-[150px]"
            >
              <option value="todos">Todos os tipos</option>
              {MOVEMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </Select>
            <Select
              value={period}
              onChange={(event) => setPeriod(event.target.value as typeof period)}
              aria-label="Filtrar por período"
              className="h-10 text-[12px] lg:w-[140px]"
            >
              <option value="7">7 dias</option>
              <option value="30">30 dias</option>
              <option value="90">90 dias</option>
              <option value="todos">Todo período</option>
            </Select>
            <Select
              value={productFilter}
              onChange={(event) => setProductFilter(event.target.value)}
              aria-label="Filtrar por produto"
              className="col-span-2 h-10 text-[12px] sm:col-span-1 lg:w-[190px]"
            >
              <option value="todos">Todos os produtos</option>
              {data.products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {hasFilters ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Filtros ativos:
            </span>
            {productInFilter ? (
              <button
                onClick={() => setProductFilter("todos")}
                className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700"
              >
                {productInFilter.name} <X className="size-2.5" />
              </button>
            ) : null}
            {invoiceInFilter ? (
              <button
                onClick={() => setInvoiceFilter("todas")}
                className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700"
              >
                NF {invoiceInFilter.number} <X className="size-2.5" />
              </button>
            ) : null}
            {typeFilter !== "todos" ? (
              <button
                onClick={() => setTypeFilter("todos")}
                className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700"
              >
                {MOVEMENT_LABEL[typeFilter]} <X className="size-2.5" />
              </button>
            ) : null}
            {period !== "30" ? (
              <button
                onClick={() => setPeriod("30")}
                className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700"
              >
                {period === "todos" ? "Todo período" : `${period} dias`} <X className="size-2.5" />
              </button>
            ) : null}
            {query ? (
              <button
                onClick={() => setQuery("")}
                className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700"
              >
                “{query}” <X className="size-2.5" />
              </button>
            ) : null}
            <button
              onClick={resetFilters}
              className="ml-auto text-[10px] font-bold text-muted-foreground hover:text-ink"
            >
              Limpar tudo
            </button>
          </div>
        ) : null}
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={<ArrowLeftRight className="size-5" />}
            title={
              data.movements.length === 0
                ? "Nenhuma movimentação registrada"
                : "Nenhum registro com esses filtros"
            }
            description={
              data.movements.length === 0
                ? "Registre a primeira entrada, saída ou ajuste. O saldo de cada produto é atualizado na hora."
                : "Ajuste o período, o tipo ou limpe os filtros para ver o histórico completo."
            }
            action={
              data.movements.length === 0 ? (
                <Button onClick={() => openNewMovement("entrada")}>
                  <Plus className="size-4" /> Nova movimentação
                </Button>
              ) : (
                <Button variant="outline" onClick={resetFilters}>
                  Limpar filtros
                </Button>
              )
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
                    {["Produto", "Tipo", "Quantidade", "Saldo", "Motivo", "Responsável", "Quando"].map(
                      (header) => (
                        <th
                          key={header}
                          className={cn(
                            "px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground",
                            (header === "Quantidade" || header === "Saldo") && "text-right",
                          )}
                        >
                          {header}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((movement) => {
                    const product = data.products.find((item) => item.id === movement.productId);
                    const category = data.categories.find((item) => item.id === product?.categoryId);
                    const positive =
                      movement.type === "entrada" ||
                      movement.type === "devolucao" ||
                      (movement.type === "ajuste" && movement.newStock > movement.previousStock);
                    return (
                      <tr key={movement.id} className="border-b border-line/70 transition last:border-0 hover:bg-[#fafbf7]">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <ProductThumb
                              src={product?.imageUrl}
                              name={movement.productName}
                              categoryColor={category?.color}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/produtos/${movement.productId}`}
                                className="block max-w-[240px] truncate text-[12.5px] font-semibold text-ink hover:text-brand-700"
                              >
                                {movement.productName}
                              </Link>
                              <p className="font-mono text-[9px] uppercase tracking-wide text-muted-foreground">
                                {product?.sku ?? "produto excluído"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <MovementBadge type={movement.type} />
                        </td>
                        <td className="num px-4 py-2.5 text-right text-[12.5px] font-bold">
                          <span className={positive ? "text-[#1c7a45]" : "text-[#a63f27]"}>
                            {movement.type === "ajuste"
                              ? `${movement.newStock >= movement.previousStock ? "+" : "−"}${formatNumber(
                                  Math.abs(movement.newStock - movement.previousStock),
                                )}`
                              : `${movement.newStock > movement.previousStock ? "+" : "−"}${formatNumber(
                                  Math.abs(movement.quantity),
                                )}`}
                          </span>
                        </td>
                        <td className="num px-4 py-2.5 text-right text-[11px] text-muted-foreground">
                          {formatNumber(movement.previousStock)} →{" "}
                          <span className="font-semibold text-ink">{formatNumber(movement.newStock)}</span>
                        </td>
                        <td className="max-w-[260px] px-4 py-2.5">
                          <p className="truncate text-[11.5px] text-muted-foreground">
                            {movement.reason ?? "—"}
                          </p>
                          {movement.invoiceNumber ? (
                            <p className="font-mono text-[9px] text-brand-700">NF {movement.invoiceNumber}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{movement.userName}</td>
                        <td className="px-4 py-2.5 text-[10.5px] text-muted-foreground">
                          {formatDateTime(movement.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line md:hidden">
              {visible.map((movement) => {
                const product = data.products.find((item) => item.id === movement.productId);
                const category = data.categories.find((item) => item.id === product?.categoryId);
                const delta = movement.newStock - movement.previousStock;
                return (
                  <div key={movement.id} className="flex items-start gap-3 p-3">
                    <ProductThumb
                      src={product?.imageUrl}
                      name={movement.productName}
                      categoryColor={category?.color}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/produtos/${movement.productId}`}
                          className="min-w-0 truncate text-[12.5px] font-semibold text-ink"
                        >
                          {movement.productName}
                        </Link>
                        <span
                          className={cn(
                            "num shrink-0 text-[12.5px] font-bold",
                            delta > 0 ? "text-[#1c7a45]" : delta < 0 ? "text-[#a63f27]" : "text-muted-foreground",
                          )}
                        >
                          {delta > 0 ? "+" : delta < 0 ? "−" : ""}
                          {formatNumber(Math.abs(delta))}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <MovementBadge type={movement.type} />
                        <span className="num text-[9.5px] text-muted-foreground">
                          {formatNumber(movement.previousStock)} → {formatNumber(movement.newStock)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-muted-foreground">
                        {movement.reason ?? "Sem motivo informado"}
                      </p>
                      <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                        {formatDateTime(movement.createdAt)} · {movement.userName}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[11px] text-muted-foreground">
              Mostrando {visible.length} de {filtered.length} movimentações
            </p>
            {visible.length < filtered.length ? (
              <Button variant="outline" size="sm" onClick={() => setLimit((value) => value + 30)}>
                Mostrar mais 30
              </Button>
            ) : null}
          </div>
        </>
      )}

      <MovementDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialProductId={dialogProductId}
        initialType={dialogType}
      />

      <BarcodeScanner
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        title="Escanear para movimentar"
        onDetect={(code) => {
          const digits = code.replace(/\D+/g, "");
          const product = data.products.find(
            (item) =>
              (item.barcode && item.barcode.replace(/\D+/g, "") === digits) ||
              normalizeText(item.sku) === normalizeText(code),
          );
          if (product) {
            toast.success(`Produto encontrado: ${product.name}`);
            openNewMovement("saida", product.id);
          } else {
            toast.error("Nenhum produto com este código. Cadastre o produto ou busque pelo nome.");
          }
        }}
      />
    </div>
  );
}
