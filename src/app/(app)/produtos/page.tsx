import type { Metadata } from "next";
import { ProductsView } from "@/components/products/products-view";

export const metadata: Metadata = {
  title: "Produtos",
  description: "Catálogo, saldo e valores dos produtos da empresa.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const params = await searchParams;
  return <ProductsView initialQuery={params.q ?? ""} initialFilter={params.filtro ?? "todos"} />;
}
