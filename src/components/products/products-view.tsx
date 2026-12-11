"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  CalendarClock,
  ChevronRight,
  Download,
  Flame,
  Filter,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { ProductThumb } from "@/components/app/product-thumb";
import { StockBadge } from "@/components/app/status-badges";
import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatNumber, initials, normalizeText } from "@/lib/utils";
import { productMargin } from "@/lib/constants";
import { downloadCsv, reportFilename } from "@/lib/export";
import type { Product } from "@/lib/types";

export function ProductsView({
  initialQuery = "",
  initialFilter = "todos",
}: {
  initialQuery?: string;
  initialFilter?: string;
}) {
  const data = useAppData();
  const { client, refresh } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState(
    ["todos", "baixo", "esgotado", "ok"].includes(initialFilter) ? initialFilter : "todos",
  );
  const [categoryId, setCategoryId] = useState("todas");
  const [sort, setSort] = useState("name");
  const [limit, setLimit] = useState(20);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    setQuery(initialQuery);
    setStatusFilter(["todos", "baixo", "esgotado", "ok"].includes(initialFilter) ? initialFilter : "todos");
  }, [initialQuery, initialFilter]);

  const isAdmin = data.user.role === "admin";

  const expiring = useMemo(() => {
    const now = Date.now();
    return data.products
      .map((product) => ({
        product,
        days: product.expiryDate
          ? Math.ceil((new Date(`${product.expiryDate}T12:00:00`).getTime() - now) / 86_400_000)
          : null,
      }))
      .filter((item) => item.days !== null && item.days <= 30)
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999))
      .slice(0, 4);
  }, [data.products]);

  const runningOutAll = useMemo(() => {
    return data.products
      .filter((product) => product.stock <= product.minStock || product.stock === 0)
      .map((product) => {
        const sales = data.movements.filter((movement) => movement.productId === product.id && movement.type === "saida");
        const units = sales.reduce((sum, movement) => sum + Math.abs(Number(movement.quantity)), 0);
        const dates = sales.map((movement) => new Date(movement.createdAt).getTime());
        const days = dates.length > 1 ? Math.max(1, Math.ceil((Math.max(...dates) - Math.min(...dates)) / 86_400_000)) : units ? 1 : 0;
        const perDay = days ? units / days : 0;
        return { product, units, days, perDay };
      })
      .sort((a, b) => b.perDay - a.perDay);
  }, [data.products, data.movements]);
  const runningOut = runningOutAll.slice(0, 4);

  const downloadRunningOut = () => {
    downloadCsv(
      reportFilename("produtos-acabando"),
      [
        { header: "Nome", value: (row: (typeof runningOutAll)[number]) => row.product.name },
        { header: "SKU", value: (row: (typeof runningOutAll)[number]) => row.product.sku },
        { header: "Saldo", value: (row: (typeof runningOutAll)[number]) => row.product.stock },
        { header: "Minimo", value: (row: (typeof runningOutAll)[number]) => row.product.minStock },
        { header: "Unidade", value: (row: (typeof runningOutAll)[number]) => row.product.unit },
        { header: "Situacao", value: (row: (typeof runningOutAll)[number]) => (row.product.stock <= 0 ? "Esgotado" : "Acabando") },
        { header: "Unidades vendidas", value: (row: (typeof runningOutAll)[number]) => row.units },
        { header: "Dias ate vender", value: (row: (typeof runningOutAll)[number]) => row.days },
        { header: "Giro", value: (row: (typeof runningOutAll)[number]) => (row.perDay >= 1 ? "Vende rapido" : row.perDay > 0 ? "Giro bom" : "Parado") },
      ],
      runningOutAll,
    );
  };

  const filtered = useMemo(() => {
    const term = normalizeText(query);
    return data.products
      .filter((product) => {
        if (!term) return true;
        return (
          normalizeText(product.name).includes(term) ||
          normalizeText(product.sku).includes(term) ||
          (product.barcode ?? "").includes(term) ||
          normalizeText(product.description).includes(term)
        );
      })
      .filter((product) => {
        if (statusFilter === "baixo") return product.stock <= product.minStock;
        if (statusFilter === "esgotado") return product.stock <= 0;
        if (statusFilter === "ok") return product.stock > product.minStock;
        return true;
      })
      .filter((product) => (categoryId === "todas" ? true : product.categoryId === categoryId))
      .sort((a, b) => {
        if (sort === "stock") return a.stock - b.stock;
        if (sort === "value") return b.stock * b.cost - a.stock * a.cost;
        if (sort === "recent") return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        if (sort === "price") return b.price - a.price;
        return a.name.localeCompare(b.name, "pt-BR");
      });
  }, [data.products, query, statusFilter, categoryId, sort]);

  const visible = filtered.slice(0, limit);
  const totalItems = data.products.reduce((sum, product) => sum + product.stock, 0);
  const totalValue = data.products.reduce((sum, product) => sum + product.stock * product.cost, 0);
  const activeFilters = (statusFilter !== "todos" ? 1 : 0) + (categoryId !== "todas" ? 1 : 0);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await client.deleteProduct(deleting.id);
      await refresh();
      toast.success(`“${deleting.name}” foi excluído do catálogo. O histórico foi preservado.`);
      setDeleting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir o produto.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("todos");
    setCategoryId("todas");
    setSort("name");
  };

  const filterControls = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-[12px] font-semibold text-ink" htmlFor="filter-status">
          Situação do estoque
        </label>
        <Select id="filter-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="todos">Todos os produtos</option>
          <option value="baixo">Estoque baixo</option>
          <option value="esgotado">Esgotados</option>
          <option value="ok">Acima do mínimo</option>
        </Select>
      </div>
      <div className="space-y-1.5">
        <label className="text-[12px] font-semibold text-ink" htmlFor="filter-category">
          Categoria
        </label>
        <Select id="filter-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="todas">Todas as categorias</option>
          {data.categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1.5">
        <label className="text-[12px] font-semibold text-ink" htmlFor="filter-sort">
          Ordenar por
        </label>
        <Select id="filter-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="name">Nome (A–Z)</option>
          <option value="stock">Menor saldo</option>
          <option value="value">Maior valor em estoque</option>
          <option value="price">Maior preço</option>
          <option value="recent">Atualizados recentemente</option>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={resetFilters}>
          Limpar
        </Button>
        <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
          Aplicar
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Estoque"
        title="Produtos"
        description={`${data.products.length} produtos ativos · ${formatNumber(totalItems)} itens · ${formatCurrency(totalValue)} em custo`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/importar"><Upload className="size-4" /> Importar</Link>
            </Button>
            <Button asChild>
              <Link href="/produtos/novo"><Plus className="size-4" /> Novo produto</Link>
            </Button>
          </>
        }
      />

      {(expiring.length || runningOut.length) ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="size-4 text-[#c26a2e]" /> Perto do vencimento
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">Validade em até 30 dias ou já vencida.</p>
            </CardHeader>
            <CardContent className="pt-0">
              {expiring.length ? (
                <div className="divide-y divide-line">
                  {expiring.map(({ product, days }) => (
                    <Link key={product.id} href={`/produtos/${product.id}`} className="flex items-center gap-2.5 py-2.5 transition hover:text-brand-700">
                      <ProductThumb src={product.imageUrl} name={product.name} size="xs" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-semibold text-ink">{product.name}</span>
                        <span className="block text-[10px] text-muted-foreground">Validade: {formatDate(product.expiryDate ?? "")}</span>
                      </span>
                      <Badge variant={(days ?? 0) < 0 ? "danger" : (days ?? 0) <= 7 ? "warning" : "outline"} className="shrink-0">
                        {(days ?? 0) < 0 ? `Vencido há ${Math.abs(days ?? 0)}d` : days === 0 ? "Vence hoje" : `${days}d`}
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="py-3 text-[11.5px] text-muted-foreground">Nenhum produto perto da validade.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Flame className="size-4 text-brand-600" /> Acabando e giro de vendas
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">Quanto tempo levou para vender e se o produto tem saída.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/produtos?filtro=baixo">Ver acabando</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/produtos?filtro=esgotado">Ver esgotados</Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={downloadRunningOut} disabled={!runningOutAll.length}>
                  <Download className="size-3.5" /> Baixar CSV ({runningOutAll.length})
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {runningOut.length ? (
                <div className="divide-y divide-line">
                  {runningOut.map(({ product, units, days, perDay }) => (
                    <Link key={product.id} href={`/produtos/${product.id}`} className="flex flex-col gap-2 py-2.5 transition hover:text-brand-700 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <ProductThumb src={product.imageUrl} name={product.name} size="xs" />
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-semibold text-ink">{product.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {units > 0 ? `Vendeu ${formatNumber(units)} em ${days} ${days === 1 ? "dia" : "dias"}` : "Sem vendas registradas"} · saldo {formatNumber(product.stock)} {product.unit}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
                        <Badge variant={perDay >= 1 ? "success" : perDay > 0 ? "warning" : "outline"}>
                          {perDay >= 1 ? "Vende rápido" : perDay > 0 ? "Giro bom" : "Parado"}
                        </Badge>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="py-3 text-[11.5px] text-muted-foreground">Nenhum produto com estoque no mínimo.</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(20);
              }}
              placeholder="Buscar por nome, SKU ou código de barras…"
              className="pl-10"
              aria-label="Buscar produtos"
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
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filtrar por situação"
                className="h-10 w-[160px] text-[12px]"
              >
                <option value="todos">Todos</option>
                <option value="baixo">Estoque baixo</option>
                <option value="esgotado">Esgotados</option>
                <option value="ok">Acima do mínimo</option>
              </Select>
              <Select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                aria-label="Filtrar por categoria"
                className="h-10 w-[170px] text-[12px]"
              >
                <option value="todas">Categorias</option>
                {data.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="Ordenar produtos"
                className="h-10 w-[160px] text-[12px]"
              >
                <option value="name">Nome A–Z</option>
                <option value="stock">Menor saldo</option>
                <option value="value">Maior valor</option>
                <option value="price">Maior preço</option>
                <option value="recent">Recentes</option>
              </Select>
            </div>
            <Button
              variant="outline"
              className="h-10 flex-1 sm:hidden"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal className="size-4" />
              Filtros
              {activeFilters ? (
                <span className="grid size-4 place-items-center rounded-full bg-brand-600 text-[9px] font-bold text-white">
                  {activeFilters}
                </span>
              ) : null}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden sm:inline-flex"
              aria-label="Abrir filtros"
              onClick={() => setFiltersOpen(true)}
            >
              <Filter className="size-4" />
            </Button>
          </div>
        </div>
        {activeFilters > 0 || query ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Filtros ativos:
            </span>
            {query ? (
              <button onClick={() => setQuery("")} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                “{query}” <X className="size-2.5" />
              </button>
            ) : null}
            {statusFilter !== "todos" ? (
              <button onClick={() => setStatusFilter("todos")} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                {statusFilter === "baixo" ? "Estoque baixo" : statusFilter === "esgotado" ? "Esgotados" : "Acima do mínimo"}
                <X className="size-2.5" />
              </button>
            ) : null}
            {categoryId !== "todas" ? (
              <button onClick={() => setCategoryId("todas")} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                {data.categories.find((c) => c.id === categoryId)?.name}
                <X className="size-2.5" />
              </button>
            ) : null}
          </div>
        ) : null}
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={<Package className="size-5" />}
            title={data.products.length === 0 ? "Nenhum produto cadastrado" : "Nada encontrado com esses filtros"}
            description={
              data.products.length === 0
                ? "Cadastre o primeiro produto, importe a planilha do sistema antigo ou dê entrada por foto de nota."
                : "Ajuste a busca ou limpe os filtros para ver outros produtos."
            }
            action={
              data.products.length === 0 ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button asChild>
                    <Link href="/produtos/novo"><Plus className="size-4" /> Novo produto</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/importar"><Upload className="size-4" /> Importar</Link>
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={resetFilters}>Limpar filtros</Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-[#fafbf7]">
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">Produto</th>
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">Estoque</th>
                    <th className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">Custo</th>
                    <th className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">Preço</th>
                    <th className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">Margem</th>
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.07em] text-muted-foreground">Categoria</th>
                    <th className="relative w-12 px-2 py-2.5"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((product) => {
                    const category = data.categories.find((item) => item.id === product.categoryId);
                    const margin = productMargin(product);
                    return (
                      <tr key={product.id} className="border-b border-line/70 transition hover:bg-[#fafbf7] last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ProductThumb src={product.imageUrl} name={product.name} categoryColor={category?.color} size="sm" />
                            <div className="min-w-0">
                              <Link href={`/produtos/${product.id}`} className="block max-w-[290px] truncate text-[13px] font-semibold text-ink hover:text-brand-700">
                                {product.name}
                              </Link>
                              <p className="font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">
                                {product.sku}
                                {product.barcode ? ` · ${product.barcode}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="num text-[12px] font-bold text-ink">{formatNumber(product.stock)}</span>
                            <span className="text-[9px] text-muted-foreground">{product.unit}</span>
                            <StockBadge product={product} />
                          </div>
                          <p className="num mt-0.5 text-[9px] text-muted-foreground">mín. {formatNumber(product.minStock)}</p>
                        </td>
                        <td className="num px-4 py-3 text-right text-[12px] text-muted-foreground">{formatCurrency(product.cost)}</td>
                        <td className="num px-4 py-3 text-right text-[12px] font-semibold text-ink">{formatCurrency(product.price)}</td>
                        <td className="px-4 py-3 text-right">
                          <span className={`num text-[11px] font-semibold ${margin >= 30 ? "text-[#1c7a45]" : margin >= 15 ? "text-[#9a620f]" : "text-[#a63f27]"}`}>
                            {margin.toFixed(0)}%
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {category ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                              <span className="size-1.5 rounded-full" style={{ backgroundColor: category.color }} />
                              {category.name}
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-ink" aria-label={`Ações de ${product.name}`}>
                                <MoreVertical className="size-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => router.push(`/produtos/${product.id}`)}>
                                <Package /> Ver detalhe
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => router.push(`/produtos/${product.id}/editar`)}>
                                <Pencil /> Editar
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                destructive
                                disabled={!isAdmin}
                                onClick={() => setDeleting(product)}
                              >
                                <Trash2 /> {isAdmin ? "Excluir" : "Apenas admin exclui"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line md:hidden">
              {visible.map((product) => {
                const category = data.categories.find((item) => item.id === product.categoryId);
                return (
                  <div key={product.id} className="flex items-center gap-3 p-3">
                    <Link href={`/produtos/${product.id}`} className="shrink-0" aria-label={`Ver ${product.name} (${initials(product.name)})`}>
                      <ProductThumb src={product.imageUrl} name={product.name} categoryColor={category?.color} size="sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/produtos/${product.id}`} className="block truncate text-[12.5px] font-semibold text-ink">
                        {product.name}
                      </Link>
                      <p className="font-mono text-[9px] uppercase tracking-wide text-muted-foreground">{product.sku}</p>
                      <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
                        <StockBadge product={product} />
                        <span className="num text-[9.5px] text-muted-foreground">{formatNumber(product.stock)} {product.unit}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="num text-[12px] font-bold text-ink">{formatCurrency(product.price)}</p>
                      <p className="text-[9px] text-muted-foreground">custo {formatCurrency(product.cost)}</p>
                      <Link href={`/produtos/${product.id}`} className="mt-1 inline-flex items-center gap-0.5 text-[9.5px] font-semibold text-brand-700">
                        Abrir <ChevronRight className="size-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[11px] text-muted-foreground">
              Mostrando {Math.min(visible.length, filtered.length)} de {filtered.length} produtos
              {filtered.length !== data.products.length ? ` (filtrados de ${data.products.length})` : ""}
            </p>
            {visible.length < filtered.length ? (
              <Button variant="outline" size="sm" onClick={() => setLimit((value) => value + 20)}>
                Mostrar mais 20
              </Button>
            ) : null}
          </div>
        </>
      )}

      <Sheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filtrar produtos"
        description="Combine situação, categoria e ordenação"
        side="bottom"
      >
        {filterControls}
      </Sheet>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              O produto sai do catálogo, mas o histórico de movimentações e as notas fiscais
              continuam guardados. Essa ação não pode ser desfeita pela interface.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              tone="danger"
              disabled={deleteLoading}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleteLoading ? "Excluindo…" : "Excluir produto"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
