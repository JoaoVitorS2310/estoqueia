"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Barcode,
  CalendarDays,
  Layers,
  MoreVertical,
  Package,
  Pencil,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { ProductThumb } from "@/components/app/product-thumb";
import { MovementBadge, StockBadge } from "@/components/app/status-badges";
import { EmptyState } from "@/components/app/empty-state";
import { ProductHistoryChart } from "@/components/charts/product-history-chart";
import { StatCard } from "@/components/app/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp, useAppData } from "@/components/providers/app-provider";
import { formatCurrency, formatDate, formatDateTime, formatNumber, daysUntil } from "@/lib/utils";
import { productMargin } from "@/lib/constants";

export function ProductDetailView({ id }: { id: string }) {
  const data = useAppData();
  const { client, refresh } = useApp();
  const router = useRouter();
  const product = data.products.find((item) => item.id === id);
  const [preview, setPreview] = useState<string | null>(product?.imageUrl ?? null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!product) {
    return (
      <div className="space-y-5">
        <PageHeader backHref="/produtos" title="Produto não encontrado" />
        <Card className="p-4">
          <EmptyState
            icon={<Package className="size-5" />}
            title="Este produto saiu do catálogo"
            description="Ele pode ter sido excluído. O histórico de movimentações continua disponível."
            action={
              <Button asChild variant="outline">
                <Link href="/produtos">Voltar para produtos</Link>
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const category = data.categories.find((item) => item.id === product.categoryId);
  const movements = data.movements.filter((movement) => movement.productId === product.id);
  const margin = productMargin(product);
  const expiryDays = daysUntil(product.expiryDate);
  const isAdmin = data.user.role === "admin";
  const gallery = Array.from(new Set([product.imageUrl, ...product.gallery].filter(Boolean) as string[]));

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await client.deleteProduct(product.id);
      await refresh();
      toast.success("Produto excluído. O histórico foi preservado.");
      router.push("/produtos");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir.");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backHref="/produtos"
        eyebrow={category?.name ?? "Produto"}
        title={product.name}
        description={`SKU ${product.sku}${product.barcode ? ` · ${product.barcode}` : ""} · atualizado em ${formatDate(product.updatedAt)}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/movimentacoes?produto=${product.id}`}>
                <ArrowLeftRight className="size-4" /> Movimentar
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/produtos/${product.id}/editar`}>
                <Pencil className="size-4" /> Editar
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Mais ações do produto">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => router.push(`/movimentacoes?produto=${product.id}&tipo=ajuste`)}>
                  <Layers /> Ajustar saldo
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push(`/movimentacoes?produto=${product.id}&tipo=entrada`)}>
                  <ArrowLeftRight /> Dar entrada
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive disabled={!isAdmin} onClick={() => setConfirmDelete(true)}>
                  <Trash2 /> {isAdmin ? "Excluir produto" : "Apenas admin exclui"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card className="p-4">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-[#f7f8f4]">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt={product.name} className="size-full object-cover" />
            ) : (
              <ProductThumb src={null} name={product.name} categoryColor={category?.color} className="size-full rounded-none border-0" size="xl" />
            )}
            <span className="absolute left-3 top-3">
              <StockBadge product={product} />
            </span>
          </div>
          {gallery.length > 1 ? (
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {gallery.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setPreview(url)}
                  className={`aspect-square overflow-hidden rounded-lg border-2 transition ${
                    preview === url ? "border-brand-500" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                  aria-label="Ver foto"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-4 space-y-2.5 text-[12px]">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Tag className="size-3.5" /> Categoria</span>
              <span className="text-right font-semibold text-ink">{category?.name ?? "Sem categoria"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Barcode className="size-3.5" /> Código</span>
              <span className="font-mono text-[11px] text-ink">{product.barcode ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Layers className="size-3.5" /> Unidade</span>
              <span className="font-semibold text-ink">{product.unit}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="size-3.5" /> Validade</span>
              <span className={`font-semibold ${expiryDays !== null && expiryDays <= 30 ? "text-[#a63f27]" : "text-ink"}`}>
                {product.expiryDate ? formatDate(product.expiryDate) : "—"}
              </span>
            </div>
            {expiryDays !== null && expiryDays <= 30 ? (
              <div className="flex items-start gap-1.5 rounded-lg bg-[#fdf7e8] px-2.5 py-2 text-[10px] leading-relaxed text-[#8a5a12]">
                <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                {expiryDays < 0 ? "Produto vencido." : `Vence em ${expiryDays} dia${expiryDays === 1 ? "" : "s"}.`}
              </div>
            ) : null}
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Saldo atual"
              value={`${formatNumber(product.stock)} ${product.unit}`}
              hint={`Mínimo de ${formatNumber(product.minStock)} ${product.unit}`}
              tone="brand"
            />
            <StatCard
              label="Custo em estoque"
              value={formatCurrency(product.stock * product.cost)}
              hint={`Custo unitário ${formatCurrency(product.cost)}`}
            />
            <StatCard
              label="Margem"
              value={`${margin.toFixed(0)}%`}
              hint={`Preço ${formatCurrency(product.price)} · lucro ${formatCurrency(product.price - product.cost)}`}
              tone={margin >= 30 ? "lime" : "warning"}
            />
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Evolução do saldo</CardTitle>
              <p className="text-[11px] text-muted-foreground">
                Cada ponto é uma movimentação registrada · {movements.length} no total
              </p>
            </CardHeader>
            <CardContent className="pt-0">
              <ProductHistoryChart movements={[...movements].reverse()} height={230} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle>Descrição</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                {product.description || "Sem descrição cadastrada para este produto."}
              </p>
              <div className="mt-3 grid gap-2 border-t border-line pt-3 text-[10px] text-muted-foreground sm:grid-cols-2">
                <span>Criado em {formatDateTime(product.createdAt)}</span>
                <span>Atualizado em {formatDateTime(product.updatedAt)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>Histórico de movimentações</CardTitle>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Saldo anterior, saldo novo, motivo e responsável</p>
          </div>
          <Button asChild variant="ghost" size="sm" className="h-8">
            <Link href={`/movimentacoes?produto=${product.id}`}>Ver todas</Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          {movements.length === 0 ? (
            <EmptyState
              compact
              title="Sem movimentações"
              description="O saldo inicial, entradas, saídas e ajustes aparecem aqui."
              action={
                <Button asChild size="sm">
                  <Link href={`/movimentacoes?produto=${product.id}&tipo=entrada`}>Registrar entrada</Link>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-line/70">
              {movements.slice(0, 10).map((movement) => (
                <div key={movement.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <MovementBadge type={movement.type} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-ink">
                      {movement.reason ?? "Sem motivo informado"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatDateTime(movement.createdAt)} · {movement.userName}
                      {movement.warehouseName ? ` · ${movement.warehouseName}` : ""}
                      {movement.invoiceNumber ? ` · NF ${movement.invoiceNumber}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`num text-[12px] font-bold ${movement.newStock > movement.previousStock ? "text-[#1c7a45]" : movement.newStock < movement.previousStock ? "text-[#a63f27]" : "text-muted-foreground"}`}>
                      {movement.type === "ajuste"
                        ? `${movement.quantity >= 0 ? "+" : ""}${formatNumber(movement.quantity)}`
                        : `${movement.newStock > movement.previousStock ? "+" : "−"}${formatNumber(movement.quantity)}`}
                    </p>
                    <p className="num text-[9.5px] text-muted-foreground">
                      {formatNumber(movement.previousStock)} → {formatNumber(movement.newStock)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{product.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              O produto sai do catálogo, mas movimentações e notas fiscais continuam guardadas. Não
              há exclusão física pela interface.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              tone="danger"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleting ? "Excluindo…" : "Excluir produto"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
