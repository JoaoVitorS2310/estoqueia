import type { Metadata } from "next";
import { MovementsView } from "@/components/movements/movements-view";

export const metadata: Metadata = {
  title: "Movimentações",
  description: "Histórico completo de entradas, saídas, ajustes, perdas e devoluções.",
};

export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<{ produto?: string; tipo?: string; scanner?: string; nota?: string }>;
}) {
  const params = await searchParams;
  return (
    <MovementsView
      initialProductId={params.produto}
      initialType={params.tipo}
      initialScanner={params.scanner === "1"}
      initialInvoiceId={params.nota}
    />
  );
}
