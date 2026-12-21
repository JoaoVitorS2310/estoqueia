import type { Metadata } from "next";
import { CentralHub } from "@/components/central/central-hub";

export const metadata: Metadata = { title: "Central" };

export default function CentralPage() {
  return <CentralHub />;
}
