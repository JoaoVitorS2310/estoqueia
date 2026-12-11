"use client";

import Link from "next/link";
import { Package } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { ProductForm } from "@/components/products/product-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAppData } from "@/components/providers/app-provider";

export function EditProductView({ id }: { id: string }) {
  const data = useAppData();
  const product = data.products.find((item) => item.id === id);

  if (!product) {
    return (
      <div className="space-y-5">
        <PageHeader backHref="/produtos" title="Produto não encontrado" />
        <Card className="p-4">
          <EmptyState
            icon={<Package className="size-5" />}
            title="Não encontramos este produto"
            description="Ele pode ter sido excluído do catálogo."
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

  return <ProductForm product={product} />;
}
