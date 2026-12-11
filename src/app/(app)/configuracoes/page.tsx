import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = {
  title: "Configurações",
  description: "Alertas, depósitos, categorias, exportação e privacidade da empresa.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
