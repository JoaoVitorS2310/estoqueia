import type { Metadata } from "next";
import { InsightsView } from "@/components/reports/insights-view";

export const metadata: Metadata = { title: "Estatísticas" };

export default async function EstatisticasPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const params = await searchParams;
  return <InsightsView mode="stats" initialType={params.tipo} />;
}
