import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon,
  trend,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  trend?: { value: string; direction: "up" | "down" | "flat"; positive?: boolean };
  tone?: "default" | "brand" | "warning" | "danger" | "lime";
}) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {label}
        </p>
        {icon ? (
          <span
            className={cn(
              "grid size-9 place-items-center rounded-xl",
              tone === "default" && "bg-[#f1f4ed] text-ink/70",
              tone === "brand" && "bg-brand-50 text-brand-700",
              tone === "warning" && "bg-[#fdf7e8] text-[#9a620f]",
              tone === "danger" && "bg-[#fdf0ec] text-destructive",
              tone === "lime" && "bg-lime text-ink",
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-x-2 gap-y-1">
        <span className="num text-[1.65rem] font-extrabold leading-none tracking-[-0.045em] text-ink">
          {value}
        </span>
        {trend ? (
          <span
            className={cn(
              "mb-0.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
              trend.positive ? "bg-[#effaf3] text-[#1c7a45]" : "bg-[#fdf0ec] text-[#a63f27]",
            )}
          >
            {trend.direction === "up" ? (
              <ArrowUpRight className="size-3" />
            ) : trend.direction === "down" ? (
              <ArrowDownRight className="size-3" />
            ) : null}
            {trend.value}
          </span>
        ) : null}
      </div>
      {hint ? <div className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</div> : null}
    </Card>
  );
}
