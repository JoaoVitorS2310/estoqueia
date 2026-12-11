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
import { formatNumber, formatShortDate } from "@/lib/utils";
import type { Movement } from "@/lib/types";

type TooltipPayload = {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; dataKey?: string }>;
  label?: string;
};

function ChartTooltip({ active, payload, label }: TooltipPayload) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 shadow-pop">
      <p className="mb-1 text-[11px] font-bold text-ink">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: <span className="num font-semibold text-ink">{formatNumber(entry.value ?? 0)}</span>
        </p>
      ))}
    </div>
  );
}

export function StockFlowChart({
  movements,
  days = 30,
  height = 280,
}: {
  movements: Movement[];
  days?: number;
  height?: number;
}) {
  const data = useMemo(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const buckets = new Map<string, { date: Date; entradas: number; saidas: number }>();

    for (let index = days - 1; index >= 0; index -= 1) {
      const date = new Date(today);
      date.setDate(date.getDate() - index);
      date.setHours(12, 0, 0, 0);
      buckets.set(date.toISOString().slice(0, 10), { date, entradas: 0, saidas: 0 });
    }

    for (const movement of movements) {
      const key = movement.createdAt.slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      if (movement.type === "entrada" || movement.type === "devolucao") {
        bucket.entradas += Math.abs(movement.quantity);
      }
      if (movement.type === "saida" || movement.type === "perda") {
        bucket.saidas += Math.abs(movement.quantity);
      }
    }

    return Array.from(buckets.values()).map((bucket) => ({
      key: bucket.date.toISOString().slice(0, 10),
      label: formatShortDate(bucket.date),
      entradas: Number(bucket.entradas.toFixed(3)),
      saidas: Number(bucket.saidas.toFixed(3)),
    }));
  }, [movements, days]);

  const tickInterval = Math.max(1, Math.floor(days / 6));

  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Entradas e saídas nos últimos ${days} dias`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="flow-in" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e7c66" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#0e7c66" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="flow-out" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c26a2e" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#c26a2e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#e8ece3" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={tickInterval}
            tick={{ fill: "#7a857e", fontSize: 10 }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            tick={{ fill: "#7a857e", fontSize: 10 }}
            tickFormatter={(value) => formatNumber(Number(value))}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#cdd6c8", strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="entradas"
            name="Entradas"
            stroke="#0e7c66"
            strokeWidth={2}
            fill="url(#flow-in)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
          <Area
            type="monotone"
            dataKey="saidas"
            name="Saídas"
            stroke="#c26a2e"
            strokeWidth={2}
            fill="url(#flow-out)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChartLegend() {
  return (
    <div className="flex items-center gap-4 text-[11px] font-medium text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-brand-600" /> Entradas
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-[#c26a2e]" /> Saídas
      </span>
    </div>
  );
}
