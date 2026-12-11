import type { Metadata } from "next";
import { ImportWizard } from "@/components/import/import-wizard";

export const metadata: Metadata = {
  title: "Importar estoque",
  description: "Importe CSV, Excel, JSON ou planilha compartilhada com validação linha a linha.",
};

export default function ImportPage() {
  return <ImportWizard />;
}
