import type { MovementType, Product, ProductUnit } from "@/lib/types";

export const APP_NAME = "Estoqueia";
export const APP_TAGLINE = "Estoque sob controle, em qualquer lugar.";

export const PRODUCT_UNITS: Array<{ value: ProductUnit; label: string; short: string }> = [
  { value: "un", label: "Unidade", short: "un" },
  { value: "pct", label: "Pacote", short: "pct" },
  { value: "cx", label: "Caixa", short: "cx" },
  { value: "kg", label: "Quilograma", short: "kg" },
  { value: "g", label: "Grama", short: "g" },
  { value: "l", label: "Litro", short: "L" },
  { value: "ml", label: "Mililitro", short: "mL" },
  { value: "m", label: "Metro", short: "m" },
];

export const MOVEMENT_TYPES: Array<{
  value: MovementType;
  label: string;
  description: string;
  sign: 1 | -1 | 0;
  tone: "success" | "danger" | "warning" | "brand";
}> = [
  { value: "entrada", label: "Entrada", description: "Compra, recebimento ou reposição", sign: 1, tone: "success" },
  { value: "saida", label: "Saída", description: "Venda, consumo ou transferência", sign: -1, tone: "brand" },
  { value: "ajuste", label: "Ajuste", description: "Correção de inventário", sign: 0, tone: "warning" },
  { value: "perda", label: "Perda", description: "Avaria, vencimento ou furto", sign: -1, tone: "danger" },
  { value: "devolucao", label: "Devolução", description: "Retorno de cliente ou fornecedor", sign: 1, tone: "success" },
];

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  entrada: "Entrada",
  saida: "Saída",
  ajuste: "Ajuste",
  perda: "Perda",
  devolucao: "Devolução",
};

export const UNIT_LABEL: Record<ProductUnit, string> = {
  un: "un",
  pct: "pct",
  cx: "cx",
  kg: "kg",
  g: "g",
  l: "L",
  ml: "mL",
  m: "m",
};

export const ROLE_LABEL = {
  admin: "Administrador",
  operador: "Operador",
} as const;

export const CATEGORY_COLORS = [
  "#0e7c66",
  "#3b6ea5",
  "#b7791f",
  "#7a5aa6",
  "#c26a2e",
  "#4f5da8",
  "#2f7d5c",
  "#a14b6b",
];

export type StockStatus = "ok" | "baixo" | "esgotado";

export function getStockStatus(product: Pick<Product, "stock" | "minStock">): StockStatus {
  if (product.stock <= 0) return "esgotado";
  if (product.stock <= product.minStock) return "baixo";
  return "ok";
}

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  ok: "Em estoque",
  baixo: "Estoque baixo",
  esgotado: "Esgotado",
};

export const STOCK_STATUS_VARIANT: Record<
  StockStatus,
  "success" | "warning" | "danger"
> = {
  ok: "success",
  baixo: "warning",
  esgotado: "danger",
};

export function productMargin(product: Pick<Product, "cost" | "price">) {
  if (!product.price || product.price <= 0) return 0;
  return ((product.price - product.cost) / product.price) * 100;
}

export function parseUnit(value: string | null | undefined): ProductUnit {
  const normalized = (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  const map: Record<string, ProductUnit> = {
    un: "un",
    und: "un",
    unid: "un",
    unidade: "un",
    pc: "pct",
    pct: "pct",
    paconte: "pct",
    pacote: "pct",
    cx: "cx",
    caixa: "cx",
    kg: "kg",
    quilo: "kg",
    g: "g",
    grama: "g",
    l: "l",
    lt: "l",
    litro: "l",
    ml: "ml",
    m: "m",
    metro: "m",
  };
  return map[normalized] ?? "un";
}

export const LOW_STOCK_FILTERS = ["todos", "baixo", "esgotado", "ok"] as const;
