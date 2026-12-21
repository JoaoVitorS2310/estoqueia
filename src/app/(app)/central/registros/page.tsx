import type { Metadata } from "next";
import { RegistryView } from "@/components/central/registry-view";

export const metadata: Metadata = { title: "Registros da central" };

export default async function RegistryPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const params = await searchParams;
  return <RegistryView initialKind={params.tipo} />;
}
