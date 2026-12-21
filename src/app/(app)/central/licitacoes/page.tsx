import type { Metadata } from "next";
import { TenderPanel } from "@/components/central/tender-panel";

export const metadata: Metadata = { title: "Painel de licitações" };

export default function LicitacoesPage() {
  return <TenderPanel />;
}
