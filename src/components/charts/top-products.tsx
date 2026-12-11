"use client";

import { useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ProductThumb } from "@/components/app/product-thumb";
import { formatNumber } from "@/lib/utils";
import type { Category, Movement, Product } from "@/lib/types";

export function TopProducts({
  products,
  categories,
  movements,
  days = 30,
}: {
  products: Product[];
  categories: Category[];
  movements: Movement[];
  days?: number;
}) {
  const rows = useMemo(() => {
    const since = Date.now() - days * 86_400_000;
    const totals = new Map<string, number>();
    for (const movement of movements) {
      if (new Date(movement.createdAt).getTime() < since) continue;
      if (movement.type !== "saida" && movement.type !== "perda") continue;
      totals.set(movement.productId, (totals.get(movement.productId) ?? 0) + Math.abs(movement.quantity));
    }
    const max = Math.max(...Array.from(totals.values()), 1);
    const sorted = [...products]
      .map((product) => ({
        product,
        moved: totals.get(product.id) ?? 0,
      }))
      .filter((row) => row.moved > 0)
      .sort((a, b) => b.moved - a.moved)
      .slice(0, 5);

    if (sorted.length === 0) {
      return [...products]
        .sort((a, b) => b.stock * b.price - a.stock * a.price)
        .slice(0, 5)
        .map((product) => ({ product, moved: 0 }));
    }
    return sorted.map((row) => ({ ...row, moved: row.moved / max }));
  }, [products, movements, days]);

  return (
    <div className="space-y-3">
      {rows.map(({ product, moved }) => {
        const category = categories.find((c) => c.id === product.categoryId);
        return (
          <Link
            key={product.id}
            href={`/produtos/${product.id}`}
            className="group flex items-center gap-3 rounded-xl p-2 -mx-2 transition hover:bg-[#f8faf5]"
          >
            <ProductThumb
              src={product.imageUrl}
              name={product.name}
              categoryColor={category?.color}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink group-hover:text-brand-700">
                {product.name}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eef1ea]">
                  <span
                    className="block h-full rounded-full bg-brand-500/80"
                    style={{ width: `${Math.max(moved * 100, 6)}%` }}
                  />
                </span>
                <span className="num text-[10px] font-semibold text-muted-foreground">
                  {moved === 0 ? "sem saída" : formatNumber(product.stock)}
                </span>
              </div>
            </div>
            <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
          </Link>
        );
      })}
    </div>
  );
}
