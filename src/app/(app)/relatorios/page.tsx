import type { Metadata } from "next";
import { InsightsView } from "@/components/reports/insights-view";

export const metadata: Metadata = { title: "Relatórios" };

export default async function RelatoriosPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const params = await searchParams;
  return <InsightsView mode="reports" initialType={params.tipo} />;
}
