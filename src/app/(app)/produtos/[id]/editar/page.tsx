import type { Metadata } from "next";
import { EditProductView } from "@/components/products/edit-product-view";

export const metadata: Metadata = { title: "Editar produto" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditProductView id={id} />;
}
