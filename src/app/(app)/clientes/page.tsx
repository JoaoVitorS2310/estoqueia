import type { Metadata } from "next";
import { CustomersView } from "@/components/customers/customers-view";

export const metadata: Metadata = { title: "Clientes" };

export default function ClientsPage() {
  return <CustomersView />;
}
