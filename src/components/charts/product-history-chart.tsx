"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDateTime, formatNumber, formatShortDate } from "@/lib/utils";
import type { Movement } from "@/lib/types";

export function ProductHistoryChart({
  movements,
  height = 220,
}: {
  movements: Movement[];
  height?: number;
}) {
  const data = useMemo(() => {
    const sorted = [...movements].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const points = sorted.map((movement) => ({
      label: formatShortDate(movement.createdAt),
      full: formatDateTime(movement.createdAt),
      saldo: Number(movement.newStock.toFixed(3)),
    }));
    if (sorted.length) {
      points.unshift({
        label: "Início",
        full: formatDateTime(sorted[0].createdAt),
        saldo: Number(sorted[0].previousStock.toFixed(3)),
      });
    }
    return points;
  }, [movements]);

  if (!data.length) {
    return (
      <div
        className="grid place-items-center rounded-xl border border-dashed border-line bg-[#fbfcf8] text-xs text-muted-foreground"
        style={{ height }}
      >
        Nenhuma movimentação registrada ainda.
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Evolução do saldo do produto">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="product-history" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e7c66" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#0e7c66" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#e8ece3" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#7a857e", fontSize: 10 }}
            dy={6}
            interval="preserveStartEnd"
            minTickGap={28}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            tick={{ fill: "#7a857e", fontSize: 10 }}
            tickFormatter={(value) => formatNumber(Number(value))}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as { full: string; saldo: number };
              return (
                <div className="rounded-xl border border-line bg-white px-3 py-2 shadow-pop">
                  <p className="text-[11px] font-bold text-ink">{point.full}</p>
                  <p className="num text-[11px] text-muted-foreground">
                    Saldo: <span className="font-semibold text-ink">{formatNumber(point.saldo, 3)}</span>
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="stepAfter"
            dataKey="saldo"
            name="Saldo"
            stroke="#0e7c66"
            strokeWidth={2}
            fill="url(#product-history)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
