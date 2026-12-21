import type { Metadata } from "next";
import { DebtsView } from "@/components/customers/debts-view";

export const metadata: Metadata = { title: "Devedores" };

export default function DebtsPage() {
  return <DebtsView />;
}
