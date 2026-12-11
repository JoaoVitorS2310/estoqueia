import type { Metadata } from "next";
import { InvoicesView } from "@/components/invoices/invoices-view";

export const metadata: Metadata = {
  title: "Notas fiscais",
  description: "Histórico de entradas por nota fiscal, com fornecedor, itens e arquivo original.",
};

export default function InvoicesPage() {
  return <InvoicesView />;
}
