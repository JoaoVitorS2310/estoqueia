import { cookies } from "next/headers";
import { isDemoMode } from "@/lib/env";
import { createSeedDatabase } from "@/lib/demo/seed";

/**
 * No modo demo os dados vivem no navegador. Para não transformar um ID recém-criado
 * em 404 falso, o cliente registra esses IDs num cookie; o servidor só devolve 404
 * quando o ID não está nem no seed nem nesse cookie.
 */
export async function demoRecordExists(id: string, kind: "product" | "invoice") {
  if (!isDemoMode()) return true;

  const jar = await cookies();
  const raw = jar.get("estoqueia.demo.ids")?.value;
  let created: string[] = [];
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(decodeURIComponent(raw));
      if (Array.isArray(parsed)) created = parsed.filter((item): item is string => typeof item === "string");
    } catch {
      created = [];
    }
  }
  if (created.includes(id)) return true;

  const seed = createSeedDatabase();
  return kind === "product"
    ? seed.products.some((product) => product.id === id)
    : seed.invoices.some((invoice) => invoice.id === id);
}
