import {
  ArrowDownToLine,
  ArrowUpFromLine,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  MOVEMENT_LABEL,
  STOCK_STATUS_LABEL,
  STOCK_STATUS_VARIANT,
  getStockStatus,
} from "@/lib/constants";
import type { MovementType, Product, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StockBadge({
  product,
  showQuantity = false,
  className,
}: {
  product: Pick<Product, "stock" | "minStock" | "unit">;
  showQuantity?: boolean;
  className?: string;
}) {
  const status = getStockStatus(product);
  return (
    <Badge variant={STOCK_STATUS_VARIANT[status]} className={cn("gap-1.5", className)}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "ok" && "bg-[#2c9a5b]",
          status === "baixo" && "bg-[#c68a1e]",
          status === "esgotado" && "bg-[#c14e33]",
        )}
      />
      {showQuantity ? (
        <span className="num">
          {new Intl.NumberFormat("pt-BR").format(product.stock)} {product.unit} ·{" "}
          {STOCK_STATUS_LABEL[status]}
        </span>
      ) : (
        STOCK_STATUS_LABEL[status]
      )}
    </Badge>
  );
}

const MOVEMENT_ICON = {
  entrada: ArrowDownToLine,
  saida: ArrowUpFromLine,
  ajuste: SlidersHorizontal,
  perda: TriangleAlert,
  devolucao: RotateCcw,
} as const;

export function MovementIcon({
  type,
  className,
}: {
  type: MovementType;
  className?: string;
}) {
  const Icon = MOVEMENT_ICON[type];
  return <Icon className={cn("size-4", className)} aria-hidden />;
}

export function MovementBadge({
  type,
  className,
}: {
  type: MovementType;
  className?: string;
}) {
  const variant: Record<MovementType, BadgeProps["variant"]> = {
    entrada: "success",
    saida: "brand",
    ajuste: "warning",
    perda: "danger",
    devolucao: "success",
  };
  return (
    <Badge variant={variant[type]} className={className}>
      <MovementIcon type={type} className="size-3" />
      {MOVEMENT_LABEL[type]}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return (
    <Badge variant={role === "admin" ? "ink" : "outline"}>
      {role === "admin" ? "Administrador" : "Operador"}
    </Badge>
  );
}
