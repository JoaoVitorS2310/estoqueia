"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";
import type { Category, Product } from "@/lib/types";

export function CategoryDonut({
  products,
  categories,
  height = 210,
}: {
  products: Product[];
  categories: Category[];
  height?: number;
}) {
  const data = useMemo(() => {
    const totals = new Map<string, number>();
    for (const product of products) {
      const key = product.categoryId ?? "sem";
      totals.set(key, (totals.get(key) ?? 0) + product.stock * product.cost);
    }
    return Array.from(totals.entries())
      .map(([key, value]) => {
        const category = categories.find((item) => item.id === key);
        return {
          name: category?.name ?? "Sem categoria",
          value: Number(value.toFixed(2)),
          color: category?.color ?? "#9aa79f",
        };
      })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [products, categories]);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!data.length) {
    return (
      <div
        className="grid place-items-center rounded-xl border border-dashed border-line text-xs text-muted-foreground"
        style={{ height }}
      >
        Sem valor em estoque para exibir.
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-3 xl:flex-row">
      <div style={{ height }} className="relative w-full max-w-[170px] shrink-0 xl:w-[170px] xl:max-w-none">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="90%"
              strokeWidth={2}
              stroke="#fff"
              paddingAngle={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #e3e7df",
                fontSize: 11,
                boxShadow: "0 12px 40px -12px rgba(11,31,28,.22)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Valor
            </p>
            <p className="num text-sm font-extrabold text-ink">{formatCurrency(total, { notation: "compact" })}</p>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-2">
        {data.slice(0, 5).map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="truncate font-medium text-ink/80">{item.name}</span>
            </span>
            <span className="num shrink-0 font-semibold text-ink">{formatCurrency(item.value, { notation: "compact" })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
