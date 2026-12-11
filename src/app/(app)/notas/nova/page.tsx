import type { Metadata } from "next";
import { InvoiceCapture } from "@/components/invoices/invoice-capture";

export const metadata: Metadata = {
  title: "Nova nota por foto",
  description: "Fotografe a nota fiscal, revise os itens lidos pela IA e atualize o estoque.",
};

export default function NewInvoicePage() {
  return <InvoiceCapture />;
}
