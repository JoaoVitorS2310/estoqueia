import type { Metadata } from "next";
import { CustomerImportView } from "@/components/customers/customer-import-view";

export const metadata: Metadata = { title: "Importar clientes" };

export default function ImportCustomersPage() {
  return <CustomerImportView />;
}
